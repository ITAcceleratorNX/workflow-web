import Image from "next/image";
import { Check } from "lucide-react";

import { officeAddress } from "@/lib/client-registration/search";
import type { RegistrationOffice } from "@/lib/client-registration/types";
import { getThumbnailUrl } from "@/lib/imageOptimization";
import { cn } from "@/lib/utils";

// Рамка есть всегда: выбранная карточка не сдвигает соседние.
const CARD = "flex min-h-[88px] w-full items-center gap-3 rounded-[15px] border-[1.5px] p-[10.5px] text-left";

/** БЦ, который уже выбран: в приглашении, в форме, в статусе запроса. */
export function OfficeCard({ office, className }: { office: RegistrationOffice; className?: string }) {
  return (
    <div className={cn(CARD, "border-ui-auth-card bg-ui-auth-card", className)}>
      <OfficeSummary office={office} address={officeAddress(office)} />
    </div>
  );
}

interface OfficeOptionProps {
  office: RegistrationOffice;
  chosen: boolean;
  onChoose: () => void;
}

/** БЦ в списке города. Город назван над списком, поэтому здесь только адрес. */
export function OfficeOption({ office, chosen, onChoose }: OfficeOptionProps) {
  return (
    <label
      className={cn(
        CARD,
        "cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ui-auth-link active:opacity-85",
        chosen ? "border-ui-auth-accent bg-ui-auth-chosen" : "border-ui-auth-card bg-ui-auth-card",
      )}
    >
      <input type="radio" name="office" value={office.id} checked={chosen} onChange={onChoose} className="sr-only" />
      <OfficeSummary office={office} address={office.address} />
      <span
        aria-hidden
        className={cn("flex size-[21px] shrink-0 items-center justify-center rounded-full", chosen ? "bg-ui-auth-accent text-white" : "border border-ui-auth-radio")}
      >
        {chosen ? <Check strokeWidth={1.9} className="size-[17px]" /> : null}
      </span>
    </label>
  );
}

/** Название и адрес показываем целиком: одноимённые БЦ различаются только адресом. */
function OfficeSummary({ office, address }: { office: RegistrationOffice; address: string }) {
  return (
    <>
      <span className="relative size-16 shrink-0 overflow-hidden rounded-[10px] bg-ui-auth-photo">
        {office.photo ? <Image src={getThumbnailUrl(office.photo)} alt="" fill sizes="64px" className="object-cover" /> : null}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="break-words text-base font-semibold leading-[21px]">{office.name}</span>
        <span className="break-words text-sm leading-[19px] text-ui-auth-card-text">{address}</span>
      </span>
    </>
  );
}

/** Место карточки, пока список загружается. */
export function OfficeCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn(CARD, "rounded-[14px] border-ui-auth-field bg-ui-auth-field", className)}>
      <span className="size-16 shrink-0 rounded-[10px] bg-ui-auth-card" />
      <span className="flex flex-1 flex-col gap-[15px] pl-0.5">
        <span className="h-[13px] w-[116px] rounded-[5px] bg-ui-auth-card" />
        <span className="h-2.5 w-40 max-w-full rounded-[5px] bg-ui-auth-card" />
      </span>
    </div>
  );
}
