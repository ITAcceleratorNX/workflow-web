"use client";

import { useId } from "react";
import * as Select from "@radix-ui/react-select";
import { ChevronDown } from "lucide-react";

import { AuthLabel } from "@/components/auth/auth-field";
import { ChoiceMenu, type MenuOption } from "@/components/registration/choice-menu";
import { cn } from "@/lib/utils";

interface SelectFieldProps<Option extends MenuOption> {
  label: string;
  chosen: Option | null;
  options: readonly Option[];
  onChoose: (option: Option) => void;
  /** Что в поле, пока ничего не выбрано. */
  hint?: string;
  /** `filled` — как заполненное поле формы: у значения есть обычный вариант, например роль «Клиент». */
  look?: "filled" | "list";
  disabled?: boolean;
  className?: string;
}

/** Поле, значение которого выбирают из списка. */
export function SelectField<Option extends MenuOption>({ label, chosen, options, onChoose, hint, look = "list", disabled, className }: SelectFieldProps<Option>) {
  const id = useId();
  const choose = (value: string) => {
    const option = options.find((item) => String(item.id) === value);
    if (option) onChoose(option);
  };
  return (
    <div className={cn("flex flex-col gap-[7px]", className)}>
      <AuthLabel htmlFor={id}>{label}</AuthLabel>
      <Select.Root value={chosen ? String(chosen.id) : ""} onValueChange={choose} disabled={disabled}>
        <Select.Trigger id={id} className={cn(SELECT_BOX, look === "filled" ? "h-11 border-ui-auth-form-line bg-ui-auth-form" : "h-12 border-ui-auth-select-line bg-ui-auth-select")}>
          <span className={cn("min-w-0 truncate", !chosen && "text-ui-auth-hint")}>
            <Select.Value placeholder={hint} />
          </span>
          <ChevronDown aria-hidden strokeWidth={1.9} className="size-[19px] shrink-0 text-ui-auth-radio group-data-[state=open]:rotate-180" />
        </Select.Trigger>
        <ChoiceMenu look="form" options={options} />
      </Select.Root>
    </div>
  );
}

const SELECT_BOX =
  "group flex w-full items-center justify-between gap-2 rounded-lg border px-3.5 text-left text-base leading-[21px] outline-none focus-visible:border-ui-auth-link";

/** Тот же вид, пока список не загрузился: нажатие запросит его снова. */
export function SelectFieldFailed({ label, onRetry, disabled, className }: { label: string; onRetry: () => void; disabled?: boolean; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-[7px]", className)}>
      <AuthLabel>{label}</AuthLabel>
      <button
        type="button"
        onClick={onRetry}
        disabled={disabled}
        aria-label={`${label}: список не загрузился. Повторить`}
        className={cn(SELECT_BOX, "h-12 border-ui-auth-select-line bg-ui-auth-select text-ui-auth-hint")}
      >
        Не загрузилось. Нажмите, чтобы повторить
      </button>
    </div>
  );
}
