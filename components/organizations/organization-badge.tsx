import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Плашка организации в шапке. */
const BADGE =
  "flex h-[41px] min-w-0 max-w-[240px] items-center gap-2 rounded-[10px] border border-white/[0.08] bg-[#2C2C2E] px-3.5 text-sm font-semibold text-white";

export function OrganizationBadge({ name }: { name: string }) {
  return (
    <span title={name} className={BADGE}>
      <span className="truncate">{name}</span>
    </span>
  );
}

/** Та же плашка, которая открывает список. */
export function OrganizationBadgeButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(BADGE, "transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-fg/70", className)}
      {...props}
    />
  );
}
