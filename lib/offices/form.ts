import { z } from "zod";
import { parseCoordinate, type OfficeCoordinatesInput } from "@/lib/offices/coordinates";
import { officeHours, timeOfDay } from "@/lib/offices/working-hours";
import { requiredText, type OrganizationForm } from "@/lib/organizations/form";
import type { ManagedOffice, NewOffice, OfficeChange } from "./types";

/** Файл больше сервис не примет. */
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

/** Поля «Дополнительно»: в форме создания их нет. */
type ExtraField = "block" | "floor" | "lat" | "lon" | "auto_track_enabled";
export type OfficeField = keyof NewOffice | ExtraField;

/** Поле, прочитанное из текста: значение или ошибка под ним. С ошибкой правила для нескольких полей не проверяются. */
function read<T>(parse: (text: string) => { ok: true; value: T } | { ok: false; error: string }) {
  return z.string().transform((text, context) => {
    const parsed = parse(text);
    if (parsed.ok) return parsed.value;
    context.addIssue({ code: z.ZodIssueCode.custom, message: parsed.error, fatal: true });
    return z.NEVER;
  });
}

const time = (required: string) =>
  read((text) => {
    if (!text.trim()) return { ok: false, error: required };
    const value = timeOfDay(text);
    return value === null ? { ok: false, error: "Укажите время, например 09:00" } : { ok: true, value };
  });

const floor = read<number | null>((text) => {
  if (!text.trim()) return { ok: true, value: null };
  return /^\d{1,3}$/.test(text.trim()) ? { ok: true, value: Number(text) } : { ok: false, error: "Укажите целое число от 0" };
});

const coordinate = (field: keyof OfficeCoordinatesInput) => read((text) => parseCoordinate(field, text));

const OFFICE = {
  name: requiredText("Укажите название офиса"),
  city: requiredText("Укажите город"),
  address: requiredText("Укажите адрес"),
  working_hours_start: time("Укажите начало работы"),
  working_hours_end: time("Укажите конец работы"),
};

const worksInOrder = ({ working_hours_start, working_hours_end }: Pick<NewOffice, "working_hours_start" | "working_hours_end">) =>
  working_hours_start < working_hours_end;
const ORDER = { path: ["working_hours_end"], message: "Конец работы должен быть позже начала" };

const TAKEN = { OFFICE_NAME_TAKEN: "name", OFFICE_ADDRESS_TAKEN: "address" } as const;

export const newOfficeForm: OrganizationForm<keyof NewOffice, NewOffice> = {
  initial: { name: "", city: "", address: "", working_hours_start: "09:00", working_hours_end: "18:00" },
  schema: z.object(OFFICE).refine(worksInOrder, ORDER),
  codes: TAKEN,
  failed: "Не удалось добавить офис. Данные сохранены в форме. Повторите попытку.",
  lost: "Сервер не ответил. Повторите попытку: если офис уже добавлен, второй не появится.",
};

const numberOf = (value: string | number | null) => (value === null || value === "" ? null : Number(value));

/** Прежние значения в том же виде, в каком их читает форма. */
function valuesOf(office: ManagedOffice): Required<OfficeChange> {
  const { start, end } = officeHours(office);
  return {
    name: office.name,
    city: office.city,
    address: office.address,
    working_hours_start: start,
    working_hours_end: end,
    block: office.block || null,
    floor: office.floor,
    lat: numberOf(office.lat),
    lon: numberOf(office.lon),
    auto_track_enabled: office.auto_track_enabled,
  };
}

/** Отправляет только изменённое, чтобы не вернуть назад то, что тем временем поменял другой человек. */
export function changeOfficeForm(office: ManagedOffice): OrganizationForm<OfficeField, OfficeChange> {
  const before = valuesOf(office);
  const initial = Object.fromEntries(
    Object.entries(before).map(([field, value]) => [field, value === null ? "" : String(value)]),
  ) as Record<OfficeField, string>;
  const schema = z
    .object({
      ...OFFICE,
      block: z.string().trim().max(255, "Не длиннее 255 символов").transform((block) => block || null),
      floor,
      lat: coordinate("lat"),
      lon: coordinate("lon"),
      auto_track_enabled: z.string().transform((enabled) => enabled === "true"),
    })
    .refine(worksInOrder, ORDER)
    .refine(({ lat, lon }) => (lat === null) === (lon === null), {
      path: ["lat"],
      message: "Укажите широту и долготу вместе или очистите обе",
    })
    .transform((fields): OfficeChange =>
      Object.fromEntries(Object.entries(fields).filter(([field, value]) => value !== before[field as OfficeField])),
    );
  return { initial, schema, codes: TAKEN, failed: "Не удалось сохранить изменения. Данные остались в форме. Повторите попытку." };
}

/** Почему этот файл не подойдёт; пусто — подойдёт. */
export function photoProblem({ type, size }: Pick<File, "type" | "size">): string {
  if (!type.startsWith("image/")) return "Выберите изображение";
  return size > MAX_PHOTO_BYTES ? "Выберите фото до 10 МБ" : "";
}
