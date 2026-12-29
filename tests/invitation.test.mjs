import assert from 'node:assert/strict';
import test from 'node:test';
import { APP_STORE_URL, GOOGLE_PLAY_URL, storeUrl } from '../lib/app-download.ts';
import { mobileAppInvitationUrl } from '../lib/invitation.ts';

test('the page opens the same invitation in the installed app', () => {
  assert.equal(mobileAppInvitationUrl('7'), 'workflowmobile://i/7');
  assert.equal(mobileAppInvitationUrl('a/b?c'), 'workflowmobile://i/a%2Fb%3Fc');
});

test('each phone gets its own store, a computer gets none', () => {
  assert.equal(storeUrl('ios'), APP_STORE_URL);
  assert.equal(storeUrl('android'), GOOGLE_PLAY_URL);
  assert.equal(storeUrl('other'), '');
});
