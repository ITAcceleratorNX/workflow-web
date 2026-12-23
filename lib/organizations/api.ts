import type { ApiTransport } from "@/lib/api-transport";
import type { CreatedOrganization, NewOrganization, OrganizationCard, OrganizationSummary } from "./types";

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
  };
}
