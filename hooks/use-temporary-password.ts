'use client';

import { useCallback, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { resetPasswordNewPasswordSchema } from '@/lib/password-schema';
import { changePassword } from '@/lib/profile-api';
import { getZodErrorMessage } from '@/lib/registration-schema';
import { signOut } from '@/lib/session';
import { useAuthStore } from '@/stores/useAuthStore';

/** Новый пароль вместо временного: после сохранения TemporaryPasswordGate сам открывает кабинет. */
export function useTemporaryPassword() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  const save = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      if (pending.current) return;

      const parsed = resetPasswordNewPasswordSchema.safeParse({ newPassword, confirmPassword });
      if (!parsed.success) {
        setError(getZodErrorMessage(parsed.error));
        return;
      }

      pending.current = true;
      setSaving(true);
      setError('');
      const result = await changePassword({ newPassword });
      pending.current = false;
      setSaving(false);

      if (result.ok) useAuthStore.getState().updateUser({ must_change_password: false });
      else setError(result.error);
    },
    [newPassword, confirmPassword],
  );

  const leave = useCallback(() => {
    void signOut();
    router.replace('/login');
  }, [router]);

  const edit = (set: (value: string) => void) => (value: string) => {
    set(value);
    setError('');
  };

  return {
    newPassword,
    setNewPassword: edit(setNewPassword),
    confirmPassword,
    setConfirmPassword: edit(setConfirmPassword),
    error,
    saving,
    save,
    leave,
  };
}
