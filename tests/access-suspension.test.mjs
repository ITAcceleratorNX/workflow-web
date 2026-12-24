import assert from 'node:assert/strict';
import test from 'node:test';
import { suspensionOf } from '../lib/access-suspension.ts';

const answer = {
  code: 'ORGANIZATION_BLOCKED',
  message: 'Организация заблокирована. Обратитесь к представителю Workflow.',
  details: { organization_name: 'Астана Парк', role: 'admin-worker' },
};

test('reads whose access is suspended from the refusal', () => {
  assert.deepEqual(suspensionOf(answer), { organizationName: 'Астана Парк', role: 'admin-worker', message: answer.message });
});

test('still explains the refusal when the answer has no details', () => {
  assert.deepEqual(suspensionOf({ code: 'ORGANIZATION_BLOCKED' }), { organizationName: '', role: '', message: answer.message });
});

test('any other refusal is not a suspension', () => {
  for (const other of [null, undefined, '', 'ORGANIZATION_BLOCKED', { code: 'SESSION_INVALID' }, { ...answer, code: 'ACCESS_CLOSED' }]) {
    assert.equal(suspensionOf(other), null);
  }
});
