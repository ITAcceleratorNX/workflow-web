import assert from 'node:assert/strict';
import test from 'node:test';
import { createOfficesApi } from '../lib/offices/api.ts';
import { pointOnMap, splitCoordinatesPair } from '../lib/offices/coordinates.ts';
import { archiveConsequences, asSentence, officeAddress, officeTitle, placeTaken, restoreConsequences } from '../lib/offices/texts.ts';
import { officeHours, timeOfDay } from '../lib/offices/working-hours.ts';
import { importApp } from './app-modules.mjs';

const { changeOfficeForm, newOfficeForm, photoProblem } = await importApp('lib/offices/form.ts');
const { formProblem, parseForm } = await importApp('lib/organizations/form.ts');

const usage = (active, limit) => ({ active, limit, unlimited: limit === null, available: limit === null ? null : limit - active });
const OFFICE = {
  id: 7, name: 'БЦ «Самал»', city: 'Алматы', address: 'ул. Садовая, 7', block: 'А', floor: 3, lat: '43.214868', lon: '76.872067',
  photo: null, working_hours_start: '09:00:00', working_hours_end: '18:00:00', auto_track_enabled: false, archived_at: null,
};
const NEW = { name: ' БЦ «Орбита» ', city: 'Алматы', address: 'ул. Весенняя, 12', working_hours_start: '9', working_hours_end: '1800' };

test('reads the time the way people type it, and nothing that is not a time', () => {
  for (const text of ['9', '09', '900', '0900', '9:00', '09.00', ' 09:00 ', '09:00:00']) assert.equal(timeOfDay(text), '09:00', text);
  assert.equal(timeOfDay('2359'), '23:59');
  for (const text of ['', '24', '9:5', '09:60', '12345', 'утром', '9 утра']) assert.equal(timeOfDay(text), null, text);
  assert.deepEqual(officeHours(OFFICE), { start: '09:00', end: '18:00' });
  assert.deepEqual(officeHours({ working_hours_start: null, working_hours_end: null }), { start: '08:00', end: '18:00' });
});

test('a new office starts with the usual hours and asks for the rest', () => {
  assert.deepEqual(parseForm(newOfficeForm, newOfficeForm.initial), {
    errors: { name: 'Укажите название офиса', city: 'Укажите город', address: 'Укажите адрес' },
  });
  assert.deepEqual(parseForm(newOfficeForm, NEW), {
    value: { name: 'БЦ «Орбита»', city: 'Алматы', address: 'ул. Весенняя, 12', working_hours_start: '09:00', working_hours_end: '18:00' },
  });
});

test('checks the hours one by one and then together', () => {
  const errors = (fields) => parseForm(newOfficeForm, { ...NEW, ...fields }).errors;
  assert.deepEqual(errors({ working_hours_start: '', working_hours_end: '25' }), {
    working_hours_start: 'Укажите начало работы', working_hours_end: 'Укажите время, например 09:00',
  });
  // Пока начало не время, сравнивать его с концом рано.
  assert.deepEqual(errors({ working_hours_start: 'утром' }), { working_hours_start: 'Укажите время, например 09:00' });
  for (const end of ['8', '9:00']) assert.deepEqual(errors({ working_hours_end: end }), { working_hours_end: 'Конец работы должен быть позже начала' });
});

test('sends only what was changed in the office', () => {
  const form = changeOfficeForm(OFFICE);
  const sent = (fields) => parseForm(form, { ...form.initial, ...fields });
  assert.deepEqual(sent({}), { value: {} });
  assert.deepEqual(sent({ name: ' БЦ «Самал» ', working_hours_start: '9', lat: '43,214868' }), { value: {} }, 'The same values written differently');
  assert.deepEqual(sent({ address: 'ул. Садовая, 9', working_hours_end: '19:30' }), { value: { address: 'ул. Садовая, 9', working_hours_end: '19:30' } });
  assert.deepEqual(sent({ block: '', floor: '', lat: '', lon: '', auto_track_enabled: 'true' }), {
    value: { block: null, floor: null, lat: null, lon: null, auto_track_enabled: true },
  });
});

test('an office without a point, a block and a floor keeps them empty', () => {
  const form = changeOfficeForm({ ...OFFICE, block: null, floor: null, lat: null, lon: null, working_hours_start: null, working_hours_end: null });
  assert.deepEqual([form.initial.block, form.initial.floor, form.initial.lat, form.initial.working_hours_start], ['', '', '', '08:00']);
  assert.deepEqual(parseForm(form, form.initial), { value: {} });
});

test('keeps the rules of the fields that were on the previous screen', () => {
  const form = changeOfficeForm(OFFICE);
  const errors = (fields) => parseForm(form, { ...form.initial, ...fields }).errors;
  for (const floor of ['-1', '1.5', 'первый']) assert.deepEqual(errors({ floor }), { floor: 'Укажите целое число от 0' }, floor);
  assert.deepEqual(errors({ lat: '143.2' }), { lat: 'Широта — число от −90 до 90' });
  assert.deepEqual(errors({ lon: 'Алматы' }), { lon: 'Долгота — число от −180 до 180' });
  assert.deepEqual(errors({ lon: '' }), { lat: 'Укажите широту и долготу вместе или очистите обе' });
});

test('a point copied from Google Maps or 2GIS fills both fields at once', () => {
  assert.deepEqual(splitCoordinatesPair('43.214868, 76.872067'), { lat: '43.214868', lon: '76.872067' });
  assert.deepEqual(splitCoordinatesPair(' 43.2149 76.8721 '), { lat: '43.2149', lon: '76.8721' });
  // Десятичная запятая в одном поле — не пара.
  for (const text of ['43,2', '43.2149']) assert.equal(splitCoordinatesPair(text), null);
  assert.match(pointOnMap({ lat: '43,2', lon: '76.9' }), /query=43\.2,76\.9$/);
  for (const point of [{ lat: '', lon: '' }, { lat: '43.2', lon: '' }, { lat: '143', lon: '76.9' }]) assert.equal(pointOnMap(point), null);
});

test('puts the refusals of the service next to the fields they are about', () => {
  const refused = (code, error, status = 409) => formProblem(newOfficeForm, { ok: false, status, code, error });
  assert.deepEqual(refused('OFFICE_NAME_TAKEN', 'Офис с таким названием уже есть в архиве').errors, { name: 'Офис с таким названием уже есть в архиве' });
  assert.deepEqual(refused('OFFICE_ADDRESS_TAKEN', 'Офис с таким адресом уже есть').errors, { address: 'Офис с таким адресом уже есть' });
  assert.deepEqual(refused('OFFICE_LIMIT_REACHED', 'Достигнут лимит БЦ'), { errors: {}, message: 'Достигнут лимит БЦ' });
  assert.match(refused(undefined, 'Internal Server Error', 500).message, /Не удалось добавить офис/);
  assert.match(formProblem(newOfficeForm, { ok: false, error: 'Нет соединения с сервером' }).message, /второй не появится/);
});

test('names the business centre once, whatever its name is', () => {
  for (const name of ['БЦ «Самал»', 'бц Самал', 'Бизнес-центр «Самал»']) assert.equal(officeTitle(` ${name} `), name);
  assert.equal(officeTitle('Venus'), 'БЦ «Venus»');
  assert.equal(officeTitle('БЦентр'), 'БЦ «БЦентр»');
  assert.equal(officeAddress({ city: 'Алматы', address: null }), 'Алматы');
});

test('tells what the archive and the restoration will change', () => {
  assert.match(archiveConsequences(usage(3, 3)), /История сохранится\. Освободится одно место\.$/);
  for (const places of [usage(5, null), undefined]) assert.match(archiveConsequences(places), /История сохранится\.$/);
  const next = (active, limit) => restoreConsequences(usage(active, limit)).split('настройками.')[1].trim();
  assert.deepEqual(
    [next(2, 3), next(0, 3), next(4, 8), next(10, 30), next(20, 30), next(5, null)],
    ['Будут подключены 3 из 3 БЦ.', 'Будет подключён 1 из 3 БЦ.', 'Будут подключены 5 из 8 БЦ.', 'Будут подключены 11 из 30 БЦ.', 'Будет подключён 21 из 30 БЦ.', ''],
  );
  assert.equal(
    placeTaken('БЦ «Самал»', 'Достигнут лимит БЦ. Обратитесь к представителю Workflow'),
    'Свободное место уже занято. БЦ «Самал» остался в архиве. Достигнут лимит БЦ. Обратитесь к представителю Workflow.',
  );
  assert.equal(asSentence('Готово.'), 'Готово.');
});

test('accepts pictures the service can store', () => {
  const MB = 1024 * 1024;
  assert.equal(photoProblem({ type: 'image/jpeg', size: 10 * MB }), '');
  assert.equal(photoProblem({ type: 'image/png', size: 10 * MB + 1 }), 'Выберите фото до 10 МБ');
  assert.equal(photoProblem({ type: 'application/pdf', size: 1 }), 'Выберите изображение');
});

/** Транспорт, который отвечает по адресу и помнит, что отправили. */
function transportWith(answers = {}) {
  const calls = [];
  const transport = async (path, { signal, ...init } = {}) => {
    calls.push([path, init]);
    return answers[`${path}${init.params ? `?${new URLSearchParams(init.params)}` : ''}`] ?? { ok: true, data: { id: 7 } };
  };
  return { calls, api: createOfficesApi(transport) };
}

test('loads both lists and the places together, and one failure is a failure', async () => {
  const refusal = { code: 'OFFICE_LIMIT_REACHED', message: 'Достигнут лимит БЦ' };
  const answers = {
    '/offices': { ok: true, data: [OFFICE] },
    '/offices?status=archived': { ok: true, data: [{ ...OFFICE, id: 8, archived_at: '2026-12-23T10:00:00Z' }] },
    '/organizations/current': { ok: true, data: { id: 2, name: 'Астана Парк', status: 'active', usage: usage(1, 1), office_refusal: refusal } },
  };
  const { data } = await transportWith(answers).api.board();
  assert.deepEqual([data.active.map(({ id }) => id), data.archived.map(({ id }) => id), data.usage, data.refusal], [[7], [8], usage(1, 1), refusal]);
  for (const path of Object.keys(answers)) {
    const failure = { ok: false, status: 500, error: 'Сбой' };
    assert.deepEqual(await transportWith({ ...answers, [path]: failure }).api.board(), failure, path);
  }
});

test('sends a form with a photo as multipart and without one as JSON', async () => {
  const { api, calls } = transportWith();
  const photo = new File(['picture'], 'office.jpg', { type: 'image/jpeg' });
  await api.create({ name: 'Орбита' });
  await api.change(7, { floor: null }, undefined);
  await api.change(7, {}, null);
  await api.change(7, { floor: null, city: 'Астана', auto_track_enabled: false }, photo);
  await api.archive(7);
  await api.restore(7);
  assert.deepEqual(calls.slice(0, 3), [
    ['/offices', { method: 'POST', body: { name: 'Орбита' } }],
    ['/offices/7', { method: 'PUT', body: { floor: null } }],
    ['/offices/7', { method: 'PUT', body: { photo: null } }],
  ]);
  const [, { body, headers }] = calls[3];
  assert.equal(headers['Content-Type'], 'multipart/form-data');
  assert.deepEqual([...body.entries()].map(([field, value]) => [field, value instanceof File ? value.name : value]), [
    ['floor', ''], ['city', 'Астана'], ['auto_track_enabled', 'false'], ['photo', 'office.jpg'],
  ]);
  assert.deepEqual(calls.slice(4), [['/offices/7/archive', { method: 'POST' }], ['/offices/7/restore', { method: 'POST' }]]);
});
