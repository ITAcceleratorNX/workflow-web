import assert from 'node:assert/strict';
import test from 'node:test';
import { APP_STORE_URL, GOOGLE_PLAY_URL, storeUrl } from '../lib/app-download.ts';
import { createInvitationApi, mobileAppInvitationUrl } from '../lib/invitation.ts';

test('the page opens the same invitation in the installed app', () => {
  assert.equal(mobileAppInvitationUrl('7'), 'workflowmobile://i/7');
  assert.equal(mobileAppInvitationUrl('a/b?c'), 'workflowmobile://i/a%2Fb%3Fc');
});

test('the office is asked by the code of the invitation, which stays one part of the path', async () => {
  const calls = [];
  const signal = new AbortController().signal;
  const api = createInvitationApi(async (path, init) => {
    calls.push([path, init]);
    return { ok: true, data: { office: { id: 7 } } };
  });
  assert.deepEqual(await api.office('7', signal), { ok: true, data: { office: { id: 7 } } });
  await api.office('../offices');
  assert.deepEqual(calls, [
    ['/v2/registration/invitations/7', { signal }],
    ['/v2/registration/invitations/..%2Foffices', { signal: undefined }],
  ]);
});

test('each phone gets its own store, a computer gets none', () => {
  assert.equal(storeUrl('ios'), APP_STORE_URL);
  assert.equal(storeUrl('android'), GOOGLE_PLAY_URL);
  assert.equal(storeUrl('other'), '');
});
