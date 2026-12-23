"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { workspaceSwitch } from "@/lib/workspace-switch";
import { useAuthStore } from "@/stores/useAuthStore";

/** Над каждой страницей, пока открыта панель Администратора: чьей организацией управляет Руководитель и как вернуться. */
export function AdminPanelBanner() {
  const workspace = useAuthStore((state) => state.workspace);
  const [leaving, setLeaving] = useState(false);
  if (!workspace?.adminPanel) return null;

  const leave = () => {
    setLeaving(true);
    void workspaceSwitch.leavePanel();
  };

  return (
    <section
      aria-label="Панель Администратора"
      className="flex flex-col-reverse gap-2.5 rounded-xl border border-ui-org-line bg-ui-org-head p-3.5 md:flex-row md:items-center"
    >
      <Button
        variant="org-neutral"
        size="org"
        disabled={leaving}
        onClick={leave}
        className="h-[46px] shrink-0 gap-[9px] border-ui-org-return bg-ui-org-menu px-[15px] text-[15px] md:h-[42px] [&_svg]:size-5"
      >
        <ArrowLeft strokeWidth={1.8} />
        В кабинет руководителя
      </Button>
      <p className="min-w-0 flex-1 break-words text-[15px] font-medium leading-[18px] text-ui-fg/80 md:text-right">
        Вы управляете организацией {workspace.organizationName}
      </p>
    </section>
  );
}
