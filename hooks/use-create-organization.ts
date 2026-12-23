"use client";

import { useRef, useState, type FormEvent } from "react";
import { organizationsApi } from "@/lib/organizations-api";
import {
  creationProblem,
  EMPTY_ORGANIZATION,
  parseOrganization,
  type FieldErrors,
  type OrganizationField,
} from "@/lib/organizations/form";
import type { CreatedOrganization } from "@/lib/organizations/types";
import { newRequestId } from "@/lib/request-id";

/**
 * Форма новой организации, от открытия окна до ответа сервиса. `onRefused` — не создана или ответ не дошёл: тогда
 * организация могла и появиться, список стоит перечитать.
 */
export function useCreateOrganization(onCreated: (organization: CreatedOrganization) => void, onRefused: () => void) {
  const [fields, setFields] = useState(EMPTY_ORGANIZATION);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const [formKey] = useState(() => newRequestId());

  const change = (field: OrganizationField, value: string) => {
    setFields((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setMessage("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending.current) return;

    const parsed = parseOrganization(fields);
    if ("errors" in parsed) {
      setErrors(parsed.errors);
      return;
    }

    pending.current = true;
    setSaving(true);
    setErrors({});
    setMessage("");
    const result = await organizationsApi.create(parsed.organization, formKey);
    pending.current = false;
    setSaving(false);

    if (result.ok) {
      onCreated(result.data);
      return;
    }
    const problem = creationProblem(result);
    setErrors(problem.errors);
    setMessage(problem.message);
    onRefused();
  };

  return { fields, errors, message, saving, change, submit };
}
