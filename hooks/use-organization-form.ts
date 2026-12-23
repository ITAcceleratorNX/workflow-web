"use client";

import { useState } from "react";
import { useSubmission } from "@/hooks/use-submission";
import type { ApiResponse } from "@/lib/api-transport";
import { formProblem, parseForm, type FieldErrors, type OrganizationForm } from "@/lib/organizations/form";

interface FormHandlers<T, R> {
  send: (value: T) => Promise<ApiResponse<R>>;
  onDone: (result: R) => void;
  /** Отказ, сбой или обрыв связи: данные под окном могли измениться, их стоит перечитать. */
  onRefused: () => void;
}

/** Форма окна организации: поля, ошибки у полей, общее сообщение и отправка без повторов. */
export function useOrganizationForm<F extends string, T, R>(form: OrganizationForm<F, T>, { send, onDone, onRefused }: FormHandlers<T, R>) {
  const [fields, setFields] = useState(form.initial);
  const [errors, setErrors] = useState<FieldErrors<F>>({});
  const [message, setMessage] = useState("");
  const { saving, submit: sendOnce } = useSubmission();

  const change = (field: F, value: string) => {
    setFields((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setMessage("");
  };

  const submit = async () => {
    const parsed = parseForm(form, fields);
    if ("errors" in parsed) {
      setErrors(parsed.errors);
      return;
    }
    const result = await sendOnce(() => {
      setErrors({});
      setMessage("");
      return send(parsed.value);
    });
    if (!result) return;
    if (result.ok) {
      onDone(result.data);
      return;
    }
    const problem = formProblem(form, result);
    setErrors(problem.errors);
    setMessage(problem.message);
    onRefused();
  };

  /** Свойства поля окна. */
  const field = (name: F) => ({
    value: fields[name],
    error: errors[name],
    onChange: (value: string) => change(name, value),
    readOnly: saving,
  });

  return { fields, errors, message, saving, change, submit, field };
}
