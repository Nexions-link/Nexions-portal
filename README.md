# NexBoardGame lobby
Standalone Node.js API. It does not host or change existing games or the NexGameWorld server.
 
- Node 22–24, no third-party dependencies. `npm ci`, `npm test`, `npm start`.
- Render: one Web Service, Node runtime, target repository directory, Build Command `npm ci && npm test`, Start Command `npm start`, Health Check Path `/health`. The process binds `0.0.0.0:$PORT`.
- Configure `NBG_INVITE` as a secret using at least 24 URL-safe characters. Generate one with `openssl rand -hex 24`; never commit it. The invite is sent only in the JSON login body; the client should read it from a URL fragment such as `#invite=...` and remove it from the visible URL after successful login.
- `NBG_ORIGINS` optionally accepts comma-separated exact origins (default `https://nexions.ru`). Do not use wildcard origins.
- One instance only: rooms, online players, session tokens, and up to 80 messages live in memory. Restart/redeploy clears those and users re-enter with the invite. Free service cold starts may delay the first request. No real-time game logic, downloadable copies, or persistent profiles.
 
## API
Public `GET /health`: `{ok:true,service:"nexboardgame-lobby",version:1}`.
 
`POST /api/login` JSON `{nick,invite}` returns `{token,player:{id,name}}`. Case-insensitive nick, 2–20 characters, unique among unexpired sessions. Token remains valid 12 hours from last authenticated activity and is invalidated on logout. 
 
Authenticated endpoints use `Authorization: Bearer <token>`.
 
| Method/path | Body | Result |
|-------------|------|--------|
| GET /api/state | none | State |
| POST /api/chat | `{text}`, 240 chars max | State |
| POST /api/rooms | `{name,max}`, name 1–28 chars, max integer 2–5 | State (host auto-joins) |
| POST /api/join | `{roomId}` | State |
| POST /api/leave | none | State |
| POST /api/logout | none | HTTP 204 |
 
State: `{players:[{id,name,roomId}],messages:[{id,name,text,at}],rooms:[{id,name,max,members:[{id,name}]}]}`. Timestamps use ISO UTC; when not seated, `roomId` is null. A room with no active seats disappears. Poll state about every 3 seconds (45-second online expiry); use text rendering, not HTML, for remote names and messages.
 
Error body `{error}`. Main codes: `invalid_nickname`, `invalid_invite`, `nickname_taken`, `unauthorized`, `origin_forbidden`, `room_not_found`, `room_full`, `invalid_room`, `too_many_rooms`, `invalid_message`, `lobby_full`, `rate_limited`. Request validation can also return `invalid_json`, `json_required`, and `body_too_large`.
