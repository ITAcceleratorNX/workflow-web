import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import test from 'node:test';
import { workspaceHeaders } from '../lib/workspace.ts';

const root = join(import.meta.dirname, '..');

test('names the organization the manager works with, and its panel only while it is open', () => {
  const workspace = { organizationId: 7, organizationName: 'Астана Парк', adminPanel: false };
  assert.deepEqual(workspaceHeaders(null), {});
  assert.deepEqual(workspaceHeaders(workspace), { 'X-Organization-Id': '7' });
  assert.deepEqual(workspaceHeaders({ ...workspace, adminPanel: true }), { 'X-Organization-Id': '7', 'X-Admin-Panel': 'true' });
});

test('every request goes through the shared client, so none can miss the chosen organization', () => {
  /** Мимо lib/api.ts: до входа и продление сессии. Токен устройства принадлежит человеку, а не организации. */
  const direct = new Set(['lib/api.ts', 'lib/auth.ts', 'lib/fcm.ts', 'lib/mobizon.ts', 'lib/session-core.ts', 'lib/session.ts']);
  const sources = ['app', 'components', 'hooks', 'lib', 'stores'].flatMap((folder) =>
    readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
      .map((entry) => relative(root, join(entry.parentPath, entry.name))));
  assert.ok(sources.length > 300, String(sources.length));

  const others = sources.filter((path) => !direct.has(path)
    && /(fetch|axios(\.\w+)?)(<[^>]*>)?\(\s*[`"']?\$?\{?\s*API_BASE_URL/.test(readFileSync(join(root, path), 'utf8')));
  assert.deepEqual(others, []);
});
