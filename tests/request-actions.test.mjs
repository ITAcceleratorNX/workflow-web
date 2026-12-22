import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Resolve the application aliases while loading the actual action config in Node.
const resolver = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (!specifier.startsWith("@/")) return nextResolve(specifier, context);
    return nextResolve(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
  },
});
const { getRequestActions } = await import("../lib/request-action-config.ts");
resolver.deregister();

const AUTHOR = 5;
const HEAD = 9;
const ADMIN = 3;
const HANDLERS = [
  "onShare", "onOpenComments", "onStaffStartGroup", "onAdminCompleteGroup", "onAssignExecutor", "onChangeExecutors",
  "onClientConfirm", "onClientRemark",
];

/** Labels of the menu for a request with one sub-request; every handler of the screen is connected. */
function labels({ status, category = "Техника", taken = null, userId = HEAD, userRole = "department-head", executors = [] }) {
  const subRequest = { id: 1, status, category: { name: category }, executors };
  const request = { id: 10, status, client_id: AUTHOR, taken_by_admin_id: taken, requests: [subRequest] };
  const handlers = Object.fromEntries(HANDLERS.map((name) => [name, () => {}]));
  return getRequestActions({ request, subRequest, userRole, userId, ...handlers }).map((action) => action.label);
}

const READ_ONLY = ["Поделиться ссылкой", "Комментарии"];

test("the head runs a request until the admin takes it, then only reads it", () => {
  const cases = [
    [{ status: "awaiting_assignment" }, ["Завершить без назначения", "Назначить исполнителей"]],
    [{ status: "assigned", executors: [{}] }, ["Завершить без назначения", "Изменить исполнителей"]],
    [{ status: "execution" }, ["Завершить без назначения", "Изменить исполнителей"]],
    [{ status: "awaiting_assignment", category: "Административные вопросы" }, ["Взять в работу", "Завершить заявку"]],
  ];
  for (const [request, actions] of cases) {
    const name = `${request.category ?? "Техника"} ${request.status}`;
    assert.deepEqual(labels(request), ["Поделиться ссылкой", "Комментировать", ...actions], name);
    assert.deepEqual(labels({ ...request, taken: ADMIN }), READ_ONLY, `${name}, taken by the admin`);
  }
});

test("the head stays the author of their own request even when the admin took it", () => {
  const own = { userId: AUTHOR, taken: ADMIN };
  assert.deepEqual(labels({ ...own, status: "awaiting_confirmation" }), [
    "Поделиться ссылкой", "Комментировать", "Подтвердить", "Есть замечания",
  ]);
  assert.deepEqual(labels({ ...own, status: "execution" }), ["Поделиться ссылкой", "Комментировать"], "but does not run it");
  assert.deepEqual(labels({ status: "awaiting_confirmation", taken: ADMIN }), READ_ONLY, "someone else's request");
});

test("a request taken by the admin stays the admin's to finish", () => {
  assert.ok(labels({ status: "execution", taken: ADMIN, userRole: "admin-worker", userId: ADMIN }).includes("Завершить без назначения"));
});
