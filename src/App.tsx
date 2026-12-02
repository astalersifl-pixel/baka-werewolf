import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { GameView } from './components/GameView';
import { LobbyView } from './components/LobbyView';
import { RulesModal } from './components/RulesModal';
import { TopNav } from './components/TopNav';
import { useVoiceChat } from './hooks/useVoiceChat';
import {
  ClientToServerEvent,
  PrivatePlayerState,
  PublicRoomState,
  ServerToClientEvent,
  VoiceSignalPayload,
} from './shared/feignTypes';
import { sfx } from './utils/sound';

interface SavedRoomSession {
  roomCode: string;
  playerId: string;
  reconnectToken: string;
}

const SESSION_STORAGE_KEY = 'obaka_jinro_session';

function loadSavedSession(): SavedRoomSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedRoomSession>;
    if (parsed.roomCode && parsed.playerId && parsed.reconnectToken) {
      return {
        roomCode: parsed.roomCode,
        playerId: parsed.playerId,
        reconnectToken: parsed.reconnectToken,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveSession(session: SavedRoomSession) {
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function clearSavedSession() {
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const [roomState, setRoomState] = useState<PublicRoomState | null>(null);
  const [privateState, setPrivateState] = useState<PrivatePlayerState | null>(null);
  const [myId, setMyId] = useState<string | null>(null);
  const [wsError, setWsError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const pendingEventRef = useRef<ClientToServerEvent | null>(null);
  const prevPhaseRef = useRef<string | null>(null);
  const intentionalLeaveRef = useRef(false);
  const reconnectTimerRef = useRef<number | null>(null);
  const voiceSignalHandlerRef = useRef<(fromId: string, signal: VoiceSignalPayload) => void>(() => {});
  const voicePeerLeftHandlerRef = useRef<(peerId: string) => void>(() => {});

  const initialRoomCode =
    typeof window !== 'undefined'
      ? (new URLSearchParams(window.location.search).get('room') ?? '').replace(/\D/g, '').slice(0, 3)
      : '';

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const connectSocket = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return wsRef.current;
    }

    clearReconnectTimer();
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsError(null);
      if (pendingEventRef.current) {
        ws.send(JSON.stringify(pendingEventRef.current));
        pendingEventRef.current = null;
        return;
      }
      if (!intentionalLeaveRef.current) {
        const saved = loadSavedSession();
        if (saved) {
          ws.send(
            JSON.stringify({
              type: 'room:rejoin',
              roomCode: saved.roomCode,
              playerId: saved.playerId,
              reconnectToken: saved.reconnectToken,
            } satisfies ClientToServerEvent)
          );
        }
      }
    };

    ws.onmessage = (msg) => {
      try {
        const event = JSON.parse(msg.data) as ServerToClientEvent;
        if (event.type === 'room:error') {
          setWsError(event.message);
          return;
        }
        if (event.type === 'room:rejoin_failed') {
          clearSavedSession();
          setRoomState(null);
          setPrivateState(null);
          setMyId(null);
          prevPhaseRef.current = null;
          setWsError(event.message);
          return;
        }
        if (event.type === 'voice:signal') {
          voiceSignalHandlerRef.current(event.fromId, event.signal);
          return;
        }
        if (event.type === 'voice:peer_left') {
          voicePeerLeftHandlerRef.current(event.peerId);
          return;
        }
        if (event.type === 'room:state') {
          setWsError(null);
          if (event.reconnectToken) {
            saveSession({
              roomCode: event.state.roomCode,
              playerId: event.myId,
              reconnectToken: event.reconnectToken,
            });
          }
          if (prevPhaseRef.current !== event.state.phase) {
            if (event.state.phase === 'NIGHT_PHASE') sfx.playNightChime();
            else if (event.state.phase === 'MORNING_REPORT') sfx.playMorningBell();
            else if (event.state.phase === 'VOTE_RESULT') sfx.playVoteStamp();
            else if (event.state.phase === 'GAME_OVER') {
              if (event.state.winnerFaction === 'JESTER') sfx.playSillyWin();
              else sfx.playVictory();
            } else if (event.state.phase === 'ROLE_REVEAL') {
              sfx.playCardFlip();
            }
            prevPhaseRef.current = event.state.phase;
          }
          setRoomState(event.state);
          setPrivateState(event.privateState);
          setMyId(event.myId);
        }
      } catch {
        // Ignore malformed message
      }
    };

    ws.onerror = () => {
      const saved = loadSavedSession();
      if (!saved) {
        setWsError('サーバーとの通信に接続できませんでした。ページを再読み込みしてください。');
      }
    };

    ws.onclose = () => {
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
      if (!intentionalLeaveRef.current && loadSavedSession()) {
        setWsError('接続が切れました。自動で再接続しています…');
        if (reconnectTimerRef.current === null) {
          reconnectTimerRef.current = window.setTimeout(() => {
            reconnectTimerRef.current = null;
            connectSocket();
          }, 1500);
        }
      }
    };

    return ws;
  }, [clearReconnectTimer]);

  useEffect(() => {
    connectSocket();
    return () => {
      intentionalLeaveRef.current = true;
      clearReconnectTimer();
      wsRef.current?.close();
    };
  }, [connectSocket, clearReconnectTimer]);

  const sendEvent = useCallback(
    (ev: ClientToServerEvent) => {
      if (ev.type === 'room:create' || ev.type === 'room:join' || ev.type === 'room:rejoin') {
        intentionalLeaveRef.current = false;
      }
      const ws = connectSocket();
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(ev));
      } else {
        pendingEventRef.current = ev;
      }
    },
    [connectSocket]
  );

  const voice = useVoiceChat({ roomState, myId, sendEvent });
  voiceSignalHandlerRef.current = voice.handleVoiceSignal;
  voicePeerLeftHandlerRef.current = voice.handlePeerLeft;

  const handleLeaveRoom = () => {
    intentionalLeaveRef.current = true;
    clearReconnectTimer();
    clearSavedSession();
    pendingEventRef.current = null;
    setShowLeaveConfirm(false);
    voice.leaveVoice();
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'room:leave' } satisfies ClientToServerEvent));
    } else {
      wsRef.current?.close();
      wsRef.current = null;
      connectSocket();
    }
    setRoomState(null);
    setPrivateState(null);
    setMyId(null);
    setWsError(null);
    prevPhaseRef.current = null;
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    sfx.enabled = next;
    setSoundEnabled(next);
    if (next) sfx.playPop();
  };

  const inRoom = Boolean(roomState);
  const inMatch = Boolean(
    roomState && roomState.phase !== 'LOBBY' && roomState.phase !== 'ROLE_SETUP'
  );

  return (
    <div className="min-h-screen felt-table-day text-slate-900">
      <TopNav
        inRoom={inRoom}
        roomCode={roomState?.roomCode}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onOpenRules={() => setShowRulesModal(true)}
        onRequestLeave={() => {
          if (inMatch) setShowLeaveConfirm(true);
          else handleLeaveRoom();
        }}
      />

      {wsError && (
        <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 shadow"
          >
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
            <span>{wsError}</span>
          </div>
        </div>
      )}

      {!inMatch ? (
        <LobbyView
          roomState={roomState}
          myId={myId}
          initialRoomCode={initialRoomCode}
          voice={voice}
          onSendEvent={sendEvent}
          onOpenRules={() => setShowRulesModal(true)}
        />
      ) : (
        roomState &&
        myId && (
          <GameView
            roomState={roomState}
            privateState={privateState}
            myId={myId}
            voice={voice}
            onSendEvent={sendEvent}
            onOpenRules={() => setShowRulesModal(true)}
          />
        )
      )}

      <RulesModal
        open={showRulesModal}
        onClose={() => setShowRulesModal(false)}
        roomSettings={roomState?.settings ?? null}
        playerCount={roomState?.players.length}
      />

      {showLeaveConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl space-y-4">
            <h2 className="font-display text-xl">試合を中断して部屋を出ますか？</h2>
            <p className="text-sm text-slate-600">
              ゲーム中に退出すると、タイトル画面に戻ります。
            </p>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowLeaveConfirm(false)}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-100 cursor-pointer min-h-[44px]"
              >
                続ける
              </button>
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-500 cursor-pointer min-h-[44px]"
              >
                部屋を出る
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
