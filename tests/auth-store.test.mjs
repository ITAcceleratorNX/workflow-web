import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import * as drafts from '../lib/create-request-draft.ts';
import * as workspaceRules from '../lib/workspace.ts';

const KEY = 'auth-storage';
const values = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) },
});
const saved = () => JSON.parse(values.get(KEY)).state;

const require = createRequire(import.meta.url);
const code = ts.transpileModule(await readFile(new URL('../stores/useAuthStore.tsx', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;

/** Новая загрузка страницы: хранилище браузера то же, память — чистая. */
function openPage() {
  const loaded = { exports: {} };
  vm.runInNewContext(code, {
    module: loaded, exports: loaded.exports,
    require: (id) => id === '@/lib/create-request-draft' ? drafts : id === '@/lib/workspace' ? workspaceRules : require(id),
  });
  return loaded.exports;
}

const manager = { id: 1, full_name: 'Ермек Садыков', role: 'manager', office_id: 3, office: { name: 'Орбита' } };
const cabinet = { organizationId: 2, organizationName: 'Астана Парк', adminPanel: false };
const panel = { ...cabinet, adminPanel: true, cabinet: null };

function signIn() {
  values.clear();
  const page = openPage();
  page.useAuthStore.getState().setAuth('token', 'manager', manager, 'refresh');
  return page;
}

test('a choice belongs to the next page load: this page keeps the previous organization', () => {
  const { useAuthStore, saveWorkspace } = signIn();
  saveWorkspace(panel);
  const { workspace, role, user } = useAuthStore.getState();
  assert.deepEqual([workspace, role, user.office_id], [null, 'manager', 3]);

  const opened = openPage().useAuthStore.getState();
  assert.deepEqual(opened.workspace, panel);
  assert.deepEqual([opened.role, opened.user.role, opened.user.office_id, opened.user.office], ['admin-worker', 'admin-worker', null, null]);
  assert.deepEqual(opened.account, manager);
  assert.equal(opened.token, 'token');
});

test('the browser keeps the person as they are, and not in the role of the panel', () => {
  signIn().saveWorkspace(panel);
  const { useAuthStore } = openPage();
  useAuthStore.getState().setTokens('renewed', 'refresh');
  assert.deepEqual([saved().role, saved().user, saved().workspace, saved().token], ['manager', manager, panel, 'renewed']);
});

test('a fresh profile does not close the panel, and an edited one is not lost on the way out', () => {
  signIn().saveWorkspace(panel);
  const { useAuthStore } = openPage();
  useAuthStore.getState().updateUser({ ...manager, position: 'Директор' });
  assert.equal(useAuthStore.getState().role, 'admin-worker');
  useAuthStore.getState().updateUser((account) => ({ ...account, full_name: 'Ермек Садыков-мл.' }));

  useAuthStore.getState().setWorkspace(null);
  const { role, user } = useAuthStore.getState();
  assert.deepEqual([role, user], ['manager', { ...manager, position: 'Директор', full_name: 'Ермек Садыков-мл.' }]);
});

test('signing out and a new sign-in return to the own organization', () => {
  for (const leave of [(state) => state.clearAuth(), (state) => state.setAuth('next', 'manager', manager, null)]) {
    signIn().saveWorkspace(panel);
    leave(openPage().useAuthStore.getState());
    assert.equal(saved().workspace, null);
    assert.equal(openPage().useAuthStore.getState().workspace, null);
  }
});

test('a sign-in saved before organizations appeared still opens the site', () => {
  values.clear();
  values.set(KEY, JSON.stringify({ state: { token: 'token', role: 'manager', user: manager, isGuest: false }, version: 0 }));
  const { account, user, role, workspace, token } = openPage().useAuthStore.getState();
  assert.deepEqual([account, user, role, workspace, token], [manager, manager, 'manager', null, 'token']);
});
