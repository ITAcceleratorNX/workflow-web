import { Building2 } from "lucide-react";

import { AuthLink } from "@/components/auth/auth-button";
import { AuthResultScreen } from "@/components/auth/auth-result";

export function OfficeHelp() {
  return (
    <AuthResultScreen
      icon={Building2}
      title="Не нашли свой БЦ?"
      text="Попросите у администрации вашего БЦ ссылку-приглашение. По ней город и бизнес-центр заполнятся автоматически."
    >
      <AuthLink href="/register/office" className="mt-[25px]">
        Вернуться к поиску
      </AuthLink>
    </AuthResultScreen>
  );
}
