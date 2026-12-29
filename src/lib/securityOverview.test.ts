import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAccountExportData,
  computeSecurityStatus,
  getPasswordStrength,
  parseDeviceSessionLabel,
  validatePasswordChange,
} from './securityOverview';
import { DEFAULT_APP_PREFERENCES } from './appPreferences';

test('computeSecurityStatus rewards verified email and 2FA protection', () => {
  const withoutMfa = computeSecurityStatus({
    emailVerified: true,
    mfaEnabled: false,
    hasPasswordProvider: true,
    deletionPending: false,
  });
  assert.equal(withoutMfa.score, 65);
  assert.equal(withoutMfa.tier, 'good');

  const withMfa = computeSecurityStatus({
    emailVerified: true,
    mfaEnabled: true,
    hasPasswordProvider: true,
    deletionPending: false,
  });
  assert.equal(withMfa.score, 100);
  assert.equal(withMfa.tier, 'strong');

  const deleting = computeSecurityStatus({
    emailVerified: true,
    mfaEnabled: true,
    hasPasswordProvider: true,
    deletionPending: true,
  });
  assert.equal(deleting.tier, 'attention');
});

test('validatePasswordChange and getPasswordStrength enforce password hygiene', () => {
  assert.equal(getPasswordStrength('abc').score, 1);
  assert.equal(getPasswordStrength('SecurePass1!').score, 4);

  assert.deepEqual(validatePasswordChange('short', 'short'), {
    ok: false,
    error: 'New password must be at least 8 characters.',
  });
  assert.deepEqual(validatePasswordChange('onlyletters', 'onlyletters'), {
    ok: false,
    error: 'Include at least one letter and one number.',
  });
  assert.deepEqual(validatePasswordChange('ValidPass1', 'Mismatch1'), {
    ok: false,
    error: 'Passwords do not match.',
  });
  assert.deepEqual(validatePasswordChange('ValidPass1', 'ValidPass1'), {
    ok: true,
  });
});

test('parseDeviceSessionLabel identifies common browsers and operating systems', () => {
  assert.equal(
    parseDeviceSessionLabel(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    ),
    'Safari on iOS',
  );
  assert.equal(
    parseDeviceSessionLabel(
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    ),
    'Chrome on Linux',
  );
  assert.equal(parseDeviceSessionLabel(''), 'Current Browser');
});

test('buildAccountExportData omits secrets and includes clean account summary', () => {
  const payload = buildAccountExportData({
    email: 'owner@example.com',
    profile: null,
    websites: [],
    preferences: DEFAULT_APP_PREFERENCES,
    exportedAt: '2026-12-28T00:00:00.000Z',
  });
  assert.equal(payload.account.email, 'owner@example.com');
  assert.equal(payload.websites.length, 0);
  assert.equal(payload.exported_at, '2026-12-28T00:00:00.000Z');
});
