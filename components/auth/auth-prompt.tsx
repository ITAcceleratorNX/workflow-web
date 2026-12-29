import type { ComponentProps } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";

interface AuthPromptProps extends Omit<ComponentProps<typeof Link>, "children"> {
  question: string;
  action: string;
}

/** «Нет аккаунта? Зарегистрироваться» — вопрос и ссылка одной строкой. */
export function AuthPrompt({ question, action, className, ...link }: AuthPromptProps) {
  return (
    <Link
      {...link}
      className={cn(
        "flex min-h-11 flex-wrap items-center justify-center gap-x-[5px] rounded-lg text-[15px] leading-[21px] text-ui-auth-placeholder focus-visible:outline focus-visible:outline-2 focus-visible:outline-ui-auth-link active:opacity-60",
        className,
      )}
    >
      {question}
      <span className="font-semibold text-ui-auth-link">{action}</span>
    </Link>
  );
}
