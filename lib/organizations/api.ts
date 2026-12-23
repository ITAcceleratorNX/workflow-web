import type { ApiTransport } from "@/lib/api-transport";
import type {
  AppointedAdministrator,
  CandidatesPage,
  CreatedOrganization,
  IssuedPassword,
  NewOrganization,
  NextAdministrator,
  OrganizationCard,
  OrganizationChange,
  OrganizationSummary,
} from "./types";

/** API организаций для Руководителя. Транспорт подставляет `lib/organizations-api.ts`, тесты — свой. */
export function createOrganizationsApi(transport: ApiTransport) {
  return {
    /** Все организации платформы одним ответом, первой — TMK. */
    list: (signal?: AbortSignal) => transport<OrganizationSummary[]>("/organizations", { signal }),
    card: (id: number, signal?: AbortSignal) => transport<OrganizationCard>(`/organizations/${id}`, { signal }),
    /** `formKey` — один на открытую форму: повторная отправка не создаст вторую организацию. */
    create: (organization: NewOrganization, formKey: string) =>
      transport<CreatedOrganization>("/organizations", {
        method: "POST",
        body: organization,
        headers: { "Idempotency-Key": formKey },
      }),
    change: (id: number, change: OrganizationChange) =>
      transport<OrganizationCard>(`/organizations/${id}`, { method: "PATCH", body: change }),
    block: (id: number) => transport<OrganizationCard>(`/organizations/${id}/block`, { method: "POST" }),
    unblock: (id: number) => transport<OrganizationCard>(`/organizations/${id}/unblock`, { method: "POST" }),
    /** Сотрудники организации, кроме нынешнего Администратора, по алфавиту. `query` — слова из ФИО или телефон. */
    candidates: (id: number, query: string, signal?: AbortSignal) =>
      transport<CandidatesPage>(`/organizations/${id}/admin/candidates`, { params: query ? { q: query } : undefined, signal }),
    replaceAdministrator: (id: number, administrator: NextAdministrator) =>
      transport<AppointedAdministrator>(`/organizations/${id}/admin`, { method: "PUT", body: administrator }),
    issuePassword: (id: number) => transport<IssuedPassword>(`/organizations/${id}/admin/temporary-password`, { method: "POST" }),
  };
}
