// Momma Mindframe calling server for Cloudflare Workers.
// Gives the app a short-lived Twilio Voice token and tells Twilio which number to dial.
// It never records calls. All keys live in Worker secrets, never in the web page.
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));

async function hmac(hash, key, data) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, enc.encode(data));
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function corsHeaders(env, req) {
  const o = req.headers.get('Origin') || '';
  const ok = env.ALLOWED_ORIGIN && o === env.ALLOWED_ORIGIN;
  return {
    'Access-Control-Allow-Origin': ok ? o : 'null',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}
async function makeToken(env) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'HS256', cty: 'twilio-fpa;v=1' })));
  const body = b64u(enc.encode(JSON.stringify({
    jti: env.TWILIO_API_KEY + '-' + now,
    iss: env.TWILIO_API_KEY,
    sub: env.TWILIO_ACCOUNT_SID,
    iat: now,
    exp: now + 600,
    grants: { identity: 'momma-owner', voice: { outgoing: { application_sid: env.TWILIO_TWIML_APP_SID } } },
  })));
  const sig = b64u(await hmac('SHA-256', env.TWILIO_API_SECRET, head + '.' + body));
  return head + '.' + body + '.' + sig;
}
async function twilioSignatureOk(env, req, params) {
  const sent = req.headers.get('X-Twilio-Signature') || '';
  const url = env.PUBLIC_URL.replace(/\/$/, '') + '/voice';
  const data = url + Object.keys(params).sort().map((k) => k + params[k]).join('');
  const expect = b64(await hmac('SHA-1', env.TWILIO_AUTH_TOKEN, data));
  return same(sent, expect);
}
const xml = (s) => String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const cors = corsHeaders(env, req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (url.pathname === '/token' && req.method === 'POST') {
      const auth = req.headers.get('Authorization') || '';
      if (!env.OWNER_KEY || !same(auth, 'Bearer ' + env.OWNER_KEY)) return new Response('Not allowed', { status: 401, headers: cors });
      return new Response(JSON.stringify({ token: await makeToken(env) }), { headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    if (url.pathname === '/voice' && req.method === 'POST') {
      const form = await req.formData();
      const params = {};
      for (const [k, v] of form.entries()) params[k] = String(v);
      if (!(await twilioSignatureOk(env, req, params))) return new Response('Bad signature', { status: 403 });
      const to = params.To || '';
      const say = (t) => '<?xml version="1.0" encoding="UTF-8"?><Response><Say>' + xml(t) + '</Say></Response>';
      if (!/^\+[1-9]\d{7,14}$/.test(to)) return new Response(say('That number is not valid.'), { headers: { 'Content-Type': 'text/xml' } });
      const twiml = '<?xml version="1.0" encoding="UTF-8"?><Response><Dial callerId="' + xml(env.CALLER_ID) + '"><Number>' + xml(to) + '</Number></Dial></Response>';
      return new Response(twiml, { headers: { 'Content-Type': 'text/xml' } });
    }
    return new Response('Not found', { status: 404 });
  },
};
