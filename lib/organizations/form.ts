import { z } from "zod";
import type { RequestFailure } from "@/lib/api-errors";
import { PHONE_REGEX } from "@/lib/phone-utils";
import type { NewOrganization, NextAdministrator, OrganizationChange, OrganizationSummary } from "./types";

/** Поля формы, как их набирают: лимит — тоже текст. */
export type FormFields<F extends string> = Record<F, string>;
export type FieldErrors<F extends string> = Partial<Record<F, string>>;

/** Форма окна: с чего начинается, что отправляет и как объясняет отказ. */
export interface OrganizationForm<F extends string, T> {
  initial: FormFields<F>;
  /** Из набранного — тело запроса. */
  schema: z.ZodType<T, z.ZodTypeDef, FormFields<F>>;
  /** Отказ сервиса с таким кодом относится к полю. */
  codes?: Record<string, F>;
  /** Сбой на сервере. */
  failed: string;
  /** Ответ не пришёл, и сделано ли действие, неизвестно. Нет — подходит `failed`. */
  lost?: string;
}

/** Обязательная строка в пределах колонки сервиса. */
export const requiredText = (required: string) => z.string().trim().min(1, required).max(255, "Не длиннее 255 символов");
const organizationName = requiredText("Укажите название организации");
const administratorName = requiredText("Укажите ФИО Администратора");
const phone = z.string().trim().min(1, "Укажите телефон").regex(PHONE_REGEX, "Укажите номер полностью: +7 XXX XXX XX XX");
// До девяти цифр: больше не помещается в колонку сервиса.
const officeLimit = z.string().trim().regex(/^[1-9]\d{0,8}$/, "Укажите целое число от 1").transform(Number);

export const newOrganizationForm: OrganizationForm<keyof NewOrganization, NewOrganization> = {
  initial: { name: "", admin_full_name: "", admin_phone: "", office_limit: "" },
  schema: z.object({ name: organizationName, admin_full_name: administratorName, admin_phone: phone, office_limit: officeLimit }),
  codes: { PHONE_UNAVAILABLE: "admin_phone" },
  failed: "Не удалось создать организацию. Данные сохранены в форме. Повторите попытку.",
};

/** Название и лимит. Отправляет только изменённое, чтобы не вернуть назад то, что тем временем поменял другой Руководитель. */
export function changeOrganizationForm({
  name,
  usage: { limit },
}: Pick<OrganizationSummary, "name" | "usage">): OrganizationForm<keyof OrganizationChange, OrganizationChange> {
  return {
    initial: { name, office_limit: String(limit ?? "") },
    schema: z.object({ name: organizationName, office_limit: officeLimit }).transform((fields) => ({
      ...(fields.name !== name && { name: fields.name }),
      ...(fields.office_limit !== limit && { office_limit: fields.office_limit }),
    })),
    codes: { OFFICE_LIMIT_BELOW_USAGE: "office_limit" },
    failed: "Не удалось сохранить изменения. Данные остались в форме. Повторите попытку.",
  };
}

const APPOINTMENT = {
  failed: "Не удалось назначить Администратора. У прежнего Администратора остался доступ. Повторите попытку.",
  lost: "Сервер не ответил. Повторите попытку: если замена уже прошла, второй раз она не выполнится.",
};

/** «Сотрудник организации»: номер выбранного человека. */
export const employeeForm: OrganizationForm<"user_id", NextAdministrator> = {
  initial: { user_id: "" },
  schema: z.object({ user_id: z.string().min(1, "Выберите сотрудника").transform(Number) }),
  ...APPOINTMENT,
};

/** «Новый аккаунт». */
export const newAdministratorForm: OrganizationForm<"full_name" | "phone", NextAdministrator> = {
  initial: { full_name: "", phone: "" },
  schema: z.object({ full_name: administratorName, phone }),
  codes: { PHONE_UNAVAILABLE: "phone" },
  ...APPOINTMENT,
};

/** Первая ошибка каждого поля; ошибки чужих полей пропускаются. */
function firstErrors<F extends string>(fields: FormFields<F>, errors: { field: unknown; message: string }[]): FieldErrors<F> {
  const isField = (name: unknown): name is F => typeof name === "string" && Object.hasOwn(fields, name);
  const found: FieldErrors<F> = {};
  for (const { field, message } of errors) if (isField(field)) found[field] ??= message;
  return found;
}

export function parseForm<F extends string, T>(
  { initial, schema }: OrganizationForm<F, T>,
  fields: FormFields<F>,
): { value: T } | { errors: FieldErrors<F> } {
  const parsed = schema.safeParse(fields);
  if (parsed.success) return { value: parsed.data };
  return { errors: firstErrors(initial, parsed.error.issues.map(({ path, message }) => ({ field: path[0], message }))) };
}

/** Отказ с причиной сервис называет сам, о сбое и обрыве связи говорит экран. */
export function refusalText({ status, error }: RequestFailure, { failed, lost = failed }: { failed: string; lost?: string }): string {
  if (status === undefined) return lost;
  return status < 500 ? error : failed;
}

/** Почему сервис отказал: у полей, а если дело не в них — общим сообщением над кнопками. */
export function formProblem<F extends string>(
  form: Pick<OrganizationForm<F, unknown>, "initial" | "codes" | "failed" | "lost">,
  failure: RequestFailure,
): { errors: FieldErrors<F>; message: string } {
  const field = failure.code === undefined ? undefined : form.codes?.[failure.code];
  const errors = firstErrors(form.initial, field ? [{ field, message: failure.error }] : (failure.details ?? []));
  return { errors, message: Object.keys(errors).length ? "" : refusalText(failure, form) };
}
