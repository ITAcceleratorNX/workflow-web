import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import test from 'node:test';
import { actingAs, renamed, sectionRoot, visitKey, workspaceHeaders } from '../lib/workspace.ts';

const root = join(import.meta.dirname, '..');
const sourcesOf = (...folders) => folders.flatMap((folder) =>
  readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
    .map((entry) => relative(root, join(entry.parentPath, entry.name))));
const read = (path) => readFileSync(join(root, path), 'utf8');

const astana = { organizationId: 7, organizationName: 'Астана Парк', adminPanel: false };
const astanaPanel = { ...astana, adminPanel: true, cabinet: null };

test('names the organization the manager works with, and its panel only while it is open', () => {
  assert.deepEqual(workspaceHeaders(null), {});
  assert.deepEqual(workspaceHeaders(astana), { 'X-Organization-Id': '7' });
  assert.deepEqual(workspaceHeaders(astanaPanel), { 'X-Organization-Id': '7', 'X-Admin-Panel': 'true' });
});

test('every request goes through the shared client, so none can miss the chosen organization', () => {
  /** Мимо lib/api.ts: до входа и продление сессии. Токен устройства принадлежит человеку, а не организации. */
  const direct = new Set(['lib/api.ts', 'lib/auth.ts', 'lib/fcm.ts', 'lib/mobizon.ts', 'lib/public-transport.ts', 'lib/session-core.ts', 'lib/session.ts']);
  const sources = sourcesOf('app', 'components', 'hooks', 'lib', 'stores');
  assert.ok(sources.length > 300, String(sources.length));

  const others = sources.filter((path) => !direct.has(path)
    && /(fetch|axios(\.\w+)?)(<[^>]*>)?\(\s*[`"']?\$?\{?\s*API_BASE_URL/.test(read(path)));
  assert.deepEqual(others, []);
});

test('the panel gives the manager the administrator sections, and another organization leaves them without their own office', () => {
  const manager = { id: 1, full_name: 'Ермек Садыков', role: 'manager', office_id: 3, office: { name: 'Орбита' } };
  assert.equal(actingAs(manager, null), manager);
  assert.deepEqual(actingAs(manager, astana), { ...manager, office_id: null, office: null });
  assert.deepEqual(actingAs(manager, astanaPanel), { ...manager, role: 'admin-worker', office_id: null, office: null });
  // Профиль с сервера по-прежнему говорит «Руководитель», и панель от этого не закрывается.
  assert.equal(manager.role, 'manager');
});

test('tells apart whose data is on the screen', () => {
  const visits = [visitKey(null, astana), visitKey({ id: 1 }, null), visitKey({ id: 2 }, null), visitKey({ id: 1 }, astana), visitKey({ id: 1 }, astanaPanel)];
  assert.equal(visits[0], null);
  assert.equal(new Set(visits).size, visits.length);
  // Новое название — та же организация: открытые страницы не перезагружаются. Гость с id 0 — тоже вошедший.
  assert.equal(visitKey({ id: 1 }, { ...astana, organizationName: 'Астана Плаза' }), visits[3]);
  assert.notEqual(visitKey({ id: 0 }, null), null);
});

test('renames only the organization that is chosen', () => {
  assert.deepEqual(renamed(astanaPanel, { id: 7, name: 'Астана Плаза' }), { ...astanaPanel, organizationName: 'Астана Плаза' });
  assert.equal(renamed(astana, { id: 8, name: 'Самал' }), astana);
  assert.equal(renamed(null, { id: 7, name: 'Астана Плаза' }), null);
});

test('opens the section from its first page: a record and filters belong to the previous organization', () => {
  const roots = {
    '/manager/statistics': '/manager/statistics',
    '/manager/requests/15': '/manager/requests',
    '/admin-worker/management/news/surveys/4/edit': '/admin-worker/management/news',
    '/client/teams/4': '/client/tasks',
    '/booking/12': '/',
    '/i/7': '/',
    '/manager': '/manager',
    '/notifications/': '/notifications',
    '/': '/',
  };
  for (const [pathname, section] of Object.entries(roots)) assert.equal(sectionRoot(pathname), section);

  const pages = sourcesOf('app').filter((path) => /(^|\/)page\.tsx$/.test(path))
    .map((path) => `/${path.split('/').slice(1, -1).filter((part) => !part.startsWith('(')).join('/')}`);
  assert.ok(pages.length > 70, String(pages.length));
  const missing = pages.map((page) => sectionRoot(page.replaceAll(/\[\w+\]/g, '15'))).filter((section) => !pages.includes(section));
  assert.deepEqual(missing, []);
});

test('the browser keeps the sign-in and personal trackers, but no lists of an organization', () => {
  const kept = sourcesOf('app', 'components', 'hooks', 'lib', 'stores').filter((path) => /import \{[^}]*\bpersist\b[^}]*\} from ["']zustand\/middleware["']/.test(read(path)));
  assert.deepEqual(kept.sort(), [
    'stores/color-scheme-store.ts', 'stores/mood-store.ts', 'stores/registration-store.ts', 'stores/sleep-store.ts', 'stores/useAuthStore.tsx',
    'stores/useGuestDemoStore.ts', 'stores/usePedometerStore.ts', 'stores/water-store.ts',
  ]);
});
