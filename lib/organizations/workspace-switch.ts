import type { ApiResponse } from "@/lib/api-transport";
import { LEAVING_WAIT_MS, waitAtMost } from "@/lib/wait-at-most";
import { sectionRoot, type ChosenOrganization, type Workspace } from "@/lib/workspace";
import type { OrganizationReference } from "./types";

interface WorkspaceSwitchDependencies {
  api: {
    select: (id: number) => Promise<ApiResponse<OrganizationReference>>;
    openPanel: (id: number) => Promise<ApiResponse<OrganizationReference>>;
    closePanel: (id: number) => Promise<ApiResponse<OrganizationReference>>;
  };
  /** Своя организация Руководителя: её в запросах не называют. */
  ownOrganizationId: () => number | undefined;
  workspace: () => Workspace | null;
  /** Запоминает выбор для следующей загрузки. */
  save: (workspace: Workspace | null) => void;
  pathname: () => string;
  /** Полная загрузка страницы: память прежней вместе с опоздавшими ответами исчезает. */
  open: (path: string) => void;
}

/** Главный раздел панели — управление БЦ. */
const PANEL_HOME = "/admin-worker/management/offices";

/** Организацию заблокировали, пока список был на экране. */
const BLOCKED = { ok: false, status: 409, error: "Организация заблокирована", code: "ORGANIZATION_BLOCKED" } as const;

const chosen = ({ id, name }: OrganizationReference): ChosenOrganization => ({ organizationId: id, organizationName: name });

/**
 * Смена рабочей организации и панель Администратора. Прежний выбор действует, пока сервис не подтвердит новый: при отказе
 * на экране ничего не меняется. После подтверждения страница открывается заново.
 */
export function createWorkspaceSwitch({ api, ownOrganizationId, workspace, save, pathname, open }: WorkspaceSwitchDependencies) {
  const enter = async (
    request: Promise<ApiResponse<OrganizationReference>>,
    next: (organization: OrganizationReference) => Workspace | null,
    path: string,
  ) => {
    const result = await request;
    if (!result.ok) return result;
    if (result.data.status === "blocked") return BLOCKED;
    save(next(result.data));
    open(path);
    return result;
  };

  return {
    /** Выбор в шапке. В панели он открывает панель другой организации. */
    select(id: number) {
      const current = workspace();
      const section = sectionRoot(pathname());
      if (current?.adminPanel) {
        return enter(api.openPanel(id), (organization) => ({ ...current, ...chosen(organization) }), section);
      }
      return enter(
        api.select(id),
        (organization) => (organization.id === ownOrganizationId() ? null : { ...chosen(organization), adminPanel: false }),
        section,
      );
    },

    /** Из карточки организации — в её панель. */
    openPanel(id: number) {
      const current = workspace();
      const cabinet = current && { organizationId: current.organizationId, organizationName: current.organizationName };
      return enter(api.openPanel(id), (organization) => ({ ...chosen(organization), adminPanel: true, cabinet }), PANEL_HOME);
    },

    /** «В кабинет руководителя»: в карточку этой организации. Сервис только запоминает выход, поэтому отказ и плохая связь не держат в панели. */
    async leavePanel() {
      const current = workspace();
      if (!current?.adminPanel) return;
      await waitAtMost(api.closePanel(current.organizationId), LEAVING_WAIT_MS);
      save(current.cabinet ? { ...current.cabinet, adminPanel: false } : null);
      open(`/manager/organizations/${current.organizationId}`);
    },

    /** Организацию заблокировали в карточке. Если с ней работали, выбор возвращается к своей. */
    release(id: number) {
      if (workspace()?.organizationId !== id) return;
      save(null);
      open(pathname());
    },
  };
}
