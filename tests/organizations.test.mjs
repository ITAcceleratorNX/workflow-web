import assert from 'node:assert/strict';
import test from 'node:test';
import { createOrganizationsApi } from '../lib/organizations/api.ts';
import { routeId } from '../lib/route-id.ts';
import { importApp } from './app-modules.mjs';

const { administratorsLabel, filterOrganizations, NO_FILTER, registryTotals, usageLabel } = await importApp('lib/organizations/registry.ts');
const { changeOrganizationForm, employeeForm, formProblem, newAdministratorForm, newOrganizationForm, parseForm, refusalText } = await importApp(
  'lib/organizations/form.ts',
);
const { appointmentNotice, officesOverLimit } = await importApp('lib/organizations/card.ts');
const { getAdminManagerDesktopNav, isAdminManagerDesktopNavActive } = await importApp('constants/desktop-nav.ts');

const usage = (active, limit) => ({ active, limit, unlimited: limit === null, available: limit === null ? null : limit - active });
const admin = (full_name) => ({ id: 1, full_name });
const PLATFORM = { id: 1, name: 'TMK Limited', status: 'active', usage: usage(5, null), users_count: 248, admins: [admin('Алия Омарова'), admin('Илья Орлов'), admin('Мария Ким')] };
const PARK = { id: 2, name: 'Астана Парк', status: 'active', usage: usage(2, 3), users_count: 54, admins: [admin('Алексей Садыков')] };
const ALATAU = { id: 3, name: 'Алатау Девелопмент', status: 'blocked', usage: usage(1, 3), users_count: 28, admins: [] };
const ALL = [PLATFORM, PARK, ALATAU];

test('counts the whole platform, the blocked organizations included', () => {
  assert.deepEqual(registryTotals(ALL), { all: 3, active: 2, offices: 8, users: 330 });
  assert.deepEqual(registryTotals([]), { all: 0, active: 0, offices: 0, users: 0 });
});

test('finds organizations by the words of the name and by the status', () => {
  const names = (filter) => filterOrganizations(ALL, { ...NO_FILTER, ...filter }).map(({ id }) => id);
  assert.deepEqual(names({}), [1, 2, 3]);
  assert.deepEqual(names({ query: ' парк  астана ' }), [2]);
  assert.deepEqual(names({ status: 'blocked' }), [3]);
  assert.deepEqual(names({ query: 'парк', status: 'blocked' }), []);
});

test('describes the limit and the administrators of a row', () => {
  assert.deepEqual(ALL.map((organization) => usageLabel(organization.usage)), ['5 БЦ · Без лимита', '2 из 3', '1 из 3']);
  assert.deepEqual(ALL.map(({ admins }) => administratorsLabel(admins)), ['А. Омарова и ещё 2', 'А. Садыков', '—']);
});

const FIELDS = { name: ' Астана Парк ', admin_full_name: 'Алексей Садыков', admin_phone: '+7 700 000 00 23', office_limit: ' 3 ' };

test('sends the limit as a number and the texts without spaces around', () => {
  assert.deepEqual(parseForm(newOrganizationForm, FIELDS), {
    value: { name: 'Астана Парк', admin_full_name: 'Алексей Садыков', admin_phone: '+7 700 000 00 23', office_limit: 3 },
  });
});

test('asks for every field that is empty or wrong', () => {
  assert.deepEqual(parseForm(newOrganizationForm, newOrganizationForm.initial), {
    errors: {
      name: 'Укажите название организации',
      admin_full_name: 'Укажите ФИО Администратора',
      admin_phone: 'Укажите телефон',
      office_limit: 'Укажите целое число от 1',
    },
  });
  for (const office_limit of ['0', '-1', '1.5', '3 БЦ', '1234567890']) {
    assert.deepEqual(parseForm(newOrganizationForm, { ...FIELDS, office_limit }), { errors: { office_limit: 'Укажите целое число от 1' } }, office_limit);
  }
  assert.deepEqual(parseForm(newOrganizationForm, { ...FIELDS, admin_phone: '+7 700' }), { errors: { admin_phone: 'Укажите номер полностью: +7 XXX XXX XX XX' } });
});

test('shows a refusal next to its field, and anything else as one message', () => {
  const failure = (fields) => formProblem(newOrganizationForm, { ok: false, error: 'Причина', ...fields });
  const notCreated = 'Не удалось создать организацию. Данные сохранены в форме. Повторите попытку.';

  assert.deepEqual(failure({ status: 409, code: 'PHONE_UNAVAILABLE' }), { errors: { admin_phone: 'Причина' }, message: '' });
  assert.deepEqual(failure({
    status: 400,
    details: [{ field: 'name', message: 'Первая' }, { field: 'name', message: 'Вторая' }, { field: 'slug', message: 'Чужое поле' }],
  }), { errors: { name: 'Первая' }, message: '' });
  assert.deepEqual(failure({ status: 409, code: 'IDEMPOTENCY_CONFLICT' }), { errors: {}, message: 'Причина' });
  assert.deepEqual(failure({ status: 500 }), { errors: {}, message: notCreated });
  assert.deepEqual(failure({}), { errors: {}, message: notCreated });
});

test('sends only what was changed in the card', () => {
  const form = changeOrganizationForm(PARK);
  const change = (fields) => parseForm(form, { ...form.initial, ...fields });
  assert.deepEqual(form.initial, { name: 'Астана Парк', office_limit: '3' });
  assert.deepEqual(change({}), { value: {} });
  assert.deepEqual(change({ name: ' Астана Парк ', office_limit: ' 5' }), { value: { office_limit: 5 } });
  assert.deepEqual(change({ name: 'Парк' }), { value: { name: 'Парк' } });
  assert.deepEqual(change({ name: ' ', office_limit: '0' }), { errors: { name: 'Укажите название организации', office_limit: 'Укажите целое число от 1' } });
  assert.deepEqual(formProblem(form, { ok: false, status: 409, code: 'OFFICE_LIMIT_BELOW_USAGE', error: 'Причина' }), { errors: { office_limit: 'Причина' }, message: '' });
});

test('counts the offices to archive before the limit can be lowered', () => {
  const over = (active, limit) => officesOverLimit(usage(active, 3), limit);
  assert.equal(over(3, '2'), 1);
  assert.equal(over(3, ' 1 '), 2);
  // Меньше одного лимит не бывает: архивировать все БЦ не помогло бы.
  assert.equal(over(3, '0'), 2);
  for (const limit of ['3', '10', '', 'два', '1.5']) assert.equal(over(3, limit), 0, limit);
  assert.equal(over(0, '1'), 0);
});

test('appoints an employee by the number or a new person by the name and the phone', () => {
  assert.deepEqual(parseForm(employeeForm, { user_id: '' }), { errors: { user_id: 'Выберите сотрудника' } });
  assert.deepEqual(parseForm(employeeForm, { user_id: '7' }), { value: { user_id: 7 } });
  assert.deepEqual(parseForm(newAdministratorForm, newAdministratorForm.initial), { errors: { full_name: 'Укажите ФИО Администратора', phone: 'Укажите телефон' } });
  assert.deepEqual(parseForm(newAdministratorForm, { full_name: ' София Белова ', phone: '+7 700 000 00 42' }), {
    value: { full_name: 'София Белова', phone: '+7 700 000 00 42' },
  });
});

test('tells a refusal, a failure of the server and a lost answer apart', () => {
  const problem = (failure) => formProblem(newAdministratorForm, { ok: false, error: 'Причина', ...failure });
  assert.deepEqual(problem({ status: 409, code: 'PHONE_UNAVAILABLE' }), { errors: { phone: 'Причина' }, message: '' });
  assert.deepEqual(problem({ status: 400 }), { errors: {}, message: 'Причина' });
  assert.match(problem({ status: 500 }).message, /остался доступ/);
  // Без ответа неизвестно, у кого доступ: обещать, что он остался прежним, нельзя.
  assert.doesNotMatch(problem({}).message, /остался доступ/);
  assert.equal(refusalText({ ok: false, error: 'Нет соединения' }, { failed: 'Не удалось' }), 'Не удалось');
});

test('names the new administrator and says why there is no password for a new person', () => {
  const card = (fields, temporary_password) => ({
    ...PARK, admins: [{ ...admin('София Белова'), must_change_password: false, ...fields }], ...(temporary_password && { temporary_password }),
  });
  const appointed = 'София Белова — новый Администратор организации «Астана Парк».';
  assert.equal(appointmentNotice(card({}), false), appointed);
  assert.equal(appointmentNotice(card({ must_change_password: true }, 'secret'), true), appointed);
  assert.match(appointmentNotice(card({ must_change_password: true }), true), /выдайте новый/);
  assert.match(appointmentNotice(card({}), true), /пароль остался прежним/);
});

test('calls the service for every action of the card', async () => {
  const calls = [];
  const api = createOrganizationsApi(async (path, init = {}) => {
    calls.push([init.method ?? 'GET', path, init.body ?? init.params]);
    return { ok: true, data: null };
  });
  await api.change(7, { office_limit: 5 });
  await api.block(7);
  await api.unblock(7);
  await api.candidates(7, '');
  await api.candidates(7, 'ким');
  await api.replaceAdministrator(7, { user_id: 3 });
  await api.issuePassword(7);
  assert.deepEqual(calls, [
    ['PATCH', '/organizations/7', { office_limit: 5 }],
    ['POST', '/organizations/7/block', undefined],
    ['POST', '/organizations/7/unblock', undefined],
    ['GET', '/organizations/7/admin/candidates', undefined],
    ['GET', '/organizations/7/admin/candidates', { q: 'ким' }],
    ['PUT', '/organizations/7/admin', { user_id: 3 }],
    ['POST', '/organizations/7/admin/temporary-password', undefined],
  ]);
});

test('repeats the key of the form with every attempt to create', async () => {
  const calls = [];
  const api = createOrganizationsApi(async (path, init = {}) => {
    calls.push([path, init.method, init.body, init.headers]);
    return { ok: true, data: null };
  });
  await api.list();
  await api.card(7);
  await api.create({ name: 'Астана Парк' }, 'form-key');
  assert.deepEqual(calls, [
    ['/organizations', undefined, undefined, undefined],
    ['/organizations/7', undefined, undefined, undefined],
    ['/organizations', 'POST', { name: 'Астана Парк' }, { 'Idempotency-Key': 'form-key' }],
  ]);
});

test('reads only a record number from the address', () => {
  assert.equal(routeId('7'), 7);
  for (const other of ['current', '0', '-1', '7x', '', null, undefined]) assert.equal(routeId(other), null, String(other));
});

test('offers the organizations to the manager only, right after the management section', () => {
  const keys = (role) => getAdminManagerDesktopNav(role).map(({ key }) => key);
  const manager = keys('manager');
  assert.equal(manager.indexOf('organizations'), manager.indexOf('management') + 1);
  for (const role of ['admin-worker', 'department-head']) assert.ok(!keys(role).includes('organizations'), role);

  const active = (path) => getAdminManagerDesktopNav('manager').filter((item) => isAdminManagerDesktopNavActive(item, path, 'manager')).map(({ key }) => key);
  assert.deepEqual(active('/manager/organizations'), ['organizations']);
  assert.deepEqual(active('/manager/organizations/7'), ['organizations']);
});
