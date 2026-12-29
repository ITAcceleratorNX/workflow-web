"use client";

import { useCallback, useEffect, useState } from "react";

import { useSubmission } from "@/hooks/use-submission";
import { checkStatusProblem } from "@/lib/client-registration/problems";
import { clientRegistrationApi } from "@/lib/client-registration-api";
import { useRegistrationStore } from "@/stores/registration-store";

/** Сколько ответ «Запрос ещё на проверке» стоит на месте кнопки. */
const ANSWER_MS = 2500;

/** Решение по запросу. Спрашивает при открытии страницы и возвращении на вкладку, а `check` — по кнопке. */
export function useRegistrationStatus(token: string) {
  const { saving: checking, submit } = useSubmission();
  const [answered, setAnswered] = useState(false);
  const [problem, setProblem] = useState("");

  const ask = useCallback(async () => {
    const result = await clientRegistrationApi.status(token);
    const { receiveStatus, expireConfirmation } = useRegistrationStore.getState();
    if (result.ok) receiveStatus(result.data);
    else if (result.status === 401) expireConfirmation();
    return result;
  }, [token]);

  useEffect(() => {
    const askWhenSeen = () => {
      if (document.visibilityState === "visible") void ask();
    };
    askWhenSeen();
    document.addEventListener("visibilitychange", askWhenSeen);
    return () => document.removeEventListener("visibilitychange", askWhenSeen);
  }, [ask]);

  useEffect(() => {
    if (!answered) return;
    const timer = setTimeout(() => setAnswered(false), ANSWER_MS);
    return () => clearTimeout(timer);
  }, [answered]);

  const check = async () => {
    setProblem("");
    const result = await submit(ask);
    if (result?.ok) setAnswered(true);
    else if (result) setProblem(checkStatusProblem(result));
  };

  return { checking, answered, problem, check };
}
