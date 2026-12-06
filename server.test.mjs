import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createLobby } from './server.mjs';

const origin = 'https://nexions.ru';

async function fixture(t) {
  let time = Date.UTC(2026, 11, 6);
  const server = createLobby({ origins: [origin], now: () => time });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const request = async (path, { token, data, method, from = origin, raw, extra = {} } = {}) => {
    const headers = { origin: from, ...extra };
    if (token) headers.authorization = 'Bearer ' + token;
    if (data !== undefined) headers['content-type'] = 'application/json';
    const response = await fetch(base + path, {
      method: method ?? (data === undefined && raw === undefined ? 'GET' : 'POST'),
      headers, body: raw ?? (data !== undefined ? JSON.stringify(data) : undefined),
    });
    const text = await response.text();
    return { status: response.status, headers: response.headers, result: text ? JSON.parse(text) : null };
  };
  const login = async nick => request('/api/login', { data: { nick } });
  return { request, login, advance: delta => { time += delta } };
}

test('two independent sessions share player presence, messages, and room state', async t => {
  const { request, login } = await fixture(t);
  const alice = (await login('  Алиса ')).result;
  const bob = (await login('Борис')).result;
  assert.notEqual(alice.token, bob.token);
  const aliceState = (await request('/api/state', { token: alice.token })).result;
  assert.deepEqual(aliceState.players.map(({ name, roomId }) => [name, roomId]), [['Алиса', null], ['Борис', null]]);
  const message = (await request('/api/chat', { token: alice.token, data: { text: 'Привет,  Борис!' } })).result.messages[0];
  assert.equal(message.name, 'Алиса');
  assert.equal(message.text, 'Привет, Борис!');
  assert.equal(message.at, '2026-12-06T00:00:00.000Z');
  assert.deepEqual((await request('/api/state', { token: bob.token })).result.messages, [message]);
  const rooms = (await request('/api/rooms', { token: alice.token, data: { name: 'Пятница', max: 2 } })).result.rooms;
  assert.deepEqual(rooms[0].members, [alice.player]);
  const roomId = rooms[0].id;
  const joined = (await request('/api/join', { token: bob.token, data: { roomId } })).result;
  assert.deepEqual(joined.rooms[0].members, [alice.player, bob.player]);
  const other = (await login('Третий')).result;
  const full = await request('/api/join', { token: other.token, data: { roomId } });
  assert.equal(full.status, 409);
  assert.equal(full.result.error, 'room_full');
  assert.deepEqual((await request('/api/state', { token: alice.token })).result.rooms, joined.rooms);
  assert.equal((await request('/api/leave', { token: bob.token, method: 'POST' })).result.rooms[0].members.length, 1);
  assert.equal((await request('/api/logout', { token: alice.token, method: 'POST' })).status, 204);
  assert.deepEqual((await request('/api/state', { token: bob.token })).result.rooms, []);
  assert.equal((await request('/api/state', { token: alice.token })).status, 401);
});

test('only seated members can attach or clear the existing game code', async t => {
  const { request, login } = await fixture(t);
  const a = (await login('Алиса')).result;
  const b = (await login('Борис')).result;
  const c = (await login('Вера')).result;
  const created = (await request('/api/rooms', { token: a.token, data: { name: 'Пятница', max: 3 } })).result.rooms[0];
  const roomId = created.id;
  assert.equal(created.gameCode, null);
  await request('/api/join', { token: b.token, data: { roomId } });
  assert.equal((await request('/api/room-game', { data: { roomId, code: 'A48CDE' } })).status, 401);
  assert.equal((await request('/api/room-game', { token: c.token, data: { roomId, code: 'A48CDE' } })).result.error, 'room_membership_required');
  assert.equal((await request('/api/room-game', { token: b.token, data: { roomId, code: 'a48cde' } })).result.error, 'invalid_game_code');
  const shared = (await request('/api/room-game', { token: b.token, data: { roomId, code: 'A48CDE' } })).result;
  assert.deepEqual(shared.rooms[0].members, [a.player, b.player]);
  assert.equal(shared.rooms[0].gameCode, 'A48CDE');
  assert.equal((await request('/api/state', { token: a.token })).result.rooms[0].gameCode, 'A48CDE');
  await request('/api/leave', { token: b.token, method: 'POST' });
  assert.equal((await request('/api/room-game', { token: b.token, data: { roomId, code: '' } })).status, 403);
  assert.equal((await request('/api/room-game', { token: a.token, data: { roomId, code: '' } })).result.rooms[0].gameCode, null);
});

test('nick-only login works; public health, allowed origin, bearer and unique names are enforced', async t => {
  const { request, login } = await fixture(t);
  const { result: health } = await request('/health');
  assert.deepEqual(health, { ok: true, service: 'nexboardgame-lobby', version: 1 });
  const denied = await request('/api/login', {
    from: 'https://not-nexions.example', data: { nick: 'Зоя' },
  });
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get('access-control-allow-origin'), null);
  const preflight = await request('/api/state', { method: 'OPTIONS' });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), origin);
  assert.match(preflight.headers.get('access-control-allow-headers'), /Authorization/);
  assert.equal((await login(' ')).result.error, 'invalid_nickname');
  assert.equal((await request('/api/state')).status, 401);
  assert.equal((await login('Зоя')).status, 200);
  assert.equal((await login('  ЗОЯ ')).result.error, 'nickname_taken');
});

test('presence expires, empty room is discarded, and the same token can return to the lobby', async t => {
  const { request, login, advance } = await fixture(t);
  const alice = (await login('Алиса')).result;
  const bob = (await login('Борис')).result;
  await request('/api/rooms', { token: alice.token, data: { name: 'Стол', max: 3 } });
  advance(40_000);
  await request('/api/state', { token: bob.token });
  advance(6_000);
  const state = (await request('/api/state', { token: bob.token })).result;
  assert.deepEqual(state.players.map(x => x.name), ['Борис']);
  assert.deepEqual(state.rooms, []);
  const resumed = (await request('/api/state', { token: alice.token })).result;
  assert.deepEqual(resumed.players[0], { ...alice.player, roomId: null });
});

test('validation, bounded body, and anti-flood control', async t => {
  const { request, login } = await fixture(t);
  const { token } = (await login('Алиса')).result;
  assert.equal((await request('/api/chat', { token, data: { text: '  ' } })).result.error, 'invalid_message');
  assert.equal((await request('/api/chat', { token, data: { text: 'я'.repeat(241) } })).result.error, 'invalid_message');
  assert.equal((await request('/api/chat', { token, data: { text: 'x'.repeat(5000) } })).status, 413);
  assert.equal((await request('/api/chat', { token, raw: '{', extra: { 'content-type': 'application/json' } })).status, 400);
  assert.equal((await request('/api/rooms', { token, data: { name: 'Стол', max: 11 } })).result.error, 'invalid_room');
  assert.equal((await request('/api/chat', { token, data: { text: 'Что играем?' } })).status, 200);
  assert.equal((await request('/api/chat', { token, data: { text: 'Еще сообщение' } })).status, 200);
  assert.equal((await request('/api/chat', { token, data: { text: 'Игра' } })).status, 429);
});
