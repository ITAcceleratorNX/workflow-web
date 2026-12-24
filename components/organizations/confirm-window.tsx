"use client";

import { useState } from "react";
import { useSubmission } from "@/hooks/use-submission";
import type { RequestFailure } from "@/lib/api-errors";
import type { ApiResponse } from "@/lib/api-transport";
import { refusalText } from "@/lib/organizations/form";
import { Notice, OrganizationWindow, WindowForm, WindowSubmit } from "./organization-window";

interface ConfirmWindowProps<T> {
  title: string;
  text: string;
  label: string;
  savingLabel: string;
  /** Действие закрывает людям доступ. */
  danger?: boolean;
  /** Сбой: что не получилось и что делать. */
  failed: string;
  send: () => Promise<ApiResponse<T>>;
  onDone: (result: T) => void;
  /** Действие не прошло. Окно остаётся с причиной, если экран не закроет его сам. */
  onRefused: (failure: RequestFailure) => void;
  onClose: () => void;
}

/** Вопрос перед действием. Отказ остаётся в окне: можно повторить или отменить. */
export function ConfirmWindow<T>({ title, text, label, savingLabel, danger, failed, send, onDone, onRefused, onClose }: ConfirmWindowProps<T>) {
  const [message, setMessage] = useState("");
  const { saving, submit } = useSubmission();

  const confirm = async () => {
    const result = await submit(() => {
      setMessage("");
      return send();
    });
    if (!result) return;
    if (result.ok) {
      onDone(result.data);
      return;
    }
    setMessage(refusalText(result, { failed }));
    onRefused(result);
  };

  return (
    <OrganizationWindow look="question" title={title} text={text} onEscape={saving ? undefined : onClose}>
      <WindowForm onSubmit={confirm}>
        {message ? <Notice tone="failed">{message}</Notice> : null}
        <WindowSubmit look={danger ? "danger" : "question"} label={label} savingLabel={savingLabel} saving={saving} onCancel={onClose} />
      </WindowForm>
    </OrganizationWindow>
  );
}
