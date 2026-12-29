import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const TONE = {
  notice: "bg-ui-auth-notice-soft text-ui-auth-link",
  success: "bg-ui-auth-success-soft text-ui-auth-success",
  danger: "bg-ui-auth-danger-soft text-ui-auth-danger",
};

/** `list` — вместо списка внутри шага, `waiting` — запрос ждёт решения: текст свободнее. */
const LOOK = {
  screen: { title: "mt-5 text-2xl leading-8", text: "mt-[9px] text-base leading-[21px]" },
  waiting: { title: "mt-[18px] text-2xl leading-8", text: "mt-5 text-[15px] leading-[22px]" },
  list: { title: "mt-5 text-xl leading-[27px]", text: "mt-[7px] text-[15px] leading-5" },
};

interface AuthResultProps {
  icon: LucideIcon;
  tone?: keyof typeof TONE;
  look?: keyof typeof LOOK;
  title: string;
  text: string;
}

/** Знак, заголовок и пояснение по центру. */
export function AuthResult({ icon: Icon, tone = "notice", look = "screen", title, text }: AuthResultProps) {
  const Title = look === "list" ? "h2" : "h1";
  return (
    <div role="status" className="flex flex-col items-center text-center">
      <span className={cn("flex size-[58px] items-center justify-center rounded-[18px]", TONE[tone])}>
        <Icon aria-hidden strokeWidth={1.9} className="size-8" />
      </span>
      <Title className={cn("font-semibold", LOOK[look].title)}>{title}</Title>
      <p className={cn("whitespace-pre-line text-ui-auth-muted", LOOK[look].text)}>{text}</p>
    </div>
  );
}

interface AuthResultScreenProps extends AuthResultProps {
  /** `center` — решение по запросу: посередине экрана. */
  place?: "top" | "center";
  /** Кнопки под пояснением. */
  children: ReactNode;
}

/** Экран, на котором кроме итога и кнопок ничего нет. */
export function AuthResultScreen({ place = "top", children, ...result }: AuthResultScreenProps) {
  const top = result.look === "waiting" ? "pt-[calc(env(safe-area-inset-top)+136px)]" : "pt-[calc(env(safe-area-inset-top)+99px)]";
  return (
    <main
      className={cn(
        "auth-theme flex min-h-dvh flex-col bg-ui-auth-canvas px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] text-ui-auth-fg",
        place === "center" ? "justify-center" : top,
      )}
    >
      <div className="mx-auto w-full max-w-[420px]">
        <AuthResult {...result} />
        {children}
      </div>
    </main>
  );
}
