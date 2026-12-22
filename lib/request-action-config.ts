/**
 * Действия по заявке — parity с workflow-mobile/components/requests/request-action-config.ts
 */
import { isAdministrativeRequestGroup } from "@/constants/requests";
import {
  canRateWork,
  canClientRespond,
  canCommentRequest,
  canConfirmWork,
  canDeleteRequests,
  canRejectRequest,
  headCannotManage,
} from "@/lib/request-permissions";
import type { RequestGroup, SubRequest } from "@/lib/types/request";

export type RequestUserRole =
  | "client"
  | "admin-worker"
  | "department-head"
  | "executor"
  | "manager";

export type RequestActionIcon =
  | "share"
  | "chat-bubble-outline"
  | "star"
  | "delete"
  | "play-arrow"
  | "check-circle"
  | "cancel"
  | "arrow-forward"
  | "person-add"
  | "done-all"
  | "playlist-add-check"
  | "edit"
  | "schedule";

export interface ActionItem {
  icon: RequestActionIcon;
  label: string;
  onClick: () => void;
  variant: "default" | "destructive" | "primary";
}

export interface GetActionsParams {
  request: RequestGroup;
  subRequest?: SubRequest | null;
  userRole: RequestUserRole;
  userServiceCategoryId?: number;
  userId?: number;
  isExecutorLeader?: boolean;
  onShare: () => void;
  onStartTask?: (id: number) => void;
  onCompleteTask?: (subReq: SubRequest) => void;
  onReject?: (subReq: SubRequest) => void;
  onDelete?: (subReq: SubRequest) => void;
  onAssignExecutor?: (subReq: SubRequest) => void;
  onChangeExecutors?: (subReq: SubRequest) => void;
  onRedirect?: (subReq: SubRequest) => void;
  onRateRequest?: (subReq: SubRequest) => void;
  onRateClient?: () => void;
  onToggleLongTerm?: (
    requestId: number,
    requestGroupId: number,
    currentStatus: boolean,
  ) => void;
  onAdminCompleteGroup?: () => void;
  onAdminAcceptGroup?: () => void;
  onAdminRejectGroup?: () => void;
  onStaffStartGroup?: (subReq: SubRequest) => void;
  /** «Взять в работу» — администратор закрепляет Техника/Клининг заявку за собой. */
  onAdminTakeGroup?: () => void;
  onEditRequestGroup?: () => void;
  onOpenComments?: () => void;
  /** Администратор подтверждает работы, отмеченные Исполнителем выполненными. */
  onAdminConfirmWork?: () => void;
  /** Автор заявки принимает результат («Подтвердить»). */
  onClientConfirm?: () => void;
  /** Автор заявки возвращает её на доработку («Есть замечания»). */
  onClientRemark?: () => void;
}

const STAFF_COMPLETE_SUB_STATUSES = ["in_progress", "awaiting_assignment", "assigned"];

/** Статусы, из которых офис-менеджер может взять подзаявку в работу без исполнителя. */
const STAFF_START_SUB_STATUSES = ["in_progress", "awaiting_assignment"];

/** У подзаявки есть назначенные исполнители. */
function hasAssignedExecutors(subRequest: SubRequest): boolean {
  return (subRequest.executors?.length ?? 0) > 0 || !!subRequest.executor;
}

/**
 * Подзаявку закрывает сотрудник (админ / офис-менеджер). Из «Исполнения» — только
 * когда исполнитель не назначен: такую заявку ведёт сам сотрудник, закрыть её
 * больше некому.
 */
export function isStaffCompletableSubRequest(subRequest: SubRequest): boolean {
  if (STAFF_COMPLETE_SUB_STATUSES.includes(subRequest.status)) return true;
  return subRequest.status === "execution" && !hasAssignedExecutors(subRequest);
}

/**
 * Техника/Клининг заявка ждёт решения администратора: взять в работу или передать
 * офис-менеджеру. До этого решения других действий по обработке у него нет.
 */
function isAwaitingAdminRouting(
  request: RequestGroup,
  userRole: RequestUserRole,
  isAdministrative: boolean,
): boolean {
  return (
    userRole === "admin-worker" &&
    !isAdministrative &&
    request.status === "in_progress" &&
    !request.taken_by_admin_id
  );
}

function canStaffCompleteWithoutAssignment(request: RequestGroup): boolean {
  if (["completed", "rejected", "cancelled"].includes(request.status)) {
    return false;
  }
  return (request.requests ?? []).some(isStaffCompletableSubRequest);
}

export function getRequestActions(params: GetActionsParams): ActionItem[] {
  const {
    request,
    subRequest,
    userRole,
    onShare,
    onStartTask,
    onCompleteTask,
    onReject,
    onDelete,
    onAssignExecutor,
    onChangeExecutors,
    onRedirect,
    onRateRequest,
    onRateClient,
    onToggleLongTerm,
    onAdminCompleteGroup,
    onAdminAcceptGroup,
    onAdminRejectGroup,
    onStaffStartGroup,
    onAdminTakeGroup,
    onEditRequestGroup,
    onOpenComments,
    onAdminConfirmWork,
    onClientConfirm,
    onClientRemark,
    isExecutorLeader,
  } = params;

  const actions: ActionItem[] = [];
  const isSub = !!subRequest;
  /** Административную заявку ведёт офис-менеджер; администратор только наблюдает. */
  const isAdministrative = isAdministrativeRequestGroup(request);
  const awaitingAdminRouting = isAwaitingAdminRouting(request, userRole, isAdministrative);

  const shareRoles: RequestUserRole[] = [
    "client",
    "executor",
    "manager",
    "department-head",
    "admin-worker",
  ];
  if (shareRoles.includes(userRole)) {
    actions.push({
      icon: "share",
      label: "Поделиться ссылкой",
      onClick: onShare,
      variant: "default",
    });
  }

  if (onOpenComments) {
    actions.push({
      icon: "chat-bubble-outline",
      label: canCommentRequest(userRole, params.userId, request) ? "Комментировать" : "Комментарии",
      onClick: onOpenComments,
      variant: "default",
    });
  }

  // Выполненная заявка ждёт автора: закрыть её вместо него другие роли не могут.
  if (canClientRespond(params.userId, request)) {
    if (onClientConfirm) {
      actions.push({
        icon: "check-circle",
        label: "Подтвердить",
        onClick: onClientConfirm,
        variant: "primary",
      });
    }
    if (onClientRemark) {
      actions.push({
        icon: "chat-bubble-outline",
        label: "Есть замечания",
        onClick: onClientRemark,
        variant: "default",
      });
    }
  }

  if (userRole === "client") {
    if (isSub && subRequest) {
      // Оценка необязательна и доступна после закрытия заявки.
      if (subRequest.status === "completed" && canRateWork(request) && onRateRequest) {
        actions.push({
          icon: "star",
          label: subRequest.rating ? "Изменить оценку" : "Оценить работу",
          onClick: () => onRateRequest(subRequest),
          variant: "primary",
        });
      }
    }
  }

  if (userRole === "executor" && isSub && subRequest && isExecutorLeader) {
    if (subRequest.status === "assigned" && onStartTask) {
      actions.push({
        icon: "play-arrow",
        label: "Начать задачу",
        onClick: () => onStartTask(subRequest.id),
        variant: "primary",
      });
    }
    if (subRequest.status === "execution" && onCompleteTask) {
      actions.push({
        icon: "check-circle",
        label: "Завершить задачу",
        onClick: () => onCompleteTask(subRequest),
        variant: "primary",
      });
    }
    if (
      (subRequest.status === "assigned" || subRequest.status === "execution") &&
      onReject
    ) {
      actions.push({
        icon: "cancel",
        label: "Отклонить",
        onClick: () => onReject(subRequest),
        variant: "destructive",
      });
    }
    if (subRequest.status !== "completed" && onRedirect) {
      actions.push({
        icon: "arrow-forward",
        label: "Перенаправить к другой категории",
        onClick: () => onRedirect(subRequest),
        variant: "default",
      });
    }
    if (request.status === "completed" && request.client?.role === "client" && onRateClient) {
      actions.push({
        icon: "star",
        label: "Оценить клиента",
        onClick: onRateClient,
        variant: "default",
      });
    }
  }

  if (userRole === "manager") {
    if (isSub && subRequest?.status === "completed" && canRateWork(request) && onRateRequest) {
      actions.push({
        icon: "star",
        label: subRequest.rating ? "Изменить оценку" : "Оценить работу",
        onClick: () => onRateRequest(subRequest),
        variant: "primary",
      });
    }
    // Удалять заявки может только Руководитель платформы — логически, с записью в журнале.
    const deleteTarget = isSub && subRequest ? subRequest : request.requests?.[0];
    if (onDelete && deleteTarget && canDeleteRequests(userRole)) {
      actions.push({
        icon: "delete",
        label: "Удалить заявку",
        onClick: () => onDelete(deleteTarget),
        variant: "destructive",
      });
    }
    if (request.status !== "completed" && onEditRequestGroup) {
      actions.push({
        icon: "edit",
        label: "Редактировать заявку",
        onClick: onEditRequestGroup,
        variant: "primary",
      });
    }
  }

  if (userRole === "department-head" && isSub && subRequest && !headCannotManage(userRole, request)) {
    if (
      isAdministrative &&
      onStaffStartGroup &&
      STAFF_START_SUB_STATUSES.includes(subRequest.status)
    ) {
      actions.push({
        icon: "play-arrow",
        label: "Взять в работу",
        onClick: () => onStaffStartGroup(subRequest),
        variant: "primary",
      });
    }
    if (onAdminCompleteGroup && canStaffCompleteWithoutAssignment(request)) {
      actions.push({
        icon: "done-all",
        label: isAdministrative ? "Завершить заявку" : "Завершить без назначения",
        onClick: onAdminCompleteGroup,
        variant: "primary",
      });
    }
    // Административную заявку офис-менеджер ведёт сам, исполнитель не назначается.
    if (!isAdministrative && subRequest.status === "awaiting_assignment" && onAssignExecutor) {
      actions.push({
        icon: "person-add",
        label: "Назначить исполнителей",
        onClick: () => onAssignExecutor(subRequest),
        variant: "primary",
      });
    }
    if (
      !isAdministrative &&
      subRequest.status !== "in_progress" &&
      subRequest.status !== "awaiting_assignment" &&
      subRequest.status !== "completed" &&
      onChangeExecutors
    ) {
      actions.push({
        icon: "person-add",
        label: "Изменить исполнителей",
        onClick: () => onChangeExecutors(subRequest),
        variant: "primary",
      });
    }
  }

  if (userRole === "admin-worker" && isSub && subRequest) {
    // Административную заявку администратор не подтверждает, не отклоняет,
    // не завершает и не редактирует — она закреплена за офис-менеджером.
    const canProcessGroup = request.status === "in_progress" && !isAdministrative;

    if (onAdminConfirmWork && canConfirmWork(userRole, request)) {
      actions.push({
        icon: "check-circle",
        label: "Подтвердить выполнение",
        onClick: onAdminConfirmWork,
        variant: "primary",
      });
    }
    if (onAdminTakeGroup && canProcessGroup && !request.taken_by_admin_id) {
      actions.push({
        icon: "play-arrow",
        label: "Взять в работу",
        onClick: onAdminTakeGroup,
        variant: "primary",
      });
    }
    if (onAdminAcceptGroup && canProcessGroup && !request.taken_by_admin_id) {
      actions.push({
        icon: "playlist-add-check",
        label: "Передать или назначить",
        onClick: onAdminAcceptGroup,
        variant: "primary",
      });
    }
    // Отклонить можно только новую заявку до первоначального подтверждения.
    if (onAdminRejectGroup && canProcessGroup && canRejectRequest(userRole, request)) {
      actions.push({
        icon: "cancel",
        label: "Отклонить заявку",
        onClick: onAdminRejectGroup,
        variant: "destructive",
      });
    }
    if (
      !isAdministrative &&
      !awaitingAdminRouting &&
      onAdminCompleteGroup &&
      canStaffCompleteWithoutAssignment(request)
    ) {
      actions.push({
        icon: "done-all",
        label: "Завершить без назначения",
        onClick: onAdminCompleteGroup,
        variant: "primary",
      });
    }
    if (subRequest.status === "completed" && canRateWork(request) && onRateRequest) {
      actions.push({
        icon: "star",
        label: subRequest.rating ? "Изменить оценку" : "Оценить работу",
        onClick: () => onRateRequest(subRequest),
        variant: "primary",
      });
    }
    if (
      onToggleLongTerm &&
      ["in_progress", "execution", "awaiting_assignment", "assigned"].includes(
        subRequest.status,
      ) &&
      request.request_type !== "recurring"
    ) {
      actions.push({
        icon: "schedule",
        label: subRequest.is_long_term
          ? "Снять с долгосрочных"
          : "Пометить как долгосрочную",
        onClick: () =>
          onToggleLongTerm(subRequest.id, request.id, subRequest.is_long_term ?? false),
        variant: "default",
      });
    }
    if (!isAdministrative && request.status !== "completed" && onEditRequestGroup) {
      actions.push({
        icon: "edit",
        label: "Редактировать заявку",
        onClick: onEditRequestGroup,
        variant: "primary",
      });
    }
  } else if (userRole === "admin-worker" && !isSub) {
    if (request.status === "completed" && onRateClient) {
      actions.push({
        icon: "star",
        label: "Оценить клиента",
        onClick: onRateClient,
        variant: "default",
      });
    }
  }

  return actions;
}
