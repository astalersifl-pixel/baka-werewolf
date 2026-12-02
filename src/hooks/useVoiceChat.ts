import 'webrtc-adapter';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ClientToServerEvent,
  PublicRoomState,
  VoiceSignalPayload,
} from '../shared/feignTypes';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

interface PeerEntry {
  pc: RTCPeerConnection;
  makingOffer: boolean;
  ignoreOffer: boolean;
  audioEl: HTMLAudioElement | null;
  stream: MediaStream | null;
  analyser: AnalyserNode | null;
  source: MediaStreamAudioSourceNode | null;
}

interface UseVoiceChatOptions {
  roomState: PublicRoomState | null;
  myId: string | null;
  sendEvent: (ev: ClientToServerEvent) => void;
}

export interface VoiceChatController {
  voiceJoined: boolean;
  isJoining: boolean;
  manualMuted: boolean;
  effectiveMuted: boolean;
  autoMutedReason: string | null;
  speakerMuted: boolean;
  voiceError: string | null;
  speakingIds: Set<string>;
  peerStates: Record<string, RTCPeerConnectionState>;
  joinVoice: () => Promise<void>;
  leaveVoice: () => void;
  toggleMute: () => void;
  toggleSpeakerMute: () => void;
  handleVoiceSignal: (fromId: string, signal: VoiceSignalPayload) => void;
  handlePeerLeft: (peerId: string) => void;
}

export function useVoiceChat({
  roomState,
  myId,
  sendEvent,
}: UseVoiceChatOptions): VoiceChatController {
  const [voiceJoined, setVoiceJoined] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [manualMuted, setManualMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [speakingIds, setSpeakingIds] = useState<Set<string>>(() => new Set());
  const [peerStates, setPeerStates] = useState<Record<string, RTCPeerConnectionState>>({});

  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, PeerEntry>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const localAnalyserRef = useRef<{
    analyser: AnalyserNode;
    source: MediaStreamAudioSourceNode;
  } | null>(null);
  const voiceJoinedRef = useRef(false);
  const myIdRef = useRef<string | null>(myId);
  const speakerMutedRef = useRef(speakerMuted);
  const effectiveMutedRef = useRef(false);

  voiceJoinedRef.current = voiceJoined;
  myIdRef.current = myId;
  speakerMutedRef.current = speakerMuted;

  const me = roomState?.players.find((p) => p.id === myId) ?? null;

  const isEliminatedInMatch = Boolean(
    voiceJoined &&
      roomState &&
      roomState.phase !== 'LOBBY' &&
      roomState.phase !== 'ROLE_SETUP' &&
      roomState.phase !== 'GAME_OVER' &&
      me &&
      !me.alive
  );

  const autoMutedReason = isEliminatedInMatch
    ? me?.deathReason === 'EXILED'
      ? '追放されたため自動ミュート中'
      : '殺害されたため自動ミュート中'
    : null;

  const effectiveMuted = Boolean(manualMuted || autoMutedReason);
  effectiveMutedRef.current = effectiveMuted;

  const getAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const cleanupPeer = useCallback((peerId: string) => {
    const entry = peersRef.current.get(peerId);
    if (!entry) return;

    try {
      entry.source?.disconnect();
    } catch {
      // ignore
    }
    if (entry.audioEl) {
      entry.audioEl.pause();
      entry.audioEl.srcObject = null;
      entry.audioEl.remove();
    }
    entry.pc.onicecandidate = null;
    entry.pc.ontrack = null;
    entry.pc.onnegotiationneeded = null;
    entry.pc.onconnectionstatechange = null;
    entry.pc.close();

    peersRef.current.delete(peerId);
    pendingIceRef.current.delete(peerId);

    setPeerStates((prev) => {
      if (!(peerId in prev)) return prev;
      const next = { ...prev };
      delete next[peerId];
      return next;
    });
  }, []);

  const createPeerEntry = useCallback(
    (peerId: string): PeerEntry => {
      const existing = peersRef.current.get(peerId);
      if (existing) return existing;

      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      const entry: PeerEntry = {
        pc,
        makingOffer: false,
        ignoreOffer: false,
        audioEl: null,
        stream: null,
        analyser: null,
        source: null,
      };

      const stream = localStreamRef.current;
      if (stream) {
        for (const track of stream.getAudioTracks()) {
          pc.addTrack(track, stream);
        }
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          sendEvent({
            type: 'voice:signal',
            targetId: peerId,
            signal: { kind: 'ice', candidate: ev.candidate.toJSON() },
          });
        }
      };

      pc.onconnectionstatechange = () => {
        const state = pc.connectionState;
        setPeerStates((prev) => ({ ...prev, [peerId]: state }));
        if (state === 'failed') {
          pc.restartIce();
        }
      };

      pc.ontrack = (ev) => {
        const remoteStream = ev.streams[0] ?? new MediaStream([ev.track]);
        entry.stream = remoteStream;

        if (!entry.audioEl) {
          const audio = document.createElement('audio');
          audio.autoplay = true;
          audio.setAttribute('playsinline', 'true');
          audio.style.display = 'none';
          document.body.appendChild(audio);
          entry.audioEl = audio;
        }
        entry.audioEl.srcObject = remoteStream;
        entry.audioEl.muted = speakerMutedRef.current;
        entry.audioEl.play().catch(() => {});

        const ctx = getAudioContext();
        if (ctx && !entry.analyser) {
          try {
            const source = ctx.createMediaStreamSource(remoteStream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            entry.source = source;
            entry.analyser = analyser;
          } catch {
            // AudioContext might be restricted until user interaction
          }
        }
      };

      peersRef.current.set(peerId, entry);
      setPeerStates((prev) => ({ ...prev, [peerId]: pc.connectionState }));
      return entry;
    },
    [getAudioContext, sendEvent]
  );

  const sendOfferToPeer = useCallback(
    async (peerId: string) => {
      const entry = createPeerEntry(peerId);
      if (entry.makingOffer) return;
      try {
        entry.makingOffer = true;
        const offer = await entry.pc.createOffer();
        await entry.pc.setLocalDescription(offer);
        if (entry.pc.localDescription) {
          sendEvent({
            type: 'voice:signal',
            targetId: peerId,
            signal: { kind: 'offer', sdp: entry.pc.localDescription.toJSON() },
          });
        }
      } catch (err) {
        console.error('WebRTC offer error:', err);
      } finally {
        entry.makingOffer = false;
      }
    },
    [createPeerEntry, sendEvent]
  );

  const flushPendingIce = useCallback(async (peerId: string, pc: RTCPeerConnection) => {
    const queued = pendingIceRef.current.get(peerId);
    if (!queued || queued.length === 0 || !pc.remoteDescription) return;
    pendingIceRef.current.delete(peerId);
    for (const cand of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch {
        // Ignore stale candidate
      }
    }
  }, []);

  const handleVoiceSignal = useCallback(
    async (fromId: string, signal: VoiceSignalPayload) => {
      if (!voiceJoinedRef.current) return;
      const currentMyId = myIdRef.current;
      if (!currentMyId) return;

      const entry = createPeerEntry(fromId);
      const pc = entry.pc;
      const polite = currentMyId < fromId;

      try {
        if (signal.kind === 'offer' && signal.sdp) {
          const offerCollision = entry.makingOffer || pc.signalingState !== 'stable';
          entry.ignoreOffer = !polite && offerCollision;
          if (entry.ignoreOffer) return;

          if (offerCollision) {
            await Promise.all([
              pc.setLocalDescription({ type: 'rollback' }),
              pc.setRemoteDescription(new RTCSessionDescription(signal.sdp)),
            ]);
          } else {
            await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
          }
          await flushPendingIce(fromId, pc);

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          if (pc.localDescription) {
            sendEvent({
              type: 'voice:signal',
              targetId: fromId,
              signal: { kind: 'answer', sdp: pc.localDescription.toJSON() },
            });
          }
        } else if (signal.kind === 'answer' && signal.sdp) {
          if (pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
            await flushPendingIce(fromId, pc);
          }
        } else if (signal.kind === 'ice' && signal.candidate) {
          if (pc.remoteDescription && pc.remoteDescription.type) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
            } catch {
              if (!entry.ignoreOffer) {
                // Ignore transient candidate error
              }
            }
          } else {
            const list = pendingIceRef.current.get(fromId) ?? [];
            list.push(signal.candidate);
            pendingIceRef.current.set(fromId, list);
          }
        }
      } catch (err) {
        console.error('WebRTC signal error:', err);
      }
    },
    [createPeerEntry, flushPendingIce, sendEvent]
  );

  const handlePeerLeft = useCallback(
    (peerId: string) => {
      cleanupPeer(peerId);
    },
    [cleanupPeer]
  );

  const leaveVoice = useCallback(() => {
    for (const peerId of Array.from(peersRef.current.keys())) {
      cleanupPeer(peerId);
    }

    if (localAnalyserRef.current) {
      try {
        localAnalyserRef.current.source.disconnect();
      } catch {
        // ignore
      }
      localAnalyserRef.current = null;
    }

    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        track.stop();
      }
      localStreamRef.current = null;
    }

    if (voiceJoinedRef.current) {
      sendEvent({ type: 'voice:state', joined: false, muted: false });
    }

    setVoiceJoined(false);
    setManualMuted(false);
    setSpeakingIds(new Set());
    setPeerStates({});
  }, [cleanupPeer, sendEvent]);

  const joinVoice = useCallback(async () => {
    if (voiceJoinedRef.current || isJoining) return;
    setVoiceError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setVoiceError('このブラウザまたは接続環境ではマイクを利用できません（HTTPSが必要です）。');
      return;
    }

    setIsJoining(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      localStreamRef.current = stream;
      const ctx = getAudioContext();
      if (ctx) {
        try {
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          localAnalyserRef.current = { analyser, source };
        } catch {
          // ignore analyser setup errors
        }
      }

      const initialMuted = Boolean(
        roomState &&
          roomState.phase !== 'LOBBY' &&
          roomState.phase !== 'ROLE_SETUP' &&
          roomState.phase !== 'GAME_OVER' &&
          me &&
          !me.alive
      );

      for (const track of stream.getAudioTracks()) {
        track.enabled = !initialMuted;
      }

      setManualMuted(false);
      setVoiceJoined(true);
      sendEvent({ type: 'voice:state', joined: true, muted: initialMuted });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setVoiceError('マイクの使用が許可されませんでした。ブラウザのマイク権限を確認してください。');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setVoiceError('接続されているマイクが見つかりませんでした。');
      } else {
        setVoiceError('マイクの起動に失敗しました。他のアプリで使用中でないか確認してください。');
      }
    } finally {
      setIsJoining(false);
    }
  }, [getAudioContext, isJoining, me, roomState, sendEvent]);

  const toggleMute = useCallback(() => {
    setManualMuted((prev) => !prev);
  }, []);

  const toggleSpeakerMute = useCallback(() => {
    setSpeakerMuted((prev) => {
      const next = !prev;
      for (const entry of peersRef.current.values()) {
        if (entry.audioEl) {
          entry.audioEl.muted = next;
        }
      }
      return next;
    });
  }, []);

  // Sync local audio track enabled state & server voice:state when effectiveMuted changes
  useEffect(() => {
    if (!voiceJoined) return;
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getAudioTracks()) {
        track.enabled = !effectiveMuted;
      }
    }
    sendEvent({ type: 'voice:state', joined: true, muted: effectiveMuted });
  }, [effectiveMuted, voiceJoined, sendEvent]);

  // Leave voice automatically if room is left
  useEffect(() => {
    if (!roomState && voiceJoinedRef.current) {
      leaveVoice();
    }
  }, [roomState, leaveVoice]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      for (const peerId of Array.from(peersRef.current.keys())) {
        cleanupPeer(peerId);
      }
      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          track.stop();
        }
        localStreamRef.current = null;
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [cleanupPeer]);

  // Mesh sync: initiate offers to peers with higher IDs and clean up disconnected peers
  useEffect(() => {
    if (!voiceJoined || !roomState || !myId) return;

    const activeVoicePeerIds = new Set(
      roomState.players
        .filter((p) => p.id !== myId && !p.isBot && p.connected && p.voiceJoined)
        .map((p) => p.id)
    );

    // Tear down peers that left voice
    for (const existingPeerId of Array.from(peersRef.current.keys())) {
      if (!activeVoicePeerIds.has(existingPeerId)) {
        cleanupPeer(existingPeerId);
      }
    }

    // Initiate connections deterministically when myId < peerId
    for (const peerId of activeVoicePeerIds) {
      if (!peersRef.current.has(peerId) && myId < peerId) {
        sendOfferToPeer(peerId);
      }
    }
  }, [voiceJoined, roomState, myId, cleanupPeer, sendOfferToPeer]);

  // Voice Activity Detection (VAD) loop for crisp speaking indicators
  useEffect(() => {
    if (!voiceJoined) return;

    const sampleBuf = new Uint8Array(128);
    const computeLevel = (analyser: AnalyserNode): number => {
      analyser.getByteTimeDomainData(sampleBuf);
      let sum = 0;
      for (let i = 0; i < sampleBuf.length; i++) {
        const norm = (sampleBuf[i] - 128) / 128;
        sum += norm * norm;
      }
      return Math.sqrt(sum / sampleBuf.length);
    };

    const timer = window.setInterval(() => {
      const nextSpeaking = new Set<string>();
      const currentMyId = myIdRef.current;

      if (currentMyId && !effectiveMutedRef.current && localAnalyserRef.current) {
        if (computeLevel(localAnalyserRef.current.analyser) > 0.025) {
          nextSpeaking.add(currentMyId);
        }
      }

      if (!speakerMutedRef.current) {
        for (const [peerId, entry] of peersRef.current.entries()) {
          if (entry.analyser && computeLevel(entry.analyser) > 0.025) {
            nextSpeaking.add(peerId);
          }
        }
      }

      setSpeakingIds((prev) => {
        if (prev.size === nextSpeaking.size) {
          let same = true;
          for (const id of nextSpeaking) {
            if (!prev.has(id)) {
              same = false;
              break;
            }
          }
          if (same) return prev;
        }
        return nextSpeaking;
      });
    }, 120);

    return () => window.clearInterval(timer);
  }, [voiceJoined]);

  return {
    voiceJoined,
    isJoining,
    manualMuted,
    effectiveMuted,
    autoMutedReason,
    speakerMuted,
    voiceError,
    speakingIds,
    peerStates,
    joinVoice,
    leaveVoice,
    toggleMute,
    toggleSpeakerMute,
    handleVoiceSignal,
    handlePeerLeft,
  };
}
