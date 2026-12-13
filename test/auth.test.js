import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const origin = 'https://sqlraja.com';
const request = (path, options) => new Request(origin + path, options);
const env = { APP_URL: origin, GOOGLE_CLIENT_ID: 'test-client', GOOGLE_CLIENT_SECRET: 'test-secret' };

test('Google login uses state, nonce, PKCE and secure temporary cookies', async () => {
  const response = await worker.fetch(request('/api/auth/google'), env);
  assert.equal(response.status, 302);
  const target = new URL(response.headers.get('location'));
  assert.equal(target.origin, 'https://accounts.google.com');
  assert.equal(target.searchParams.get('redirect_uri'), origin + '/api/auth/callback/google');
  assert.equal(target.searchParams.get('scope'), 'openid email profile');
  assert.equal(target.searchParams.get('code_challenge_method'), 'S256');
  for (const name of ['state', 'nonce', 'code_challenge']) assert.ok(target.searchParams.get(name));
  const cookies = response.headers.getSetCookie();
  assert.equal(cookies.length, 4);
  for (const value of cookies) assert.match(value, /HttpOnly; SameSite=Lax; Max-Age=600; Secure/);
});

test('login is unavailable without credentials and rejects invalid callback state', async () => {
  assert.equal((await worker.fetch(request('/api/auth/google'), { APP_URL: origin })).status, 503);
  const response = await worker.fetch(request('/api/auth/callback/google?state=wrong&code=abc', { headers: { Cookie: 'oauth_state=valid; oauth_verifier=v; oauth_nonce=n' } }), env);
  assert.equal(response.status, 400);
});

test('anonymous progress requires sign-in and cross-origin writes are rejected', async () => {
  const options = { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ lessonId: 'select' }) };
  assert.equal((await worker.fetch(request('/api/progress', options), env)).status, 401);
  options.headers.Origin = 'https://other.example';
  assert.equal((await worker.fetch(request('/api/progress', options), env)).status, 403);
  assert.equal((await worker.fetch(request('/api/premium/sql-pro'), env)).status, 401);
});

test('authenticated progress is saved for the session user and unknown lessons are rejected', async () => {
  const calls = [];
  const db = { prepare(sql) { return { bind(...args) { calls.push({ sql, args }); return this; }, async first() { return { id: 'user-1', name: 'Learner' }; }, async run() { return { success: true }; } }; } };
  const send = lessonId => worker.fetch(request('/api/progress', { method: 'POST', headers: { Origin: origin, Cookie: 'session=opaque', 'Content-Type': 'application/json' }, body: JSON.stringify({ lessonId }) }), { ...env, DB: db });
  assert.equal((await send('where')).status, 200);
  assert.deepEqual(calls.at(-1).args, ['user-1', 'where']);
  assert.equal((await send('unknown')).status, 400);
});


test('dashboard sign-in destination is allowlisted', async () => {
  const dashboard = await worker.fetch(request('/api/auth/google?return=dashboard'), env);
  assert.ok(dashboard.headers.getSetCookie().some(c=>c.startsWith('oauth_destination=dashboard;')));
  const other = await worker.fetch(request('/api/auth/google?return=https%3A%2F%2Fevil.example'), env);
  assert.ok(other.headers.getSetCookie().some(c=>c.startsWith('oauth_destination=lesson;')));
});
