import { matchesEveryWord } from "@/lib/employee-display";
import { shortPersonName } from "@/lib/short-person-name";
import type { OfficeUsage, OrganizationAdmin, OrganizationStatus, OrganizationSummary } from "./types";

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** Показатели над списком: вся платформа, а не то, что осталось после поиска. */
export function registryTotals(organizations: OrganizationSummary[]) {
  return {
    all: organizations.length,
    active: organizations.filter(({ status }) => status === "active").length,
    offices: sum(organizations.map(({ usage }) => usage.active)),
    users: sum(organizations.map(({ users_count }) => users_count)),
  };
}

export interface RegistryFilter {
  /** Слова из названия в любом порядке. */
  query: string;
  /** null — все. */
  status: OrganizationStatus | null;
}

export const NO_FILTER: RegistryFilter = { query: "", status: null };

export function filterOrganizations(organizations: OrganizationSummary[], { query, status }: RegistryFilter) {
  return organizations.filter(
    (organization) => (status === null || organization.status === status) && matchesEveryWord(query, [organization.name]),
  );
}

/** «2 из 3»; у TMK — «5 БЦ · Без лимита». */
export function usageLabel({ active, limit, unlimited }: OfficeUsage): string {
  return unlimited ? `${active} БЦ · Без лимита` : `${active} из ${limit}`;
}

/** «А. Омарова и ещё 2». */
export function administratorsLabel(admins: OrganizationAdmin[]): string {
  if (!admins.length) return "—";
  const first = shortPersonName(admins[0].full_name);
  return admins.length > 1 ? `${first} и ещё ${admins.length - 1}` : first;
}
