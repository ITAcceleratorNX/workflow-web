import type { ButtonHTMLAttributes, ComponentProps } from "react";
import Link from "next/link";
import { cva } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

const look = cva(
  "flex w-full items-center justify-center gap-2 px-4 py-2 text-center text-[15px] font-semibold leading-5 transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-auth-link active:opacity-80 disabled:pointer-events-none",
  {
    variants: {
      tone: {
        /** Главное действие. */
        accent: "min-h-[50px] rounded-[14px] bg-ui-auth-accent text-white",
        /** Второе действие рядом с главным. */
        plain: "min-h-[50px] rounded-[14px] bg-ui-auth-card text-ui-auth-fg",
        /** Без заливки. */
        link: "min-h-11 rounded-[14px] text-ui-auth-link",
        /** Ответ на месте кнопки: «Запрос ещё на проверке». */
        result: "min-h-[50px] rounded-[14px] bg-ui-auth-result text-ui-auth-on-result",
      },
    },
    defaultVariants: { tone: "accent" },
  },
);

type Tone = "accent" | "plain" | "link" | "result";

/** Как выглядит недоступная главная кнопка: `dim` — ждёт, пока заполнят поля, `neutral` — действовать пока не с чем. */
const IDLE = {
  dim: "disabled:bg-ui-auth-dim disabled:text-ui-auth-on-dim",
  neutral: "disabled:bg-ui-auth-neutral disabled:text-ui-auth-on-neutral",
};

interface AuthButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone;
  idle?: keyof typeof IDLE;
  /** Действие выполняется: слева крутится значок, повторное нажатие не сработает. */
  busy?: boolean;
}

export function AuthButton({ tone = "accent", idle = "dim", busy = false, disabled, className, children, ...button }: AuthButtonProps) {
  return (
    <button
      type="button"
      {...button}
      disabled={disabled || busy}
      aria-busy={busy}
      className={cn(look({ tone }), tone === "accent" && !busy && IDLE[idle], busy && "rounded-lg bg-ui-auth-neutral text-ui-auth-fg", className)}
    >
      {busy ? <LoaderCircle aria-hidden strokeWidth={1.9} className="size-[19px] shrink-0 animate-spin" /> : null}
      {children}
    </button>
  );
}

/** Ссылка, которая выглядит как кнопка. */
export function AuthLink({ tone, className, ...link }: ComponentProps<typeof Link> & { tone?: Tone }) {
  return <Link {...link} className={cn(look({ tone }), className)} />;
}
