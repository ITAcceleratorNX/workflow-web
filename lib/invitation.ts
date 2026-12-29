import type { ApiTransport } from "@/lib/api-transport";

/**
 * Приглашение в БЦ — ссылка или QR-код `https://app.tmk-workflow.kz/i/<код>`. Если приложение установлено, система
 * открывает её в нём, иначе — страницу `/i/<код>`. Регистрируются по приглашению только в приложении.
 */
export interface InvitedOffice {
  id: number;
  name: string;
  city: string;
  address: string;
  photo: string | null;
}

/** Схема мобильного приложения: то же приглашение открывает `app/i/[code].tsx` в workflow-mobile. */
export function mobileAppInvitationUrl(code: string): string {
  return `workflowmobile://i/${encodeURIComponent(code)}`;
}

export const createInvitationApi = (transport: ApiTransport) => ({
  /** 404 — БЦ закрыт для регистрации или кода нет. */
  office: (code: string, signal?: AbortSignal) =>
    transport<{ office: InvitedOffice }>(`/v2/registration/invitations/${encodeURIComponent(code)}`, { signal }),
});
