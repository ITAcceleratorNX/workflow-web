import type { OrganizationStatus } from "@/lib/organizations/types";
import { cn } from "@/lib/utils";

export const STATUS_LABELS: Record<OrganizationStatus, string> = { active: "Активна", blocked: "Заблокирована" };

/** Плашка статуса организации в списке и в карточке. */
export function OrganizationStatusBadge({ status }: { status: OrganizationStatus }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-full px-[11px] text-[13px] font-medium leading-[17px]",
        status === "active" ? "bg-ui-org-success-soft text-ui-org-success" : "bg-ui-org-danger-soft text-ui-org-danger",
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
