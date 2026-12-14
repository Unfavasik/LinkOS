import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  extractMetadataDisplayName,
  extractMetadataUsername,
  formatAccountHandle,
  normalizeAccountUsername,
  sanitizeAccountUsernameInput,
  validateAccountUsername,
} from './accountUsername';

describe('accountUsername helpers', () => {
  it('sanitizes live username input without fighting trailing hyphens', () => {
    assert.equal(sanitizeAccountUsernameInput('  My_Shop  Name! '), 'my-shop-name-');
    assert.equal(sanitizeAccountUsernameInput('---abc--123'), 'abc-123');
    assert.equal(sanitizeAccountUsernameInput('User@Name#2026'), 'username2026');
  });

  it('normalizes final username by stripping trailing hyphens', () => {
    assert.equal(normalizeAccountUsername('My_Shop-'), 'my-shop');
    assert.equal(normalizeAccountUsername('  TEST-USER--- '), 'test-user');
  });

  it('validates format, length, and reserved handles', () => {
    assert.deepEqual(validateAccountUsername('rahul-studio'), { ok: true, clean: 'rahul-studio' });
    assert.deepEqual(validateAccountUsername('user1234'), { ok: true, clean: 'user1234' });

    const tooShort = validateAccountUsername('abc');
    assert.equal(tooShort.ok, false);

    const reserved = validateAccountUsername('admin');
    assert.equal(reserved.ok, false);
    if (!reserved.ok) assert.match(reserved.error, /reserved/i);

    const empty = validateAccountUsername('   ');
    assert.equal(empty.ok, false);
  });

  it('formats user handles preferring @username and never exposing raw Gmail', () => {
    assert.equal(
      formatAccountHandle({
        accountUsername: 'test1-user',
        pageUsername: 'my-shop',
        displayName: 'Test User',
      }),
      '@test1-user',
    );
    assert.equal(
      formatAccountHandle({
        accountUsername: '',
        pageUsername: 'my-shop',
        displayName: 'test1@gmail.com',
      }),
      '@my-shop',
    );
    assert.equal(
      formatAccountHandle({
        accountUsername: '',
        pageUsername: '',
        displayName: 'test1@gmail.com',
      }),
      'Linkos Member',
    );
    assert.equal(
      formatAccountHandle({
        accountUsername: 'test1@gmail.com',
        pageUsername: '',
        displayName: 'Anant Studio',
      }),
      'Anant Studio',
    );
  });

  it('extracts username and safe display name from auth metadata', () => {
    assert.equal(extractMetadataUsername({ username: '  Anant_Dev ' }), 'anant-dev');
    assert.equal(extractMetadataUsername({ username: 'ab' }), '');
    assert.equal(extractMetadataDisplayName({ full_name: 'Anant Kumar' }), 'Anant Kumar');
    assert.equal(extractMetadataDisplayName({ full_name: 'test1@gmail.com', name: 'Test One' }), 'Test One');
    assert.equal(extractMetadataDisplayName({ full_name: 'test1@gmail.com' }), '');
  });
});
