// Cổng đăng nhập: mã 8 số gửi về email chủ qua Resend, nhớ máy bằng cookie 30 ngày.
// Cần: KV binding AUTH_KV, secret SESSION_SECRET, RESEND_API_KEY, OWNER_EMAIL.
// Các file này trình duyệt tải không kèm cookie hoặc không có nội dung riêng nên để mở.
const OPEN = ['/manifest.json', '/sw.js', '/icons/', '/push/onesignal/'];
const MONTH = 30 * 86400;

const reply = (status, body, headers) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

async function sign(secret, msg) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(msg)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function validSession(request, secret) {
  const m = /(?:^|;\s*)sid=(\d+)\.([0-9a-f]+)/.exec(request.headers.get('cookie') || '');
  return !!m && +m[1] > Date.now() && m[2] === (await sign(secret, m[1]));
}

async function send(env) {
  // shortcut: chống spam chỉ bằng 1 lần gửi/phút cho cả site; bị phá thì thêm giới hạn theo ngày.
  if (await env.AUTH_KV.get('cool')) return reply(429, { error: 'Đợi 1 phút rồi gửi lại.' });
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e8).padStart(8, '0');
  await env.AUTH_KV.put('cool', '1', { expirationTtl: 60 });
  await env.AUTH_KV.put('code', JSON.stringify({ code, tries: 0 }), { expirationTtl: 600 });
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: 'Tiếng Anh <onboarding@resend.dev>',
      to: [env.OWNER_EMAIL],
      subject: 'Mã đăng nhập app Tiếng Anh',
      text: `Mã đăng nhập: ${code}\nHết hạn sau 10 phút. Chỉ đưa mã cho người bạn muốn cho vào.`,
    }),
  });
  if (!r.ok) {
    await env.AUTH_KV.delete('code');
    return reply(502, { error: 'Không gửi được email, thử lại sau.' });
  }
  return reply(200, { ok: true });
}

async function verify(request, env) {
  const { code } = await request.json().catch(() => ({}));
  const raw = await env.AUTH_KV.get('code');
  if (!raw) return reply(400, { error: 'Mã đã hết hạn, hãy gửi mã mới.' });
  const s = JSON.parse(raw);
  if (typeof code === 'string' && code.trim() === s.code) {
    await env.AUTH_KV.delete('code');
    const exp = Date.now() + MONTH * 1000;
    const sid = `${exp}.${await sign(env.SESSION_SECRET, String(exp))}`;
    return reply(200, { ok: true }, { 'set-cookie': `sid=${sid}; Max-Age=${MONTH}; Path=/; HttpOnly; Secure; SameSite=Lax` });
  }
  if (++s.tries >= 5) {
    await env.AUTH_KV.delete('code');
    return reply(401, { error: 'Sai quá 5 lần, hãy gửi mã mới.' });
  }
  await env.AUTH_KV.put('code', JSON.stringify(s), { expirationTtl: 600 });
  return reply(401, { error: 'Sai mã.' });
}

const PAGE = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#f5faf9"><title>Đăng nhập</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5faf9;color:#233b3e;font:18px/1.6 ui-rounded,-apple-system,system-ui,sans-serif;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
main{width:100%;max-width:420px;padding:24px}h1{font-size:26px;margin:0 0 6px}p{margin:0 0 18px;color:#4d6366}
input,button{display:block;width:100%;min-height:56px;margin:12px 0;border-radius:18px;font:inherit;font-weight:700;text-align:center}
input{border:1.5px solid #d5e8e5;background:#fff;color:inherit;letter-spacing:4px}
button{border:0;background:#0f766e;color:#fff;cursor:pointer}button:disabled{opacity:.6}
#v{background:#fff;color:#233b3e;border:1.5px solid #d5e8e5}#m{min-height:28px;color:#a83232;font-size:16px}
</style></head><body><main>
<h1>Học tiếng Anh</h1><p>Bấm gửi mã, hỏi chủ app để lấy mã rồi nhập vào.</p>
<button id="s">Gửi mã về email chủ app</button>
<form id="f" hidden><input id="c" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="Nhập mã 8 số" required>
<button id="v">Vào</button></form><div id="m" role="alert"></div>
<script>
const $=(i)=>document.getElementById(i);
async function post(p,b){const r=await fetch(p,{method:'POST',body:JSON.stringify(b||{})});return[r.ok,(await r.json().catch(()=>({}))).error]}
$('s').onclick=async()=>{$('s').disabled=true;$('m').textContent='';const[ok,e]=await post('/_auth/send');
$('s').disabled=false;if(ok){$('f').hidden=false;$('c').focus();$('s').textContent='Gửi lại mã'}else $('m').textContent=e||'Có lỗi, thử lại.'};
$('f').onsubmit=async(ev)=>{ev.preventDefault();$('v').disabled=true;const[ok,e]=await post('/_auth/verify',{code:$('c').value});
if(ok)location.reload();else{$('v').disabled=false;$('m').textContent=e||'Có lỗi, thử lại.'}};
</script></main></body></html>`;

export async function onRequest({ request, env, next }) {
  if (!env.AUTH_KV || !env.SESSION_SECRET || !env.RESEND_API_KEY || !env.OWNER_EMAIL) {
    return new Response('Chưa cấu hình đăng nhập.', { status: 500 }); // đóng cổng thay vì để lộ
  }
  const { pathname } = new URL(request.url);
  if (request.method === 'POST' && pathname === '/_auth/send') return send(env);
  if (request.method === 'POST' && pathname === '/_auth/verify') return verify(request, env);
  if (OPEN.some((p) => pathname.startsWith(p)) || (await validSession(request, env.SESSION_SECRET))) return next();
  // Trả 401 để service worker không lưu trang đăng nhập thay cho trang app.
  const html = (request.headers.get('accept') || '').includes('text/html');
  return new Response(html ? PAGE : 'Cần đăng nhập', { status: 401, headers: { 'content-type': html ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
}
