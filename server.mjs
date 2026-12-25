// Daily Study Planner — website server (zero dependencies, Node >= 18)
// Serves the planner UI and provides:
//   • Google Sign-In (Google Identity Services ID-token verification)
//   • Preview demo sign-in (only when no Google Client ID is configured)
//   • Per-account cloud storage of the planner state (GET/PUT /api/state)
// Run:  node server.mjs        (PORT env var, default 8003)
// Google: create a Web OAuth client (see README), put its Client ID in
// a .env file next to this server:  GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));

// ---- tiny .env loader (does not override real environment variables) ----
function loadDotEnv() {
  try {
    const txt = fs.readFileSync(path.join(DIR, '.env'), 'utf8');
    for (const line of txt.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  } catch {}
}
loadDotEnv();

const PORT = parseInt(process.env.PORT || '8003', 10);
const HOST = process.env.HOST || '0.0.0.0';
const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || '').trim();
const DATA_DIR = process.env.DATA_DIR || path.join(DIR, 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');
const SESSION_DAYS = 30;
const SESSION_SECRET = (process.env.SESSION_SECRET || process.env.GOOGLE_CLIENT_ID || 'bseb-study-planner-session-key-v1').trim();

function signSessionPayload(payloadObj) {
  const data = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifySessionPayload(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed || !parsed.id || !parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

// ---- persistent store: users + sessions + per-user planner state ----
let store = { users: {}, sessions: {} };
function loadStore() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      store.users = parsed.users && typeof parsed.users === 'object' ? parsed.users : {};
      store.sessions = parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {};
    }
  } catch {}
}
function saveStore() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(store));
    fs.renameSync(tmp, DATA_FILE);
  } catch (e) { console.error('store save failed', e); }
}
loadStore();

function pruneSessions() {
  const now = Date.now(); let changed = false;
  for (const k of Object.keys(store.sessions)) {
    if (!store.sessions[k] || store.sessions[k].expiresAt < now) { delete store.sessions[k]; changed = true; }
  }
  if (changed) saveStore();
}

function publicUser(u) {
  if (!u) return null;
  return { id: u.id, email: u.email, name: u.name || '', picture: u.picture || '', provider: u.provider };
}
function upsertUser(id, fields) {
  const now = new Date().toISOString();
  const existing = store.users[id];
  store.users[id] = {
    id,
    email: fields.email || (existing && existing.email) || '',
    name: fields.name || (existing && existing.name) || '',
    picture: fields.picture || (existing && existing.picture) || '',
    provider: fields.provider,
    createdAt: (existing && existing.createdAt) || now,
    state: existing ? existing.state : undefined,
    stateUpdatedAt: existing ? existing.stateUpdatedAt : undefined
  };
  return store.users[id];
}
function createSession(user) {
  const expiresAt = Date.now() + SESSION_DAYS * 86400000;
  const userId = typeof user === 'string' ? user : user.id;
  const uObj = typeof user === 'object' && user ? user : store.users[userId];
  const token = signSessionPayload({
    id: userId,
    email: (uObj && uObj.email) || '',
    name: (uObj && uObj.name) || '',
    picture: (uObj && uObj.picture) || '',
    provider: (uObj && uObj.provider) || 'demo',
    exp: expiresAt
  });
  store.sessions[token] = { userId, expiresAt };
  saveStore();
  return token;
}
function sessionCookie(req, token) {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const isHttps = proto === 'https' || !!(req.socket && req.socket.encrypted);
  const secure = isHttps ? '; Secure' : '';
  return `sp_session=${token}; HttpOnly;${secure} Path=/; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}
function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  raw.split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}
function currentUser(req) {
  pruneSessions();
  const token = parseCookies(req).sp_session;
  if (!token) return null;
  const sess = store.sessions[token];
  if (sess && store.users[sess.userId]) {
    return store.users[sess.userId];
  }
  const payload = verifySessionPayload(token);
  if (!payload) return null;
  const restored = upsertUser(payload.id, {
    email: payload.email,
    name: payload.name,
    picture: payload.picture,
    provider: payload.provider || 'demo'
  });
  store.sessions[token] = { userId: restored.id, expiresAt: payload.exp };
  saveStore();
  return restored;
}

function sendJSON(res, status, obj, extraHeaders) {
  const body = JSON.stringify(obj);
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extraHeaders || {}));
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > 6 * 1024 * 1024) { reject(new Error('body too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8');
      if (!text) return resolve({});
      try { resolve(JSON.parse(text)); } catch (e) { reject(new Error('invalid JSON')); }
    });
    req.on('error', reject);
  });
}

async function verifyGoogleToken(credential) {
  if (!GOOGLE_CLIENT_ID) throw new Error('Google sign-in is not configured on this server (missing GOOGLE_CLIENT_ID).');
  const resp = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential));
  if (!resp.ok) throw new Error('Google rejected this sign-in token.');
  const info = await resp.json();
  if (info.aud !== GOOGLE_CLIENT_ID) throw new Error('Sign-in token was issued for a different app.');
  if (!info.sub) throw new Error('Google token has no user id.');
  if (parseInt(info.exp || '0', 10) * 1000 < Date.now()) throw new Error('Sign-in token expired. Please sign in again.');
  return {
    id: 'google:' + info.sub,
    email: info.email || '',
    name: info.name || '',
    picture: info.picture || ''
  };
}

const INDEX_FILE = path.join(DIR, 'index.html');
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const route = url.pathname;

  try {
    // ---------- API ----------
    if (route === '/api/config' && req.method === 'GET') {
      return sendJSON(res, 200, { mode: GOOGLE_CLIENT_ID ? 'google' : 'demo', clientId: GOOGLE_CLIENT_ID, demoEnabled: !GOOGLE_CLIENT_ID });
    }

    if (route === '/api/auth/google' && req.method === 'POST') {
      const body = await readBody(req).catch(() => ({}));
      if (!body.credential) return sendJSON(res, 400, { error: 'Missing Google credential.' });
      try {
        const g = await verifyGoogleToken(body.credential);
        const user = upsertUser(g.id, { email: g.email, name: g.name, picture: g.picture, provider: 'google' });
        saveStore();
        const token = createSession(user);
        return sendJSON(res, 200, { user: publicUser(user) }, { 'Set-Cookie': sessionCookie(req, token) });
      } catch (e) {
        return sendJSON(res, 401, { error: e.message });
      }
    }

    if (route === '/api/auth/demo' && req.method === 'POST') {
      if (GOOGLE_CLIENT_ID) return sendJSON(res, 403, { error: 'Demo sign-in is disabled once real Google sign-in is configured.' });
      const body = await readBody(req).catch(() => ({}));
      const email = String(body.email || '').trim().toLowerCase();
      const name = String(body.name || '').trim().slice(0, 60);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJSON(res, 400, { error: 'Enter a valid email for the preview account.' });
      const user = upsertUser('demo:' + email, { email, name: name || email.split('@')[0], picture: '', provider: 'demo' });
      saveStore();
      const token = createSession(user);
      return sendJSON(res, 200, { user: publicUser(user) }, { 'Set-Cookie': sessionCookie(req, token) });
    }

    if (route === '/api/auth/logout' && req.method === 'POST') {
      const token = parseCookies(req).sp_session;
      if (token && store.sessions[token]) { delete store.sessions[token]; saveStore(); }
      const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
      const secure = (proto === 'https' || !!(req.socket && req.socket.encrypted)) ? '; Secure' : '';
      return sendJSON(res, 200, { ok: true }, { 'Set-Cookie': `sp_session=; HttpOnly;${secure} Path=/; SameSite=Lax; Max-Age=0` });
    }

    if (route === '/api/me' && req.method === 'GET') {
      return sendJSON(res, 200, { user: publicUser(currentUser(req)) });
    }

    if (route === '/api/state' && (req.method === 'GET' || req.method === 'PUT')) {
      const user = currentUser(req);
      if (!user) return sendJSON(res, 401, { error: 'Please sign in first.' });
      if (req.method === 'GET') {
        return sendJSON(res, 200, {
          exists: !!user.state,
          state: user.state || null,
          updatedAt: user.stateUpdatedAt || null
        });
      }
      const body = await readBody(req).catch(() => null);
      if (!body || typeof body.state !== 'object' || body.state === null) return sendJSON(res, 400, { error: 'Missing planner state.' });
      user.state = body.state;
      user.stateUpdatedAt = new Date().toISOString();
      saveStore();
      return sendJSON(res, 200, { ok: true, updatedAt: user.stateUpdatedAt });
    }

    if (route.startsWith('/api/')) return sendJSON(res, 404, { error: 'Unknown API route.' });

    // ---------- static UI ----------
    if (req.method === 'GET' && (route === '/' || route === '/index.html')) {
      fs.readFile(INDEX_FILE, (err, data) => {
        if (err) { res.writeHead(500, { 'Content-Type': 'text/plain' }); res.end('index.html missing'); return; }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
        res.end(data);
      });
      return;
    }
    if (route === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  } catch (e) {
    console.error('request error', e);
    if (!res.headersSent) sendJSON(res, 500, { error: 'Server error.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Daily Study Planner on http://${HOST}:${PORT}  mode=${GOOGLE_CLIENT_ID ? 'google' : 'demo'}  data=${DATA_DIR}`);
});
