import api from "@/lib/api";
import { sendEmailVerificationCode as sendCode, verifyEmail as verify } from "@/lib/api";
import { useAuthStore } from "@/stores/useAuthStore";

type ProfileApiResult<T = unknown> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

function getErrorMessage(error: unknown, fallback: string): string {
  return (
    (error as { response?: { data?: { error?: string; message?: string } } })?.response?.data
      ?.error ||
    (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
    fallback
  );
}

/** Свой профиль (любая роль): ФИО, телефон, должность. */
export async function updateProfile(data: {
  full_name: string;
  phone: string;
  position: string | null;
}): Promise<ProfileApiResult> {
  try {
    await api.put("/users/me/profile", data);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: getErrorMessage(error, "Ошибка при сохранении профиля") };
  }
}

/**
 * Свой пароль. `currentPassword` не нужен, когда меняют временный (`must_change_password`). Прежний токен после смены
 * не действует, поэтому новый из ответа сразу занимает его место.
 */
export async function changePassword(passwords: {
  currentPassword?: string;
  newPassword: string;
}): Promise<ProfileApiResult> {
  try {
    const { data } = await api.post<{ token: string }>("/users/change-password", passwords);
    const { refreshToken, setTokens } = useAuthStore.getState();
    setTokens(data.token, refreshToken);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: getErrorMessage(error, "Ошибка при смене пароля") };
  }
}

export async function sendEmailVerificationCode(email: string): Promise<ProfileApiResult> {
  try {
    await sendCode(email);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: getErrorMessage(error, "Ошибка при отправке кода") };
  }
}

/** Удалить свой email: уведомления на почту больше не приходят. */
export async function removeEmail(): Promise<ProfileApiResult> {
  try {
    await api.delete("/users/email");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: getErrorMessage(error, "Не удалось удалить email") };
  }
}

export async function verifyEmailCode(code: string): Promise<ProfileApiResult> {
  try {
    await verify(code);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: getErrorMessage(error, "Неверный код верификации") };
  }
}

export async function updateNotificationsSettings(data: {
  emailNotifications: boolean;
  securityNotifications: boolean;
  marketingNotifications: boolean;
}): Promise<ProfileApiResult> {
  try {
    await api.put("/users/notifications-settings", data);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: "Ошибка при сохранении настроек" };
  }
}
