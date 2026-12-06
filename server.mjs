import http from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const bounded = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
const clean = value => typeof value === 'string' ? value.normalize('NFKC').trim().replace(/\s+/gu, ' ') : '';
const asciiControl = /[\p{Cc}\p{Cf}]/u;
const count = value => Array.from(value).length;

class ApiError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}
function fail(status, code) {
  throw new ApiError(status, code);
}
async function json(req) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) {
    fail(415, 'json_required');
  }
  let size = 0;
  let tooLarge = false;
  const chunks = [];
  if (Number(req.headers['content-length']) > 4096) {
    req.resume();
    fail(413, 'body_too_large');
  }
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 4096) {
      tooLarge = true;
      continue;
    }
    chunks.push(chunk);
  }
  if (tooLarge) fail(413, 'body_too_large');
  let result;
  try {
    result = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    fail(400, 'invalid_json');
  }
  if (!result || typeof result !== 'object' || Array.isArray(result)) fail(400, 'invalid_json');
  return result;
}
function send(res, status, value) {
  if (value === undefined) {
    res.writeHead(status).end();
    return;
  }
  const bytes = Buffer.from(JSON.stringify(value));
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': bytes.length,
  }).end(bytes);
}

/** A single Render instance is the source of truth for this first lobby. */
export function createLobby({
  origins = ['https://nexions.ru'],
  now = () => Date.now(),
  onlineMs = 45_000,
  sessionMs = 12 * 60 * 60 * 1000,
} = {}) {
  const allow = new Set(origins);
  for (const origin of allow) {
    const url = new URL(origin);
    if (url.origin !== origin || !['https:', 'http:'].includes(url.protocol)) {
      throw new Error('NBG_ORIGINS must contain exact origins without paths or trailing slashes.');
    }
  }
  const sessions = new Map();
  const rooms = new Map();
  const messages = [];
  let loginStart = 0;
  let loginAttempts = 0;
  const limits = { maxSessions: 150, maxPlayers: 40, maxRooms: 30, maxMessages: 80 };
  const who = s => ({ id: s.id, name: s.name });
  const active = (s, at) => at - s.lastSeen <= onlineMs;
  function leave(s) {
    const room = rooms.get(s.roomId);
    s.roomId = null;
    if (room) {
      room.members.delete(s);
      if (room.members.size === 0) rooms.delete(room.id);
    }
  }
  function sweep(at, keep = null) {
    for (const [token, s] of sessions) {
      if (at - s.lastSeen > sessionMs) {
        leave(s);
        sessions.delete(token);
      } else if (s !== keep && !active(s, at) && s.roomId) {
        leave(s);
      }
    }
  }
  function state(at) {
    sweep(at);
    return {
      players: [...sessions.values()].filter(s => active(s, at)).map(s => ({ ...who(s), roomId: s.roomId })),
      messages,
      rooms: [...rooms.values()].map(r => ({
        id: r.id, name: r.name, max: r.max, gameCode: r.gameCode, members: [...r.members].map(who),
      })),
    };
  }
  function authenticate(req, at) {
    const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization ?? '')?.[1];
    const session = token && sessions.get(token);
    if (!session || at - session.lastSeen > sessionMs) {
      if (session) {
        leave(session);
        sessions.delete(token);
      }
      fail(401, 'unauthorized');
    }
    // Returning after losing presence does not reserve an old seat, even if nobody was polling.
    if (!active(session, at)) leave(session);
    session.lastSeen = at;
    return { token, session };
  }
  function limited(obj, key, time, max, ms) {
    const fresh = (obj[key] ?? []).filter(mark => time - mark < ms);
    obj[key] = fresh;
    if (fresh.length >= max) fail(429, 'rate_limited');
    fresh.push(time);
  }
  async function handle(req, res) {
    const at = now();
    const method = req.method;
    const target = new URL(req.url ?? '/', 'http://lobby.invalid');
    const pathname = target.pathname;
    const origin = req.headers.origin;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Vary', 'Origin');
    if (origin && allow.has(origin)) res.setHeader('Access-Control-Allow-Origin', origin);
    if (pathname === '/health' && (method === 'GET' || method === 'HEAD')) {
      send(res, 200, method === 'HEAD' ? undefined : { ok: true, service: 'nexboardgame-lobby', version: 1 });
      return;
    }
    if (!pathname.startsWith('/api/')) fail(404, 'not_found');
    if (origin && !allow.has(origin)) fail(403, 'origin_forbidden');
    if (method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Max-Age', '600');
      send(res, 204);
      return;
    }
    if (pathname === '/api/login' && method === 'POST') {
      if (at - loginStart >= 60_000 || at < loginStart) {
        loginStart = at;
        loginAttempts = 0;
      }
      if (++loginAttempts > 90) fail(429, 'rate_limited');
      const body = await json(req);
      const name = clean(body.nick);
      if (count(name) < 2 || count(name) > 20 || asciiControl.test(name)) fail(400, 'invalid_nickname');
      sweep(at);
      const folded = name.toLocaleLowerCase('ru');
      // Keep old nicknames reserved until token expiry, so a reconnect cannot impersonate another player.
      if ([...sessions.values()].some(s => s.folded === folded)) fail(409, 'nickname_taken');
      if (sessions.size >= limits.maxSessions ||
          [...sessions.values()].filter(s => active(s, at)).length >= limits.maxPlayers) {
        fail(503, 'lobby_full');
      }
      const token = randomBytes(32).toString('base64url');
      const session = { id: randomUUID(), name, folded, lastSeen: at, roomId: null };
      sessions.set(token, session);
      send(res, 200, { token, player: who(session) });
      return;
    }
    const { token, session } = authenticate(req, at);
    sweep(at, session);
    if (pathname === '/api/state' && method === 'GET') {
      limited(session, 'reads', at, 30, 30_000);
    } else if (pathname === '/api/chat' && method === 'POST') {
      limited(session, 'chats', at, 6, 10_000);
      const body = await json(req);
      const text = clean(body.text);
      if (!text || count(text) > 240 || asciiControl.test(text)) fail(400, 'invalid_message');
      messages.push({ id: randomUUID(), name: session.name, text, at: new Date(at).toISOString() });
      if (messages.length > limits.maxMessages) messages.splice(0, messages.length - limits.maxMessages);
    } else if (pathname === '/api/rooms' && method === 'POST') {
      limited(session, 'tableChanges', at, 10, 30_000);
      const body = await json(req);
      const name = clean(body.name);
      const max = body.max;
      if (!name || count(name) > 28 || asciiControl.test(name) || !bounded(max, 2, 5)) fail(400, 'invalid_room');
      if (rooms.size >= limits.maxRooms) fail(409, 'too_many_rooms');
      leave(session);
      const id = randomUUID();
      rooms.set(id, { id, name, max, gameCode: null, members: new Set([session]) });
      session.roomId = id;
    } else if (pathname === '/api/join' && method === 'POST') {
      limited(session, 'tableChanges', at, 10, 30_000);
      const body = await json(req);
      const room = rooms.get(body.roomId);
      if (!room) fail(404, 'room_not_found');
      if (!room.members.has(session)) {
        if (room.members.size >= room.max) fail(409, 'room_full');
        leave(session);
        room.members.add(session);
        session.roomId = room.id;
      }
    } else if (pathname === '/api/room-game' && method === 'POST') {
      limited(session, 'tableChanges', at, 10, 30_000);
      const body = await json(req);
      const room = rooms.get(body.roomId);
      if (!room) fail(404, 'room_not_found');
      if (session.roomId !== room.id || !room.members.has(session)) fail(403, 'room_membership_required');
      if (typeof body.code !== 'string' || (body.code !== '' && !/^[A-Z2-9]{6}$/.test(body.code))) {
        fail(400, 'invalid_game_code');
      }
      room.gameCode = body.code || null;
    } else if (pathname === '/api/leave' && method === 'POST') {
      limited(session, 'tableChanges', at, 10, 30_000);
      leave(session);
    } else if (pathname === '/api/logout' && method === 'POST') {
      leave(session);
      sessions.delete(token);
      send(res, 204);
      return;
    } else {
      fail(404, 'not_found');
    }
    send(res, 200, state(now()));
  }
  return http.createServer({ requestTimeout: 15_000, headersTimeout: 10_000, keepAliveTimeout: 5_000 }, (req, res) => {
    handle(req, res).catch(error => {
      if (res.destroyed || res.headersSent) return;
      if (error instanceof ApiError) send(res, error.status, { error: error.message });
      else {
        console.error('Unexpected lobby request error:', error.name);
        send(res, 500, { error: 'server_error' });
      }
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 10000);
  if (!bounded(port, 1, 65535)) throw new Error('PORT must be a valid port number.');
  const server = createLobby({
    origins: (process.env.NBG_ORIGINS ?? 'https://nexions.ru').split(',').map(x => x.trim()).filter(Boolean),
  });
  server.listen(port, '0.0.0.0', () => console.log('NexBoardGame lobby listening on port', port));
}
