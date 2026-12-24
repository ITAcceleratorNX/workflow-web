"use client";

import { useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { photoProblem } from "@/lib/offices/form";
import type { OfficePhoto } from "@/lib/offices/types";

interface PhotoFieldProps {
  /** Фото, которое у БЦ уже есть. */
  current?: string | null;
  value: OfficePhoto;
  disabled: boolean;
  onChange: (photo: OfficePhoto) => void;
}

/** «Фото офиса · необязательно»: выбрать, заменить или убрать. */
export function PhotoField({ current = null, value, disabled, onChange }: PhotoFieldProps) {
  const label = useId();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState("");
  const shown = value === undefined ? current : null;

  const choose = (file: File | undefined) => {
    if (!file) return;
    const text = photoProblem(file);
    setProblem(text);
    if (!text) onChange(file);
  };
  // Новый файл отменяют — возвращается прежнее фото; прежнее убирают — БЦ останется без фото.
  const remove = () => {
    setProblem("");
    onChange(value ? undefined : null);
  };

  return (
    <>
      <p id={label} className="text-sm leading-[19px] text-ui-org-muted">
        Фото офиса · необязательно
      </p>
      <div role="group" aria-labelledby={label} className="flex min-w-0 items-center gap-3">
        <input
          ref={input}
          type="file"
          accept="image/*"
          tabIndex={-1}
          aria-hidden
          className="hidden"
          onChange={(event) => {
            choose(event.target.files?.[0]);
            // Тот же файл можно выбрать ещё раз.
            event.target.value = "";
          }}
        />
        <Button type="button" variant="org-neutral" size="org" disabled={disabled} onClick={() => input.current?.click()}>
          Выбрать файл
        </Button>
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="Нынешнее фото" className="size-10 shrink-0 rounded-[10px] object-cover" />
        ) : null}
        {value ? <span className="min-w-0 truncate text-sm leading-[19px]">{value.name}</span> : null}
        {value || shown ? (
          <button
            type="button"
            aria-label="Убрать фото"
            disabled={disabled}
            onClick={remove}
            className="grid size-8 shrink-0 place-items-center rounded-[10px] text-ui-org-muted transition-colors hover:text-ui-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-fg/70"
          >
            <X className="size-4" aria-hidden />
          </button>
        ) : null}
      </div>
      {problem ? (
        <p role="alert" className="text-sm font-medium leading-[17px] text-ui-org-error">
          {problem}
        </p>
      ) : null}
    </>
  );
}
