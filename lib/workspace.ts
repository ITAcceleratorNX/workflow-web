/** Организация, выбранная для работы. */
export interface ChosenOrganization {
  organizationId: number;
  organizationName: string;
}

/**
 * С какой организацией работает Руководитель TMK и открыта ли её панель Администратора. Хранится рядом со входом
 * (useAuthStore), поэтому одна на все вкладки. null — выбрана своя организация, TMK Limited.
 */
export interface Workspace extends ChosenOrganization {
  /** Открыта панель Администратора этой организации. */
  adminPanel: boolean;
  /** Для панели: с кем Руководитель работал в своём кабинете, туда он и вернётся; null — со своей организацией. */
  cabinet?: ChosenOrganization | null;
}

/** В панели действуют права Администратора организации. */
const PANEL_ROLE = 'admin-worker';

/** Заголовки выбора для каждого запроса к API: сервис выбор не хранит. Для остальных ролей они ничего не меняют. */
export function workspaceHeaders(workspace: Workspace | null): Record<string, string> {
  if (!workspace) return {};
  return {
    'X-Organization-Id': String(workspace.organizationId),
    ...(workspace.adminPanel ? { 'X-Admin-Panel': 'true' } : {}),
  };
}

/**
 * В каком качестве человек сейчас работает. В панели он — Администратор организации, а не Руководитель. Своего офиса в
 * чужой организации у него нет, иначе разделы запросили бы офис TMK.
 */
export function actingAs<U extends { role: string; office_id: number | null; office: unknown }>(
  account: U,
  workspace: Workspace | null,
): U {
  if (!workspace) return account;
  return { ...account, role: workspace.adminPanel ? PANEL_ROLE : account.role, office_id: null, office: null };
}

/** Чьи данные на экране: кто вошёл, с какой организацией работает и в панели ли. null — никто не вошёл. */
export function visitKey(account: { id: number } | null, workspace: Workspace | null): string | null {
  if (!account) return null;
  return [account.id, workspace?.organizationId ?? 'own', workspace?.adminPanel ? 'panel' : 'cabinet'].join(':');
}

/** Организацию переименовали: новое название — там, где она выбрана. */
export function renamed(workspace: Workspace | null, { id, name }: { id: number; name: string }): Workspace | null {
  return workspace?.organizationId === id ? { ...workspace, organizationName: name } : workspace;
}

/** Разделы записей, у которых нет своей страницы со списком: где эти записи перечислены. */
const LISTED_AT: Readonly<Record<string, string>> = {
  '/booking': '/',
  '/chat-bot/chat': '/chat-bot',
  '/client/surveys': '/client/news',
  '/client/teams': '/client/tasks',
  '/i': '/',
  '/r': '/',
};

/**
 * Главная страница раздела: `/manager/requests/15?office=2` → `/manager/requests`. Запись и фильтры принадлежат прежней
 * организации, поэтому после её смены раздел открывается с начала, со «Всеми офисами». В управлении раздел глубже:
 * `/admin-worker/management/offices`.
 */
export function sectionRoot(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean);
  const depth = parts[1] === 'management' ? 3 : 2;
  const record = parts.findIndex((part) => /\d/.test(part));
  const section = `/${parts.slice(0, record < 0 ? depth : Math.min(record, depth)).join('/')}`;
  return LISTED_AT[section] ?? section;
}
