import { suspensionOf, type AccessSuspension } from '@/lib/access-suspension';
import { API_BASE_URL } from '@/lib/api';
import type { AuthUser } from '@/stores/useAuthStore';

export interface LoginResponse {
  token: string;
  /** Продление входа без пароля (lib/session.ts). */
  refresh_token?: string;
  role?: string;
}

/** Во входе или сбросе пароля отказано, потому что организация заблокирована. */
export class AccessSuspendedError extends Error {
  readonly suspension: AccessSuspension;

  constructor(suspension: AccessSuspension) {
    super(suspension.message);
    this.suspension = suspension;
  }
}

function parseAuthError(data: unknown, fallback: string): string {
  const err = data as {
    details?: { message?: string }[];
    message?: string;
  };
  return err?.details?.[0]?.message || err?.message || fallback;
}

/** Ошибка отказа во входе: блокировку организации показывает свой экран, остальное — строка под формой. */
function signInError(data: unknown, fallback: string): Error {
  const suspension = suspensionOf(data);
  return suspension ? new AccessSuspendedError(suspension) : new Error(parseAuthError(data, fallback));
}

export async function loginWithPhone(
  phone: string,
  password: string
): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // Сессия с автопродлением: пользователь входит один раз, дальше токен продлевается сам.
    body: JSON.stringify({ phone, password, with_refresh_token: true }),
    credentials: 'include',
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw signInError(data, 'Ошибка входа');
  }

  return data as LoginResponse;
}

export async function getCurrentUser(token: string): Promise<AuthUser> {
  const response = await fetch(`${API_BASE_URL}/users/me`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(parseAuthError(data, 'Не удалось получить данные пользователя'));
  }

  return data as AuthUser;
}

export async function resetPassword(
  phone: string,
  verificationCode: string,
  newPassword: string
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone,
      verification_code: verificationCode,
      new_password: newPassword,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw signInError(data, 'Ошибка при сбросе пароля');
  }
}
