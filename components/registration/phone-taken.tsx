import { Check } from "lucide-react";

import { AuthLink } from "@/components/auth/auth-button";
import { AuthResultScreen } from "@/components/auth/auth-result";

/** У номера уже есть аккаунт. В какой он организации, не говорим. Сам номер форма сброса пароля возьмёт из регистрации. */
export function PhoneTaken() {
  return (
    <AuthResultScreen icon={Check} title="Номер уже занят" text="Войдите с паролем или восстановите доступ.">
      <AuthLink href="/login" className="mt-[25px]">
        Войти
      </AuthLink>
      <AuthLink href="/reset-password" tone="link" className="mt-2.5">
        Забыли пароль?
      </AuthLink>
    </AuthResultScreen>
  );
}
