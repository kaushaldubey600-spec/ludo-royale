import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import {
  applyDiceRoll,
  applyTokenMove,
  createInitialGameState,
  getColorsForPlayerCount,
  pickAIMove,
} from './src/game/engine.ts';
import {
  COLOR_META,
  DEFAULT_BOT_NAMES,
} from './src/game/types.ts';
import type {
  GameState,
  OnlineRoomSnapshot,
  PlayerColor,
  RoomSeat,
} from './src/game/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production' || Boolean(process.env.K_SERVICE);

interface ServerRoom {
  code: string;
  mode: 'online' | 'private';
  maxPlayers: number;
  status: 'lobby' | 'playing' | 'finished';
  hostClientId: string;
  seats: RoomSeat[];
  game: GameState | null;
  createdAt: number;
  lastActivityAt: number;
  botTimer: ReturnType<typeof setTimeout> | null;
}

interface ClientMeta {
  clientId: string;
  roomCode: string | null;
  name: string;
  msgCount: number;
  windowStart: number;
}

const rooms = new Map<string, ServerRoom>();
const clientSockets = new Map<string, Set<WebSocket>>();
const socketMeta = new WeakMap<WebSocket, ClientMeta>();

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const EMOTE_ALLOWLIST = new Set(['nice', 'gg', 'hurry', 'wow', 'oops', 'six']);

function sanitizeName(raw: unknown, fallback = 'Player'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 18);
  return cleaned || fallback;
}

function sanitizeClientId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim();
  if (/^[a-zA-Z0-9_-]{8,64}$/.test(cleaned)) return cleaned;
  return null;
}

function sanitizeRoomCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase();
  if (/^[A-Z0-9]{4,8}$/.test(cleaned)) return cleaned;
  return null;
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 25; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += ROOM_CODE_CHARS[crypto.randomInt(0, ROOM_CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function toSnapshot(room: ServerRoom): OnlineRoomSnapshot {
  return {
    code: room.code,
    mode: room.mode,
    maxPlayers: room.maxPlayers,
    status: room.status,
    hostClientId: room.hostClientId,
    seats: room.seats.map((s) => ({ ...s })),
    game: room.game,
    createdAt: room.createdAt,
  };
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: ServerRoom, extra?: Record<string, unknown>) {
  const snapshot = toSnapshot(room);
  const message = JSON.stringify({
    type: 'room:sync',
    room: snapshot,
    ...(extra ?? {}),
  });
  for (const seat of room.seats) {
    if (!seat.clientId || seat.isBot) continue;
    const sockets = clientSockets.get(seat.clientId);
    if (!sockets) continue;
    for (const ws of sockets) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    }
  }
}

function broadcastToRoom(room: ServerRoom, payload: Record<string, unknown>) {
  const message = JSON.stringify(payload);
  for (const seat of room.seats) {
    if (!seat.clientId || seat.isBot) continue;
    const sockets = clientSockets.get(seat.clientId);
    if (!sockets) continue;
    for (const ws of sockets) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    }
  }
}

function clearBotTimer(room: ServerRoom) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
}

function scheduleBotIfNeeded(room: ServerRoom) {
  clearBotTimer(room);
  if (room.status !== 'playing' || !room.game || room.game.finishedAt !== null) {
    return;
  }
  const activePlayer = room.game.players[room.game.currentTurnIndex];
  if (!activePlayer || !activePlayer.isBot) return;

  const delayMs = room.game.phase === 'roll' ? 750 : 650;
  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    if (room.status !== 'playing' || !room.game || room.game.finishedAt !== null) return;
    const current = room.game.players[room.game.currentTurnIndex];
    if (!current || !current.isBot) return;

    if (room.game.phase === 'roll') {
      const dice = crypto.randomInt(1, 7);
      const { nextState, forfeitedTripleSix, noValidMoves } = applyDiceRoll(room.game, dice);
      room.game = nextState;
      room.lastActivityAt = Date.now();
      broadcastRoom(room, {
        event: 'rolled',
        dice,
        rollerColor: current.color,
        forfeitedTripleSix,
        noValidMoves,
      });
      scheduleBotIfNeeded(room);
    } else if (room.game.phase === 'move') {
      const chosenToken = pickAIMove(room.game, current.difficulty ?? 'smart');
      if (chosenToken === -1) return;
      const { nextState, valid } = applyTokenMove(room.game, chosenToken);
      if (!valid) return;
      room.game = nextState;
      room.lastActivityAt = Date.now();
      if (room.game.finishedAt !== null) {
        room.status = 'finished';
      }
      broadcastRoom(room, { event: 'moved' });
      scheduleBotIfNeeded(room);
    }
  }, delayMs);
}

function startRoomGame(room: ServerRoom) {
  clearBotTimer(room);
  const occupiedSeats = room.seats.filter((s) => s.clientId !== null || s.isBot);
  if (occupiedSeats.length < 2) return;

  const configs = occupiedSeats.map((s) => ({
    id: s.isBot ? `bot-${s.color}` : (s.clientId as string),
    name: s.name,
    color: s.color,
    isBot: s.isBot,
    difficulty: s.isBot ? ('smart' as const) : undefined,
    connected: s.connected,
  }));

  room.game = createInitialGameState(`room-${room.code}-${Date.now()}`, room.mode, configs);
  room.status = 'playing';
  room.lastActivityAt = Date.now();
  broadcastRoom(room, { event: 'started' });
  scheduleBotIfNeeded(room);
}

function removeClientFromCurrentRoom(meta: ClientMeta) {
  if (!meta.roomCode) return;
  const room = rooms.get(meta.roomCode);
  meta.roomCode = null;
  if (!room) return;

  const seat = room.seats.find((s) => s.clientId === meta.clientId && !s.isBot);
  if (!seat) return;

  if (room.status === 'lobby') {
    seat.clientId = null;
    seat.name = `${COLOR_META[seat.color].label} Seat`;
    seat.connected = false;
    seat.isHost = false;

    const remainingHumans = room.seats.filter((s) => s.clientId !== null && !s.isBot);
    if (remainingHumans.length === 0) {
      clearBotTimer(room);
      rooms.delete(room.code);
      return;
    }
    if (room.hostClientId === meta.clientId) {
      room.hostClientId = remainingHumans[0].clientId as string;
      remainingHumans[0].isHost = true;
    }
  } else {
    seat.connected = false;
    if (room.game) {
      room.game = {
        ...room.game,
        players: room.game.players.map((p) =>
          p.id === meta.clientId ? { ...p, connected: false } : p
        ),
      };
    }
  }
  room.lastActivityAt = Date.now();
  broadcastRoom(room);
}

function createRoom(
  hostClientId: string,
  hostName: string,
  mode: 'online' | 'private',
  maxPlayers: number
): ServerRoom {
  const safeMax = [2, 3, 4].includes(maxPlayers) ? maxPlayers : 4;
  const colors: PlayerColor[] = getColorsForPlayerCount(safeMax);
  const code = generateRoomCode();
  const seats: RoomSeat[] = colors.map((color, idx) => ({
    seatIndex: idx,
    color,
    clientId: idx === 0 ? hostClientId : null,
    name: idx === 0 ? hostName : `${COLOR_META[color].label} Seat`,
    isBot: false,
    connected: idx === 0,
    isHost: idx === 0,
  }));

  const room: ServerRoom = {
    code,
    mode,
    maxPlayers: safeMax,
    status: 'lobby',
    hostClientId,
    seats,
    game: null,
    createdAt: Date.now(),
    lastActivityAt: Date.now(),
    botTimer: null,
  };
  rooms.set(code, room);
  return room;
}

// Cleanup stale rooms every 5 minutes
setInterval(() => {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    const anyOnline = room.seats.some((s) => !s.isBot && s.connected);
    if (!anyOnline && room.lastActivityAt < cutoff) {
      clearBotTimer(room);
      rooms.delete(code);
    }
  }
}, 5 * 60 * 1000).unref();

async function bootstrap() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/rooms/stats', (_req, res) => {
    let activeRooms = 0;
    let onlinePlayers = 0;
    for (const room of rooms.values()) {
      const humans = room.seats.filter((s) => !s.isBot && s.connected).length;
      if (humans > 0) {
        activeRooms += 1;
        onlinePlayers += humans;
      }
    }
    const openLobbyList = Array.from(rooms.values())
      .filter((r) => r.mode === 'online' && r.status === 'lobby' && r.seats.some((s) => !s.clientId && !s.isBot))
      .slice(0, 8)
      .map((r) => ({
        code: r.code,
        maxPlayers: r.maxPlayers,
        players: r.seats.filter((s) => s.clientId !== null || s.isBot).length,
      }));
    res.json({ activeRooms, onlinePlayers, openRooms: openLobbyList });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });

  wss.on('connection', (ws) => {
    const meta: ClientMeta = {
      clientId: '',
      roomCode: null,
      name: 'Player',
      msgCount: 0,
      windowStart: Date.now(),
    };
    socketMeta.set(ws, meta);

    ws.on('message', (raw) => {
      // Rate limit per socket
      const now = Date.now();
      if (now - meta.windowStart > 5000) {
        meta.windowStart = now;
        meta.msgCount = 0;
      }
      meta.msgCount += 1;
      if (meta.msgCount > 45) {
        sendJson(ws, { type: 'error', message: 'Too many requests. Please slow down.' });
        return;
      }

      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'hello') {
        const cid = sanitizeClientId(msg.clientId);
        if (!cid) {
          sendJson(ws, { type: 'error', message: 'Invalid session identifier.' });
          return;
        }
        meta.clientId = cid;
        meta.name = sanitizeName(msg.name, 'Player');
        if (!clientSockets.has(cid)) clientSockets.set(cid, new Set());
        clientSockets.get(cid)!.add(ws);

        // Auto-rejoin room if client previously sat in one
        const requestedCode = sanitizeRoomCode(msg.roomCode);
        if (requestedCode && rooms.has(requestedCode)) {
          const existingRoom = rooms.get(requestedCode)!;
          const existingSeat = existingRoom.seats.find((s) => s.clientId === cid && !s.isBot);
          if (existingSeat) {
            existingSeat.connected = true;
            existingSeat.name = meta.name;
            meta.roomCode = existingRoom.code;
            if (existingRoom.game) {
              existingRoom.game = {
                ...existingRoom.game,
                players: existingRoom.game.players.map((p) =>
                  p.id === cid ? { ...p, connected: true, name: meta.name } : p
                ),
              };
            }
            sendJson(ws, { type: 'room:sync', room: toSnapshot(existingRoom) });
            broadcastRoom(existingRoom);
            return;
          }
        }
        sendJson(ws, { type: 'hello:ok', clientId: cid });
        return;
      }

      if (!meta.clientId) {
        sendJson(ws, { type: 'error', message: 'Not initialized.' });
        return;
      }

      if (msg.name !== undefined) {
        meta.name = sanitizeName(msg.name, meta.name);
      }

      switch (msg.type) {
        case 'room:create': {
          removeClientFromCurrentRoom(meta);
          const mode = msg.mode === 'online' ? 'online' : 'private';
          const maxPlayers = Number(msg.maxPlayers);
          const room = createRoom(meta.clientId, meta.name, mode, maxPlayers);
          meta.roomCode = room.code;
          sendJson(ws, { type: 'room:sync', room: toSnapshot(room) });
          break;
        }

        case 'room:quickmatch': {
          removeClientFromCurrentRoom(meta);
          const desiredMax = [2, 3, 4].includes(Number(msg.maxPlayers)) ? Number(msg.maxPlayers) : 4;
          const openRoom = Array.from(rooms.values()).find(
            (r) =>
              r.mode === 'online' &&
              r.status === 'lobby' &&
              r.maxPlayers === desiredMax &&
              r.seats.some((s) => s.clientId === null && !s.isBot)
          );
          if (openRoom) {
            const seat = openRoom.seats.find((s) => s.clientId === null && !s.isBot)!;
            seat.clientId = meta.clientId;
            seat.name = meta.name;
            seat.connected = true;
            meta.roomCode = openRoom.code;
            openRoom.lastActivityAt = Date.now();
            broadcastRoom(openRoom, { event: 'player_joined' });
            // Auto-start online quick match if all seats are filled
            if (openRoom.seats.every((s) => s.clientId !== null || s.isBot)) {
              startRoomGame(openRoom);
            }
          } else {
            const created = createRoom(meta.clientId, meta.name, 'online', desiredMax);
            meta.roomCode = created.code;
            sendJson(ws, { type: 'room:sync', room: toSnapshot(created) });
          }
          break;
        }

        case 'room:join': {
          const code = sanitizeRoomCode(msg.code);
          if (!code) {
            sendJson(ws, { type: 'error', message: 'Enter a valid 6-character room code.' });
            return;
          }
          const room = rooms.get(code);
          if (!room) {
            sendJson(ws, { type: 'error', message: `Room ${code} was not found.` });
            return;
          }
          // Reconnect to existing seat if present
          const mySeat = room.seats.find((s) => s.clientId === meta.clientId && !s.isBot);
          if (mySeat) {
            mySeat.connected = true;
            mySeat.name = meta.name;
            meta.roomCode = room.code;
            broadcastRoom(room);
            return;
          }
          if (room.status !== 'lobby') {
            sendJson(ws, { type: 'error', message: 'This match is already in progress.' });
            return;
          }
          const emptySeat = room.seats.find((s) => s.clientId === null && !s.isBot);
          if (!emptySeat) {
            sendJson(ws, { type: 'error', message: 'This room is already full.' });
            return;
          }
          removeClientFromCurrentRoom(meta);
          emptySeat.clientId = meta.clientId;
          emptySeat.name = meta.name;
          emptySeat.connected = true;
          meta.roomCode = room.code;
          room.lastActivityAt = Date.now();
          broadcastRoom(room, { event: 'player_joined' });
          break;
        }

        case 'room:add_bot': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.status !== 'lobby' || room.hostClientId !== meta.clientId) return;
          const emptySeat = room.seats.find((s) => s.clientId === null && !s.isBot);
          if (!emptySeat) return;
          emptySeat.isBot = true;
          emptySeat.clientId = `bot-${emptySeat.color}`;
          emptySeat.name = DEFAULT_BOT_NAMES[emptySeat.color];
          emptySeat.connected = true;
          room.lastActivityAt = Date.now();
          broadcastRoom(room);
          break;
        }

        case 'room:remove_bot': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.status !== 'lobby' || room.hostClientId !== meta.clientId) return;
          const seatIdx = Number(msg.seatIndex);
          const seat = room.seats.find((s) => s.seatIndex === seatIdx && s.isBot);
          if (!seat) return;
          seat.isBot = false;
          seat.clientId = null;
          seat.name = `${COLOR_META[seat.color].label} Seat`;
          seat.connected = false;
          room.lastActivityAt = Date.now();
          broadcastRoom(room);
          break;
        }

        case 'room:start': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.hostClientId !== meta.clientId) return;
          const readyCount = room.seats.filter((s) => s.clientId !== null || s.isBot).length;
          if (readyCount < 2) {
            sendJson(ws, { type: 'error', message: 'Need at least 2 players or bots to start.' });
            return;
          }
          startRoomGame(room);
          break;
        }

        case 'room:leave': {
          removeClientFromCurrentRoom(meta);
          sendJson(ws, { type: 'room:left' });
          break;
        }

        case 'game:roll': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.status !== 'playing' || !room.game) return;
          const active = room.game.players[room.game.currentTurnIndex];
          if (!active || active.isBot || active.id !== meta.clientId) return;
          if (room.game.phase !== 'roll') return;

          const dice = crypto.randomInt(1, 7);
          const { nextState, forfeitedTripleSix, noValidMoves } = applyDiceRoll(room.game, dice);
          room.game = nextState;
          room.lastActivityAt = Date.now();
          broadcastRoom(room, {
            event: 'rolled',
            dice,
            rollerColor: active.color,
            forfeitedTripleSix,
            noValidMoves,
          });
          scheduleBotIfNeeded(room);
          break;
        }

        case 'game:move': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.status !== 'playing' || !room.game) return;
          const active = room.game.players[room.game.currentTurnIndex];
          if (!active || active.isBot || active.id !== meta.clientId) return;
          const tokenId = Number(msg.tokenId);
          if (!Number.isInteger(tokenId) || tokenId < 0 || tokenId > 3) return;

          const { nextState, valid } = applyTokenMove(room.game, tokenId);
          if (!valid) return;
          room.game = nextState;
          room.lastActivityAt = Date.now();
          if (room.game.finishedAt !== null) {
            room.status = 'finished';
          }
          broadcastRoom(room, { event: 'moved' });
          scheduleBotIfNeeded(room);
          break;
        }

        case 'game:restart': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.hostClientId !== meta.clientId) return;
          startRoomGame(room);
          break;
        }

        case 'game:emote': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room) return;
          const emote = typeof msg.emote === 'string' ? msg.emote : '';
          if (!EMOTE_ALLOWLIST.has(emote)) return;
          const seat = room.seats.find((s) => s.clientId === meta.clientId);
          if (!seat) return;
          broadcastToRoom(room, {
            type: 'room:emote',
            color: seat.color,
            name: seat.name,
            emote,
            ts: Date.now(),
          });
          break;
        }

        case 'ping': {
          sendJson(ws, { type: 'pong', ts: Date.now() });
          break;
        }
      }
    });

    ws.on('close', () => {
      if (meta.clientId) {
        const set = clientSockets.get(meta.clientId);
        if (set) {
          set.delete(ws);
          if (set.size === 0) {
            clientSockets.delete(meta.clientId);
            // Keep seat reserved briefly for reconnect if game is in progress
            if (meta.roomCode) {
              const room = rooms.get(meta.roomCode);
              if (room) {
                const seat = room.seats.find((s) => s.clientId === meta.clientId && !s.isBot);
                if (seat) {
                  seat.connected = false;
                  if (room.game) {
                    room.game = {
                      ...room.game,
                      players: room.game.players.map((p) =>
                        p.id === meta.clientId ? { ...p, connected: false } : p
                      ),
                    };
                  }
                  broadcastRoom(room);
                }
              }
            }
          }
        }
      }
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const target = path.resolve(distDir, 'index.html');
      if (target.startsWith(distDir + path.sep) && fs.existsSync(target)) {
        res.sendFile(target);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Ludo Royale server running on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
