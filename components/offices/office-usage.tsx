import type { OfficeUsage } from "@/lib/organizations/types";

/** Занятые места рядом с вкладками. Кабинеты, переговорные и арендаторы мест не занимают. */
export function OfficeUsageCounter({ usage: { active, limit, unlimited } }: { usage: OfficeUsage }) {
  if (unlimited || limit === null) return <p className="text-base font-medium leading-[19px]">Без лимита</p>;
  return (
    <div className="flex items-center gap-3">
      <p className="flex gap-1.5 text-[13px] font-medium leading-4 text-ui-org-quiet">
        Подключено БЦ
        <span className="font-semibold text-ui-org-bright">
          {active} из {limit}
        </span>
      </p>
      <span aria-hidden className="h-1 w-24 overflow-hidden rounded-full bg-ui-org-control-line">
        <span
          className="block h-full rounded-full bg-ui-org-accent transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${Math.min(1, active / limit) * 100}%` }}
        />
      </span>
    </div>
  );
}
