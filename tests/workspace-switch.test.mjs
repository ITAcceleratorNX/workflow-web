import assert from 'node:assert/strict';
import test from 'node:test';
import { importApp } from './app-modules.mjs';

const { createWorkspaceSwitch } = await importApp('lib/organizations/workspace-switch.ts');

const TMK = { id: 1, name: 'TMK Limited', status: 'active' };
const ASTANA = { id: 2, name: 'Астана Парк', status: 'active' };
const SAMAL = { id: 3, name: 'Самал', status: 'active' };
const BLOCKED = { id: 4, name: 'Алатау', status: 'blocked' };

/** Страница с сервисом: `steps` — что произошло и в каком порядке. */
function page({ workspace = null, pathname = '/manager/requests/15', own = TMK.id, answer } = {}) {
  const steps = [];
  const visit = (action) => async (id) => {
    steps.push([action, id]);
    return answer ?? { ok: true, data: [TMK, ASTANA, SAMAL, BLOCKED].find((organization) => organization.id === id) };
  };
  const workspaceSwitch = createWorkspaceSwitch({
    api: { select: visit('select'), openPanel: visit('open panel'), closePanel: visit('close panel') },
    ownOrganizationId: () => own ?? undefined,
    workspace: () => workspace,
    save: (next) => steps.push(['save', next]),
    pathname: () => pathname,
    open: (path) => steps.push(['open', path]),
  });
  return { steps, workspaceSwitch };
}

const chosen = ({ id, name }) => ({ organizationId: id, organizationName: name });
const cabinetOf = (organization) => ({ ...chosen(organization), adminPanel: false });
const panelOf = (organization, cabinet = null) => ({ ...chosen(organization), adminPanel: true, cabinet });

test('saves the choice after the service agrees and opens the section again', async () => {
  const { steps, workspaceSwitch } = page();
  assert.equal((await workspaceSwitch.select(ASTANA.id)).ok, true);
  assert.deepEqual(steps, [['select', 2], ['save', cabinetOf(ASTANA)], ['open', '/manager/requests']]);
});

test('the own organization is not named in requests, unless it is not known yet', async () => {
  const known = page({ workspace: cabinetOf(ASTANA) });
  await known.workspaceSwitch.select(TMK.id);
  assert.deepEqual(known.steps[1], ['save', null]);

  const unknown = page({ workspace: cabinetOf(ASTANA), own: null });
  await unknown.workspaceSwitch.select(TMK.id);
  assert.deepEqual(unknown.steps[1], ['save', cabinetOf(TMK)]);
});

test('a refusal changes nothing', async () => {
  const lost = { ok: false, error: 'Нет соединения с сервером' };
  for (const act of [(s) => s.select(ASTANA.id), (s) => s.openPanel(ASTANA.id)]) {
    const { steps, workspaceSwitch } = page({ answer: lost });
    assert.equal(await act(workspaceSwitch), lost);
    assert.equal(steps.length, 1);
  }
});

test('an organization blocked meanwhile cannot be chosen', async () => {
  for (const act of [(s) => s.select(BLOCKED.id), (s) => s.openPanel(BLOCKED.id)]) {
    const { steps, workspaceSwitch } = page();
    const result = await act(workspaceSwitch);
    assert.deepEqual([result.ok, result.code], [false, 'ORGANIZATION_BLOCKED']);
    assert.equal(steps.length, 1);
  }
});

test('the panel opens on the offices and remembers whom the manager worked with', async () => {
  const own = page({ pathname: '/manager/organizations/2' });
  await own.workspaceSwitch.openPanel(ASTANA.id);
  assert.deepEqual(own.steps, [['open panel', 2], ['save', panelOf(ASTANA)], ['open', '/admin-worker/management/offices']]);

  const other = page({ workspace: cabinetOf(SAMAL) });
  await other.workspaceSwitch.openPanel(ASTANA.id);
  assert.deepEqual(other.steps[1], ['save', panelOf(ASTANA, chosen(SAMAL))]);
});

test('a choice in the panel opens the panel of the other organization', async () => {
  const { steps, workspaceSwitch } = page({ workspace: panelOf(ASTANA, chosen(SAMAL)), pathname: '/admin-worker/statistics' });
  await workspaceSwitch.select(TMK.id);
  assert.deepEqual(steps, [['open panel', 1], ['save', panelOf(TMK, chosen(SAMAL))], ['open', '/admin-worker/statistics']]);
});

test('the way back leads to the card and to the previous choice, even if the exit was not recorded', async () => {
  const answers = [undefined, { ok: false, error: 'Произошла ошибка', status: 500 }];
  for (const answer of answers) {
    const { steps, workspaceSwitch } = page({ workspace: panelOf(ASTANA, chosen(SAMAL)), answer });
    await workspaceSwitch.leavePanel();
    assert.deepEqual(steps, [['close panel', 2], ['save', cabinetOf(SAMAL)], ['open', '/manager/organizations/2']]);
  }
  const fromOwn = page({ workspace: panelOf(ASTANA) });
  await fromOwn.workspaceSwitch.leavePanel();
  assert.deepEqual(fromOwn.steps[1], ['save', null]);

  const outside = page({ workspace: cabinetOf(ASTANA) });
  await outside.workspaceSwitch.leavePanel();
  assert.deepEqual(outside.steps, []);
});

test('a silent service does not keep the manager in the panel', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { steps, workspaceSwitch } = page({ workspace: panelOf(ASTANA), answer: new Promise(() => {}) });
  const leaving = workspaceSwitch.leavePanel();
  t.mock.timers.tick(1499);
  await Promise.resolve();
  assert.deepEqual(steps, [['close panel', 2]]);
  t.mock.timers.tick(1);
  await leaving;
  assert.deepEqual(steps.at(-1), ['open', '/manager/organizations/2']);
});

test('blocking the organization in work returns the choice to the own one', () => {
  const working = page({ workspace: cabinetOf(ASTANA), pathname: '/manager/organizations/2' });
  working.workspaceSwitch.release(ASTANA.id);
  assert.deepEqual(working.steps, [['save', null], ['open', '/manager/organizations/2']]);

  const another = page({ workspace: cabinetOf(SAMAL) });
  another.workspaceSwitch.release(ASTANA.id);
  assert.deepEqual(another.steps, []);
});
