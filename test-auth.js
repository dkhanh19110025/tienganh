// Chạy: node test-auth.js — kiểm tra cổng đăng nhập bằng KV và Resend giả.
import assert from 'node:assert';
import { onRequest } from './functions/_middleware.js';

const kv = new Map();
const AUTH_KV = { get: async (k) => kv.get(k) ?? null, put: async (k, v) => void kv.set(k, v), delete: async (k) => void kv.delete(k) };
const env = { AUTH_KV, SESSION_SECRET: 's3cret', RESEND_API_KEY: 'k', OWNER_EMAIL: 'a@b.c' };
let sent;
globalThis.fetch = async (url, o) => ((sent = JSON.parse(o.body)), new Response('{}'));
const call = (path, { method = 'GET', body, cookie, accept = 'text/html' } = {}) =>
  onRequest({ request: new Request('https://x.dev' + path, { method, body: body && JSON.stringify(body), headers: { accept, ...(cookie && { cookie }) } }), env, next: async () => new Response('APP') });

assert.equal((await call('/')).status, 401, 'chưa đăng nhập bị chặn');
assert.equal((await call('/data/lessons.json', { accept: '*/*' })).status, 401);
assert.equal(await (await call('/manifest.json')).text(), 'APP', 'manifest để mở');
assert.equal((await call('/_auth/send', { method: 'POST' })).status, 200);
assert.equal((await call('/_auth/send', { method: 'POST' })).status, 429, 'gửi liên tục bị chặn');
const code = sent.text.match(/\d{8}/)[0];
assert.equal((await call('/_auth/verify', { method: 'POST', body: { code: '00000000' } })).status, 401);
const ok = await call('/_auth/verify', { method: 'POST', body: { code } });
assert.equal(ok.status, 200);
const cookie = ok.headers.get('set-cookie').split(';')[0];
assert.equal(await (await call('/', { cookie })).text(), 'APP', 'có cookie thì vào được');
assert.equal((await call('/', { cookie: cookie.slice(0, -1) + '0' })).status, 401, 'cookie giả bị chặn');
assert.equal((await call('/_auth/verify', { method: 'POST', body: { code } })).status, 400, 'mã dùng một lần');
await call('/_auth/send', { method: 'POST' }); kv.delete('cool');
await call('/_auth/send', { method: 'POST' });
for (let i = 0; i < 5; i++) await call('/_auth/verify', { method: 'POST', body: { code: 'x' } });
assert.equal((await call('/_auth/verify', { method: 'POST', body: { code: sent.text.match(/\d{8}/)[0] } })).status, 400, 'sai 5 lần thì hủy mã');
console.log('OK');
