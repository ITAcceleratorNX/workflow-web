import { createWorkspaceSwitch } from "@/lib/organizations/workspace-switch";
import { organizationsApi } from "@/lib/organizations-api";
import { saveWorkspace, useAuthStore } from "@/stores/useAuthStore";

export const workspaceSwitch = createWorkspaceSwitch({
  api: organizationsApi,
  ownOrganizationId: () => useAuthStore.getState().account?.organization?.id,
  workspace: () => useAuthStore.getState().workspace,
  save: saveWorkspace,
  pathname: () => window.location.pathname,
  open: (path) => window.location.replace(path),
});
