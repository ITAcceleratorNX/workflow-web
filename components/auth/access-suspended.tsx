"use client";

import { AccessCard } from "@/components/auth/access-card";
import { Button } from "@/components/ui/button";
import type { AccessSuspension } from "@/lib/access-suspension";

interface AccessSuspendedProps {
  suspension: AccessSuspension;
  onClose: () => void;
}

/** Организация заблокирована: войти или продолжить работу нельзя. */
export function AccessSuspended({ suspension, onClose }: AccessSuspendedProps) {
  return (
    <AccessCard title="Доступ приостановлен" organizationName={suspension.organizationName} role={suspension.role}>
      <p role="alert" className="text-base leading-[23px] text-ui-org-soft">
        {suspension.message}
      </p>
      <Button variant="org-accent" size="org-window" className="self-start" onClick={onClose}>
        Вернуться ко входу
      </Button>
    </AccessCard>
  );
}
