import { z } from "zod";
import type { RequestFailure } from "@/lib/api-errors";
import { PHONE_REGEX } from "@/lib/phone-utils";
import type { NewOrganization } from "./types";

/** Поля формы, как их набирают: лимит — тоже текст. */
export type OrganizationFields = Record<keyof NewOrganization, string>;
export type OrganizationField = keyof OrganizationFields;
export type FieldErrors = Partial<Record<OrganizationField, string>>;

export const EMPTY_ORGANIZATION: OrganizationFields = { name: "", admin_full_name: "", admin_phone: "", office_limit: "" };

const text = (required: string) => z.string().trim().min(1, required).max(255, "Не длиннее 255 символов");

const newOrganizationSchema = z.object({
  name: text("Укажите название организации"),
  admin_full_name: text("Укажите ФИО Администратора"),
  admin_phone: z.string().trim().min(1, "Укажите телефон").regex(PHONE_REGEX, "Укажите номер полностью: +7 XXX XXX XX XX"),
  // До девяти цифр: больше не помещается в колонку сервиса.
  office_limit: z.string().trim().regex(/^[1-9]\d{0,8}$/, "Укажите целое число от 1").transform(Number),
});

const isField = (name: unknown): name is OrganizationField => typeof name === "string" && name in EMPTY_ORGANIZATION;

/** Первая ошибка каждого поля. */
function firstErrors(errors: { field: unknown; message: string }[]): FieldErrors {
  const found: FieldErrors = {};
  for (const { field, message } of errors) if (isField(field)) found[field] ??= message;
  return found;
}

export function parseOrganization(fields: OrganizationFields): { organization: NewOrganization } | { errors: FieldErrors } {
  const parsed = newOrganizationSchema.safeParse(fields);
  if (parsed.success) return { organization: parsed.data };
  return { errors: firstErrors(parsed.error.issues.map(({ path, message }) => ({ field: path[0], message }))) };
}

const NOT_CREATED = "Не удалось создать организацию. Данные сохранены в форме. Повторите попытку.";

/** Почему сервис не создал организацию: у полей, а если дело не в них — общим сообщением над кнопками. */
export function creationProblem({ status, code, error, details = [] }: RequestFailure): { errors: FieldErrors; message: string } {
  if (code === "PHONE_UNAVAILABLE") return { errors: { admin_phone: error }, message: "" };
  const errors = firstErrors(details);
  if (Object.keys(errors).length) return { errors, message: "" };
  // Отказ с причиной сервис называет сам. Сбой и обрыв связи — нет: организация могла и создаться, повтор это выяснит.
  return { errors, message: status !== undefined && status < 500 ? error : NOT_CREATED };
}
