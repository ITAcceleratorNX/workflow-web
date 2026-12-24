import axios, { type AxiosRequestConfig } from 'axios';
import {useAuthStore} from "@/stores/useAuthStore";
import {isRequestStateMutation, REQUEST_ACTION_COUNT_REFRESH_EVENT} from "@/lib/request-action-count";
import { API_BASE_URL } from "@/lib/api-base-url";
import type { BookingTicket } from "@/lib/booking-qr";
import { getAccessToken, renewAfterUnauthorized } from "@/lib/session";
import { workspaceHeaders } from "@/lib/workspace";

export { API_BASE_URL };

/** Запрос уже повторяли после продления сессии: второй 401 значит, что продлевать нечего. */
type SessionRetryConfig = AxiosRequestConfig & { _sessionRetried?: boolean };

export const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json'
    }
});

if (typeof window !== 'undefined') {
    api.interceptors.request.use(async config => {
        // Токен из стора; если он вот-вот истечёт — сначала продлеваем сессию.
        const token = await getAccessToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        config.headers.set(workspaceHeaders(useAuthStore.getState().workspace));
        return config;
    }, error => Promise.reject(error));
}

// 401: access-токен истёк — продлеваем сессию и повторяем запрос. Сессия завершена — выход на экран входа
// (кроме гостевого демо); сеть не дала продлить — ошибка запроса, пользователь остаётся в аккаунте.
// 403 PASSWORD_CHANGE_REQUIRED: вошли по временному паролю — TemporaryPasswordGate открывает его смену.
api.interceptors.response.use(
    response => {
        // Заявка сдвинулась по маршруту — бейдж «Заявки» перечитывает число.
        if (
            typeof window !== 'undefined' &&
            isRequestStateMutation(response.config?.method, response.config?.url, response.config?.baseURL)
        ) {
            window.dispatchEvent(new Event(REQUEST_ACTION_COUNT_REFRESH_EVENT));
        }
        return response;
    },
    async error => {
        if (error.response?.data?.code === 'PASSWORD_CHANGE_REQUIRED') {
            useAuthStore.getState().updateUser({ must_change_password: true });
        }
        const config = error.config as SessionRetryConfig | undefined;
        if (error.response?.status !== 401 || useAuthStore.getState().isGuest) return Promise.reject(error);
        const usedToken = String(config?.headers?.Authorization ?? '').replace(/^Bearer /, '');
        if (config && usedToken && !config._sessionRetried) {
            const renewed = await renewAfterUnauthorized(usedToken);
            // Новый токен подставит перехватчик запроса.
            if (renewed.token) return api.request({ ...config, _sessionRetried: true } as SessionRetryConfig);
            if (!renewed.ended) return Promise.reject(error);
        }
        if (useAuthStore.getState().token) useAuthStore.getState().clearAuth();
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);



// Логин
export const login = (data: { email: string; password: string }) =>
    api.post('/auth/login', data);

// Выход: завершить сессию — signOut из lib/session.ts

export default api;

// ==================== Service Categories ====================

// Получить все категории
export const getServiceCategories = () => api.get('/service-categories');

/** Категории с подкатегориями для выбранного офиса (как workflow-mobile getServiceCategories). */
export async function getServiceCategoriesByOffice(officeId: number) {
  const response = await api.get(`/service-categories?office_id=${officeId}`);
  const data = response.data;
  return Array.isArray(data) ? data : data ? [data] : [];
}

// Получить категорию по ID
export const getServiceCategoryById = (id: number) =>
    api.get(`/service-categories/${id}`);

// Создать новую категорию
export const createServiceCategory = (data: { name: string }) =>
    api.post('/service-categories', data);

// Обновить категорию
export const updateServiceCategory = (id: number, data: { name: string }) =>
    api.put(`/service-categories/${id}`, data);

// Удалить категорию
export const deleteServiceCategory = (id: number) =>
    api.delete(`/service-categories/${id}`);

/** Публичный список категорий для регистрации (office_id обязателен на бэкенде). */
export const getServiceCategoriesPublic = async (officeId: number) => {
    const response = await api.get(`/service-categories/public?office_id=${officeId}`);
    const data = response.data;
    return Array.isArray(data) ? data : [data];
};

// Получить исполнителей по категории
export const getExecutorsByCategory = (categoryId: number) =>
    api.get(`/service-categories/${categoryId}/executors`);

// Получить исполнителей по специальности
export const getExecutorsBySpecialty = (specialty: string) =>
    api.get(`/service-categories/specialty/${encodeURIComponent(specialty)}/executors`);

// Назначить исполнителя к категории
export const assignExecutorToCategory = (categoryId: number, executorId: number) =>
    api.post(`/service-categories/${categoryId}/assign-executor`, { executorId });



// ==================== Offices ====================
export interface Office {
    id: number;
    name: string;
    city: string;
    address: string;
    block?: string | null;
    floor?: number | null;
    lat?: number | null;
    lon?: number | null;
    photo?: string | null;
    working_hours_start?: string | null; // формат "HH:mm:ss"
    working_hours_end?: string | null; // формат "HH:mm:ss"
    auto_track_enabled?: boolean;
}

// Получить все офисы
export const getOffices = () => api.get<Office[]>('/offices');

// Обновить рабочие часы офиса
export const updateOfficeWorkingHours = (
    officeId: number,
    data: {
        working_hours_start: string; // формат "HH:mm:ss"
        working_hours_end: string; // формат "HH:mm:ss"
        auto_track_enabled: boolean;
    }
) => api.patch(`/offices/${officeId}/working-hours`, data);


// ==================== Companies ====================

/**
 * Компания (юр. лицо клиента) внутри офиса.
 * Привязка клиента к компании опциональна и возможна только для роли `client`.
 */
export interface Company {
    id: number;
    office_id: number;
    name: string;
    created_at?: string;
}

/** Ответ GET /offices/:id/companies — список в поле `items`, не массив в корне. */
type OfficeCompaniesResponse = { items: Company[] };

/** Список компаний выбранного офиса (используется и при регистрации, и в админке). */
export const getOfficeCompanies = async (officeId: number): Promise<Company[]> => {
    const { data } = await api.get<OfficeCompaniesResponse>(`/offices/${officeId}/companies`);
    return Array.isArray(data?.items) ? data.items : [];
};

export const createOfficeCompany = (officeId: number, data: { name: string }) =>
    api.post<Company>(`/offices/${officeId}/companies`, data);

export const updateOfficeCompany = (
    officeId: number,
    companyId: number,
    data: { name: string }
) => api.patch<Company>(`/offices/${officeId}/companies/${companyId}`, data);

export const deleteOfficeCompany = (officeId: number, companyId: number) =>
    api.delete(`/offices/${officeId}/companies/${companyId}`);





// ==================== Users ====================

// Получить всех пользователей (для админа)
export const getUsers = (page = 1, limit = 1000) => 
    api.get(`/users?page=${page}&limit=${limit}`);

export const getAllUsers = () => 
    api.get('/users?page=1&limit=10000');

// Обновить пользователя
export const updateUser = (
    id: number,
    data: { email: string; password: string; full_name: string; office_id: number }
) => api.put(`/users/${id}`, data);

// Получить пользователей офиса (для админа офиса)
export const getOfficeUsers = (officeId: number) =>
    api.get(`/users/office/${officeId}`);

// Изменить пароль пользователя (только для админа офиса)
export const changeUserPassword = (userId: number, newPassword: string) =>
    api.patch(`/users/${userId}/change-password`, { new_password: newPassword });

// Отправить код верификации email
export const sendEmailVerificationCode = (email: string) =>
    api.post('/users/send-email-verification', { email });

// Верифицировать email по коду
export const verifyEmail = (code: string) =>
    api.post('/users/verify-email', { code });





// ==================== Executors ====================

// Получить всех исполнителей
export const getExecutors = () => api.get('/executors');

// Получить всех исполнителей для менеджера/админа
export const getAllExecutorsForAdmin = () => api.get('/executors/all');


// ==================== Recurring Tasks ====================
export type {
  RecurringTask,
  TaskInstance,
  TaskStats,
  RecurrenceType,
  RecurringStatus,
  TaskInstanceStatus,
  CreateRecurringTaskPayload,
} from '@/lib/recurring-tasks-api';
export {
  createRecurringTask,
  getRecurringTasks,
  getRecurringTaskById,
  updateRecurringTask,
  deleteRecurringTask,
  toggleRecurringTask,
  updateRecurringTaskStatus,
  assignRecurringTaskExecutor,
  changeRecurringTaskExecutor,
  getTaskStats,
  getTaskInstances,
  completeTaskInstance,
  skipTaskInstance,
  getUpcomingTasks,
  getTaskCalendar,
  importRecurringTasksFromExcel,
} from '@/lib/recurring-tasks-api';

// ==================== Meeting Rooms ====================

// Типы для переговорных комнат
// Элемент roomPhotos от API (для удаления по id при редактировании)
export interface MeetingRoomPhotoItem {
    id: number;
    photo_url: string;
}

export interface MeetingRoom {
    id: number;
    name: string;
    floor: number;
    capacity: number;
    room_type?: 'meeting' | 'cabinet'; // optional for backward compatibility
    photos: string[];
    roomPhotos?: MeetingRoomPhotoItem[]; // id + url для редактирования
    status: 'available' | 'booked';
    isActive: boolean;
    description?: string | null;
    /** Оснащение переговорной (названия; общий справочник — /meeting-rooms/equipment). */
    equipment?: string[];
    office_id?: number | null;
    office?: {
        id: number;
        name: string;
        city: string;
        address?: string;
        working_hours_start?: string | null;
        working_hours_end?: string | null;
    };
    created_at?: string;
    updated_at?: string;
}

/** Общий справочник оборудования переговорных (Администратор, Руководитель). */
export interface MeetingRoomEquipmentItem {
    id: number;
    name: string;
}

export const getMeetingRoomEquipmentCatalog = () =>
    api.get<MeetingRoomEquipmentItem[]>('/meeting-rooms/equipment');

// Получить все переговорные комнаты
export const getMeetingRooms = (officeId?: number) => {
    const params = officeId ? `?office_id=${officeId}` : '';
    return api.get<MeetingRoom[]>(`/meeting-rooms${params}`);
};

// Получить переговорную комнату по ID
export const getMeetingRoomById = (id: number) =>
    api.get<MeetingRoom>(`/meeting-rooms/${id}`);

// Создать переговорную комнату
export const createMeetingRoom = (data: Omit<MeetingRoom, 'id' | 'created_at' | 'updated_at'>) =>
    api.post<MeetingRoom>('/meeting-rooms', data);

// Обновить переговорную комнату
export const updateMeetingRoom = (id: number, data: Partial<Omit<MeetingRoom, 'id' | 'created_at' | 'updated_at'>>) =>
    api.put<MeetingRoom>(`/meeting-rooms/${id}`, data);

// Удалить переговорную комнату
export const deleteMeetingRoom = (id: number) =>
    api.delete(`/meeting-rooms/${id}`);

// Переключить активность переговорной комнаты
export const toggleMeetingRoomActive = (id: number) =>
    api.patch<MeetingRoom>(`/meeting-rooms/${id}/toggle-active`);

// Обновить статус переговорной комнаты
export const updateMeetingRoomStatus = (id: number, status: 'available' | 'booked') =>
    api.patch<MeetingRoom>(`/meeting-rooms/${id}/status`, { status });

// Дублировать переговорную комнату
export const duplicateMeetingRoom = (id: number) =>
    api.post<MeetingRoom>(`/meeting-rooms/${id}/duplicate`);

// Загрузить фото комнаты (FormData с полем photos — File[]).
// Заголовок обязателен: у `api` по умолчанию application/json, и axios превращает FormData в JSON —
// файлы теряются, сервер получает запрос без фото.
export const uploadMeetingRoomPhotos = (roomId: number, formData: FormData) =>
    api.post<{ photos: { id: number; photo_url: string }[] }>(`/meeting-rooms/${roomId}/photos`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });

// Удалить фото комнаты
export const deleteMeetingRoomPhoto = (roomId: number, photoId: number) =>
    api.delete(`/meeting-rooms/${roomId}/photos/${photoId}`);

// ==================== Meeting Room Bookings ====================

export interface MeetingRoomBooking {
    id: number;
    meeting_room_id: number;
    user_id?: number;
    client_id?: number;
    start_time: string | Date;
    end_time: string | Date;
    status?: string;
    company_name?: string | null;
    /** Пожелания к подготовке переговорной (необязательно). */
    comment?: string | null;
    created_at?: string;
    updated_at?: string;
    tables_remaining?: number;
    /** Токен для QR и ссылки гостю: сервис отдаёт его только автору брони. */
    public_token?: string;
    meetingRoom?: {
        id: number;
        name: string;
        floor: number;
        capacity: number;
        photos?: string[];
        equipment?: string[];
        office_id?: number | null;
        office?: {
            id: number;
            name: string;
            city: string;
            address: string;
        };
    };
    meeting_room?: {
        id: number;
        name: string;
        floor: number;
        capacity: number;
        photos?: string[];
        equipment?: string[];
        office_id?: number | null;
        office?: {
            id: number;
            name: string;
            city: string;
            address: string;
        };
    };
    office?: {
        id: number;
        name: string;
        city: string;
        address: string;
    };
    client?: {
        id: number;
        full_name?: string | null;
        phone?: string | null;
        role?: string | null;
    };
}

// Создать бронирование переговорной комнаты
export const createMeetingRoomBooking = (data: {
    meeting_room_id: number;
    /** Полные ISO-моменты (с часовым поясом). */
    start_time: string;
    end_time: string;
    /** Пусто — бэкенд подставит компанию из профиля Клиента. */
    company_name?: string | null;
    comment?: string | null;
}) => api.post<MeetingRoomBooking>('/meeting-room-bookings', data);

// Фильтр статуса для «мои бронирования» (как в бэкенде и мобилке)
export type MyBookingsStatusFilter = 'active' | 'completed' | 'cancelled';

export interface GetMyBookingsParams {
    status?: MyBookingsStatusFilter;
    page?: number;
    pageSize?: number;
}

export interface GetMyBookingsResponse {
    data: MeetingRoomBooking[];
    total: number;
    page: number;
    pageSize: number;
    hasMore: boolean;
}

// Получить мои бронирования (с фильтром по статусу и пагинацией)
export const getMyBookings = (params?: GetMyBookingsParams) => {
    const search = new URLSearchParams();
    if (params?.status) search.set('status', params.status);
    if (params?.page != null) search.set('page', String(params.page));
    if (params?.pageSize != null) search.set('pageSize', String(params.pageSize));
    const qs = search.toString();
    return api.get<GetMyBookingsResponse>(
        qs ? `/meeting-room-bookings/my?${qs}` : '/meeting-room-bookings/my'
    );
};

export interface GetOfficeBookingsParams extends GetMyBookingsParams {
    /** Только для Администратора: Офис-менеджеру бэкенд всегда отдаёт его офис. */
    officeId?: number | null;
}

// Бронирования офисов для персонала (включая брони Клиентов):
// Администратор — все офисы, Офис-менеджер — только свой офис.
export const getOfficeBookings = (params?: GetOfficeBookingsParams) => {
    const search = new URLSearchParams();
    if (params?.status) search.set('status', params.status);
    if (params?.page != null) search.set('page', String(params.page));
    if (params?.pageSize != null) search.set('pageSize', String(params.pageSize));
    if (params?.officeId) search.set('office_id', String(params.officeId));
    const qs = search.toString();
    return api.get<GetMyBookingsResponse>(
        qs ? `/meeting-room-bookings?${qs}` : '/meeting-room-bookings'
    );
};

// Отменить бронирование
export const cancelMeetingRoomBooking = (id: number) =>
    api.delete(`/meeting-room-bookings/${id}`);

// Сканировать QR код бронирования (для исполнителя)
export const scanBookingQRCode = (ticket: BookingTicket) =>
    api.post<{ booking: MeetingRoomBooking; tables_remaining: number }>('/meeting-room-bookings/scan-qr', ticket);

/** Бронь вошедшего. Чужую сервис не отдаёт; автору отвечает вместе с токеном для QR. */
export const getBooking = (bookingId: number) =>
    api.get<MeetingRoomBooking>(`/meeting-room-bookings/${bookingId}`);

/** Публичная карточка брони, без входа и персональных данных. По номеру её открывают QR прежних версий приложения. */
export const getPublicBooking = (ticket: BookingTicket) => {
    const publicApi = axios.create({
        baseURL: API_BASE_URL,
        headers: {
            'Content-Type': 'application/json'
        }
    });
    const card = 'token' in ticket ? `public/${ticket.token}` : `${ticket.bookingId}/public`;
    return publicApi.get<MeetingRoomBooking>(`/meeting-room-bookings/${card}`);
};

/** Гостевая ссылка на заявку для «Поделиться ссылкой»: создаётся один раз и переиспользуется. */
export const createRequestShareLink = (requestGroupId: number) =>
    api.post<{ request_group_id: number; token: string; url: string }>(`/request-groups/${requestGroupId}/share-link`);

/** Заявка в гостевом просмотре: только согласованные поля, без телефонов и исполнителей. */
export interface GuestRequestView {
    id: number;
    request_type: string;
    status: string;
    created_date: string;
    planned_date: string | null;
    location_detail: string | null;
    office: { name: string | null; city: string | null; address: string | null } | null;
    photos: Array<{ photo_url: string; type: 'before' | 'after'; created_at: string }>;
    requests: Array<{
        id: number;
        sub_request_number: number | null;
        title: string;
        description: string | null;
        status: string;
        category: { id: number; name: string } | null;
    }>;
    comments: Array<{
        id: number;
        request_id: number;
        comment: string;
        timestamp: string;
        author: { full_name: string; role: string } | null;
    }>;
}

// Без токена авторизации: гостевая ссылка не зависит от того, вошёл ли получатель.
export const getGuestRequest = (token: string) =>
    axios.get<GuestRequestView>(`${API_BASE_URL}/public/request-shares/${encodeURIComponent(token)}`);

// Получить доступность комнаты на конкретную дату
export const getRoomDailyAvailability = (roomId: number, date: string, slotMinutes?: number) => {
    const params = new URLSearchParams({ date });
    if (slotMinutes) params.append('slot_minutes', slotMinutes.toString());
    return api.get<{
        room: MeetingRoom;
        bookings: MeetingRoomBooking[];
        slots: Array<{
            start_time: string;
            end_time: string;
            is_available: boolean;
            booking_id: number | null;
            booking_status: string | null;
        }>;
    }>(`/meeting-room-bookings/rooms/${roomId}/availability?${params.toString()}`);
};

// ==================== Meeting Room Statistics ====================

// Получить статистику переговорных комнат
export interface MeetingRoomStats {
    mostLoadedRooms: Array<{
        room_id: number;
        room_name: string;
        office_name: string;
        occupancy_percentage: number;
    }>;
    mostFreeRooms: Array<{
        room_id: number;
        room_name: string;
        office_name: string;
        occupancy_percentage: number;
    }>;
    peakHours: Array<{
        hour: number;
        booking_count: number;
    }>;
    averageBookingDuration: number; // в минутах
    totalBookingsThisMonth: number;
    cancellationsAndNoShows: number;
}

/** params: office_id, from, to (ГГГГ-ММ-ДД); без периода — текущий месяц. */
export const getMeetingRoomStats = (params?: Record<string, string>) =>
    api.get<MeetingRoomStats>('/meeting-room-bookings/statistics', { params });

// Получить дневной календарь загрузки комнат
export interface DailyCalendarData {
    date: string;
    rooms: Array<{
        room_id: number;
        room_name: string;
        office_name: string;
        slots: Array<{
            hour?: number;
            isBooked?: boolean;
            start_time?: string;
            end_time?: string;
            is_available?: boolean;
            booking_id?: number | null;
            booking_status?: string | null;
            booking_user?: {
                id: number;
                full_name: string;
                phone?: string;
            } | null;
            company_name?: string | null;
        }>;
    }>;
}

export const getMeetingRoomDailyCalendar = (date: string, officeId?: string) =>
    api.get<DailyCalendarData>('/meeting-room-bookings/calendar/daily', {
        params: { date, ...(officeId && officeId !== 'all' ? { office_id: officeId } : {}) },
    });

// Получить недельный календарь загрузки комнат
export interface WeeklyCalendarData {
    start_date: string;
    end_date: string;
    rooms: Array<{
        room_id: number;
        room_name: string;
        office_name: string;
        days: Array<{
            date: string;
            occupancy_percentage: number;
            bookings?: Array<{
                id: number;
                start_time: string;
                end_time: string;
                status: string;
                company_name?: string | null;
                user: {
                    id: number;
                    full_name: string;
                    phone?: string;
                } | null;
            }>;
        }>;
    }>;
}

export const getMeetingRoomWeeklyCalendar = (startDate: string, endDate: string, officeId?: string) =>
    api.get<WeeklyCalendarData>('/meeting-room-bookings/calendar/weekly', {
        params: { start_date: startDate, end_date: endDate, ...(officeId && officeId !== 'all' ? { office_id: officeId } : {}) },
    });

// ==================== Yandex Smart Home ====================
// Все запросы к Яндекс умному дому обрабатываются через бэкенд
// Бэкенд отправляет запросы на Яндекс и возвращает результат на фронтенд

// Получить информацию о токенах (без самих токенов)
export const getYandexTokens = () =>
    api.get('/yandex-smart-home/tokens');

// Удалить токены
export const deleteYandexTokens = () =>
    api.delete('/yandex-smart-home/tokens');

// Обновить токены через refresh_token
export const refreshYandexTokens = () =>
    api.post('/yandex-smart-home/tokens/refresh');

// ==================== Управление устройствами для комнат ====================

// Интерфейсы для устройств
export interface YandexDevice {
    id: string;
    name: string;
    aliases?: string[];
    type?: string;
    external_id?: string;
    skill_id?: string;
    household_id?: string;
    room?: string;
    groups?: string[];
    capabilities?: any[];
    properties?: any[];
}

export interface RoomDevice {
    id: number;
    meeting_room_id: number;
    device_id: string;
    device_name: string;
    device_type: string | null;
    created_at: string;
    updated_at: string;
    meetingRoom?: {
        id: number;
        name: string;
        office_id: number | null;
        office?: {
            id: number;
            name: string;
        };
    };
}

// Получить список устройств из Яндекс API
export const getYandexDevicesList = () =>
    api.get<{ success: boolean; devices: YandexDevice[] }>('/yandex-smart-home/devices/list');

// Создать связь устройства с комнатой
export const createRoomDevice = (data: {
    meeting_room_id: number;
    device_id: string;
    device_name: string;
    device_type?: string;
}) =>
    api.post<{ success: boolean; message: string; data: RoomDevice }>('/yandex-smart-home/room-devices', data);

// Получить все связи устройств с комнатами
export const getAllRoomDevices = () =>
    api.get<{ success: boolean; devices: RoomDevice[] }>('/yandex-smart-home/room-devices');

// Получить устройства для конкретной комнаты
export const getRoomDevices = (meeting_room_id: number) =>
    api.get<{ success: boolean; devices: RoomDevice[] }>(`/yandex-smart-home/room-devices/room/${meeting_room_id}`);

// Удалить связь устройства с комнатой
export const deleteRoomDevice = (id: number) =>
    api.delete<{ success: boolean; message: string }>(`/yandex-smart-home/room-devices/${id}`);

// ==================== Управление устройствами для клиентов ====================

// Получить устройства для забронированной комнаты (для клиента)
export const getRoomDevicesForClient = (meeting_room_id: number) =>
    api.get<{ success: boolean; devices: YandexDevice[] }>(`/yandex-smart-home/room-devices/room/${meeting_room_id}/client`);

// Управление устройством
export interface ControlDeviceRequest {
    device_id: string;
    action_type: string;
    action_state: {
        instance: string;
        value: any;
    };
}

export const controlDevice = (data: ControlDeviceRequest) =>
    api.post<{ success: boolean; message: string; data: any }>('/yandex-smart-home/devices/control', data);

// ==================== Управление подписками клиентов на комнаты ====================

export interface ClientRoomSubscription {
    id: number;
    client_id: number;
    meeting_room_id: number;
    created_at: string;
    updated_at: string;
    subscribedClient?: {
        id: number;
        full_name: string;
        phone: string;
    };
    // Для обратной совместимости
    client?: {
        id: number;
        full_name: string;
        phone: string;
    };
    meetingRoom?: {
        id: number;
        name: string;
        office_id: number | null;
        room_type?: 'meeting' | 'cabinet';
        office?: {
            id: number;
            name: string;
        };
    };
}

// Создать подписку клиента на комнату
export const createClientRoomSubscription = (data: {
    client_id: number;
    meeting_room_id: number;
}) =>
    api.post<{ success: boolean; message: string; data: ClientRoomSubscription }>('/client-room-subscriptions', data);

// Удалить подписку
export const deleteClientRoomSubscription = (id: number) =>
    api.delete<{ success: boolean; message: string }>(`/client-room-subscriptions/${id}`);

// Получить все подписки (для админа)
export const getAllClientRoomSubscriptions = () =>
    api.get<{ success: boolean; subscriptions: ClientRoomSubscription[] }>('/client-room-subscriptions');

// Получить подписки конкретного клиента
export const getClientRoomSubscriptions = (client_id: number) =>
    api.get<{ success: boolean; subscriptions: ClientRoomSubscription[] }>(`/client-room-subscriptions/client/${client_id}`);

// Получить подписки для конкретной комнаты
export const getRoomSubscriptions = (meeting_room_id: number) =>
    api.get<{ success: boolean; subscriptions: ClientRoomSubscription[] }>(`/client-room-subscriptions/room/${meeting_room_id}`);

// ==================== Поддержка (Support Chat) ====================

export interface SupportTicket {
    id: number;
    user_id: number;
    message?: string;
    status: 'open' | 'in_progress' | 'closed';
    created_at: string;
    updated_at?: string;
    assigned_admin_id?: number | null;
    client_name?: string;
    assigned_admin_name?: string;
    client?: { id: number; full_name: string };
}

export interface SupportMessage {
    id: number;
    ticket_id: number;
    sender: 'user' | 'admin';
    message: string;
    created_at: string;
}

// Создать заявку в поддержку
export const createSupportTicket = (message: string) =>
    api.post<{ ticket: SupportTicket }>('/support-tickets', { message });

// Получить мои заявки (клиент) или чаты клиентов (админ — только клиенты, без бота)
export const getMySupportTickets = () =>
    api.get<{ tickets: SupportTicket[] }>('/support-tickets');

export const getSupportTickets = getMySupportTickets;

// Получить сообщения чата поддержки
export const getSupportTicketMessages = (ticketId: number) =>
    api.get<{ messages: SupportMessage[] }>(`/support-tickets/${ticketId}/messages`);

// Отправить сообщение в чат поддержки
export const sendSupportMessage = (ticketId: number, message: string) =>
    api.post<{ message: SupportMessage }>(`/support-tickets/${ticketId}/messages`, { message });