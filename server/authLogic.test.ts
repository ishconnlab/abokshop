import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractBearerToken,
  hashPassword,
  SessionStore,
  validateEmailAddress,
  validatePasswordStrength,
  verifyPassword,
} from './authLogic';

test('scrypt password hashing verifies matching password and rejects wrong password', () => {
  const hash = hashPassword('AbokiLuxury2026!');
  assert.ok(hash.includes(':'));
  assert.equal(verifyPassword('AbokiLuxury2026!', hash), true);
  assert.equal(verifyPassword('WrongPass2026!', hash), false);
  assert.equal(verifyPassword('AbokiLuxury2026!', 'invalid-hash'), false);
});

test('two hashes of the same password use distinct random salts', () => {
  const h1 = hashPassword('SamePass123');
  const h2 = hashPassword('SamePass123');
  assert.notEqual(h1, h2);
  assert.equal(verifyPassword('SamePass123', h1), true);
  assert.equal(verifyPassword('SamePass123', h2), true);
});

test('password strength and email validation enforce bounds', () => {
  assert.equal(validateEmailAddress('director@abokishop.com'), true);
  assert.equal(validateEmailAddress('not-an-email'), false);
  assert.ok(validatePasswordStrength('12345') !== null);
  assert.equal(validatePasswordStrength('123456'), null);
});

test('SessionStore issues, verifies, and revokes bearer tokens by role', () => {
  const store = new SessionStore();
  const issued = store.issue({
    role: 'admin',
    userId: 'adm-1',
    email: 'admin@abokishop.com',
  });
  const verified = store.verify(issued.token);
  assert.ok(verified);
  assert.equal(verified?.role, 'admin');
  assert.equal(verified?.userId, 'adm-1');

  assert.equal(store.revoke(issued.token), true);
  assert.equal(store.verify(issued.token), null);
});

test('extractBearerToken extracts bearer string cleanly', () => {
  assert.equal(extractBearerToken('Bearer abc123token'), 'abc123token');
  assert.equal(extractBearerToken('Basic abc'), null);
  assert.equal(extractBearerToken(undefined), null);
});
