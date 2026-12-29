import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyAuthIdentifier } from './universalAuth';
import { resolveAuthRedirect, safePostAuthPath } from './authSession';

test('classifyAuthIdentifier distinguishes email, username, @username, and invalid inputs', () => {
  assert.deepEqual(classifyAuthIdentifier(''), { kind: 'empty', value: '' });
  assert.deepEqual(classifyAuthIdentifier('   '), { kind: 'empty', value: '' });

  assert.deepEqual(classifyAuthIdentifier('  Alice@Example.COM '), {
    kind: 'email',
    value: 'alice@example.com',
  });

  assert.deepEqual(classifyAuthIdentifier('urbanbrew'), {
    kind: 'username',
    value: 'urbanbrew',
  });
  assert.deepEqual(classifyAuthIdentifier('  @UrbanBrew '), {
    kind: 'username',
    value: 'urbanbrew',
  });

  const invalidEmail = classifyAuthIdentifier('alice@gmail');
  assert.equal(invalidEmail.kind, 'invalid_email');

  const bareAt = classifyAuthIdentifier('@');
  assert.equal(bareAt.kind, 'invalid_username');
});

test('safePostAuthPath and resolveAuthRedirect block /auth loops', () => {
  assert.equal(safePostAuthPath('/auth', '/dashboard'), '/dashboard');
  assert.equal(safePostAuthPath('/auth?redirect=/admin', '/dashboard'), '/dashboard');
  assert.equal(resolveAuthRedirect('/auth', false), '/dashboard');
  assert.equal(resolveAuthRedirect('/auth', true), '/admin');
});
