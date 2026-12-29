/**
 * Приглашение в БЦ — ссылка или QR-код `https://app.tmk-workflow.kz/i/<код>`. В установленном приложении его открывает
 * `app/i/[code].tsx` из workflow-mobile, иначе — страница `/i/<код>` этого сайта.
 */
export function mobileAppInvitationUrl(code: string): string {
  return `workflowmobile://i/${encodeURIComponent(code)}`;
}
