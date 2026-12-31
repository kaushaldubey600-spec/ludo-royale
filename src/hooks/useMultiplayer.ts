import { useCallback, useEffect, useRef, useState } from 'react';
import { OnlineRoomSnapshot, PlayerColor } from '../game/types';
import { getOrCreateClientId } from '../utils/storage';

export interface IncomingEmote {
  color: PlayerColor;
  name: string;
  emote: string;
  ts: number;
}

export function useMultiplayer(playerName: string) {
  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState<OnlineRoomSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastEmote, setLastEmote] = useState<IncomingEmote | null>(null);
  const [active, setActive] = useState(false);
  const [clientId] = useState<string>(() => getOrCreateClientId());

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentRoomCodeRef = useRef<string | null>(null);
  const nameRef = useRef(playerName);
  nameRef.current = playerName;

  useEffect(() => {
    currentRoomCodeRef.current = room?.code ?? null;
  }, [room?.code]);

  const send = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    if (!active) return;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed) {
          ws.close();
          return;
        }
        setConnected(true);
        setError(null);
        ws.send(
          JSON.stringify({
            type: 'hello',
            clientId,
            name: nameRef.current,
            roomCode: currentRoomCodeRef.current,
          })
        );
      };

      ws.onmessage = (evt) => {
        try {
          const data = JSON.parse(evt.data as string) as Record<string, unknown>;
          if (data.type === 'room:sync' && data.room) {
            setRoom(data.room as OnlineRoomSnapshot);
            setError(null);
          } else if (data.type === 'room:left') {
            setRoom(null);
          } else if (data.type === 'room:emote') {
            setLastEmote({
              color: data.color as PlayerColor,
              name: String(data.name ?? ''),
              emote: String(data.emote ?? ''),
              ts: Number(data.ts ?? Date.now()),
            });
          } else if (data.type === 'error') {
            setError(String(data.message ?? 'Connection error'));
          }
        } catch {
          // Ignore malformed packets
        }
      };

      ws.onclose = () => {
        setConnected(false);
        wsRef.current = null;
        if (!disposed) {
          reconnectTimerRef.current = setTimeout(connect, 2000);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setConnected(false);
    };
  }, [active, clientId]);

  const ensureConnected = useCallback(() => {
    setActive(true);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const createRoom = useCallback(
    (mode: 'online' | 'private', maxPlayers: number) => {
      setError(null);
      return send({ type: 'room:create', mode, maxPlayers, name: nameRef.current });
    },
    [send]
  );

  const quickMatch = useCallback(
    (maxPlayers: number) => {
      setError(null);
      return send({ type: 'room:quickmatch', maxPlayers, name: nameRef.current });
    },
    [send]
  );

  const joinRoom = useCallback(
    (code: string) => {
      setError(null);
      return send({ type: 'room:join', code: code.trim().toUpperCase(), name: nameRef.current });
    },
    [send]
  );

  const addBot = useCallback(() => send({ type: 'room:add_bot' }), [send]);
  const removeBot = useCallback((seatIndex: number) => send({ type: 'room:remove_bot', seatIndex }), [send]);
  const startGame = useCallback(() => send({ type: 'room:start' }), [send]);
  const leaveRoom = useCallback(() => {
    send({ type: 'room:leave' });
    setRoom(null);
  }, [send]);

  const rollDice = useCallback(() => send({ type: 'game:roll' }), [send]);
  const moveToken = useCallback((tokenId: number) => send({ type: 'game:move', tokenId }), [send]);
  const restartGame = useCallback(() => send({ type: 'game:restart' }), [send]);
  const sendEmote = useCallback((emote: string) => send({ type: 'game:emote', emote }), [send]);

  return {
    clientId,
    connected,
    room,
    error,
    lastEmote,
    ensureConnected,
    clearError,
    createRoom,
    quickMatch,
    joinRoom,
    addBot,
    removeBot,
    startGame,
    leaveRoom,
    rollDice,
    moveToken,
    restartGame,
    sendEmote,
  };
}
