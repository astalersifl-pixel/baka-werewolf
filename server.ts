import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocket, WebSocketServer } from 'ws';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  ApparentRoleId,
  ChatMessage,
  ClientToServerEvent,
  Faction,
  GameOverRevealItem,
  GamePhase,
  HatId,
  PlayerColorId,
  PrivatePlayerState,
  PublicPlayer,
  PublicRoomState,
  RoomSettings,
  ServerToClientEvent,
  TrueRoleId,
  VoteSummaryItem,
  VoteTallyItem,
} from './src/shared/feignTypes';
import {
  BOT_NAME_POOL,
  DEFAULT_ROLE_COUNTS,
  FEIGN_ROLES,
  INSANE_DISGUISE_POOL,
  PLAYER_COLORS,
} from './src/shared/feignRoles';

let cachedAI: GoogleGenAI | null = null;
function getAI(): GoogleGenAI {
  if (!cachedAI) {
    cachedAI = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAI;
}

interface ServerPlayer {
  id: string;
  reconnectToken: string;
  name: string;
  color: PlayerColorId;
  hat: HatId;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  ws: WebSocket | null;
  disconnectTimer: NodeJS.Timeout | null;
  alive: boolean;
  deathDay?: number;
  deathReason?: 'KILLED' | 'EXILED' | 'BAITED';
  revealedRoleOnDeath?: ApparentRoleId;
  trueRole: TrueRoleId;
  apparentRole: ApparentRoleId;
  nightTargetId: string | null;
  nightLogs: Array<{ day: number; text: string }>;
  voteTargetId: string | 'SKIP' | null;
  readyToSkip: boolean;
  voiceJoined: boolean;
  voiceMuted: boolean;
}

interface Room {
  code: string;
  phase: GamePhase;
  day: number;
  phaseEndsAt: number;
  settings: RoomSettings;
  players: ServerPlayer[];
  messages: ChatMessage[];
  morningEvents: string[];
  voteResults: VoteTallyItem[];
  voteSummary: VoteSummaryItem[];
  exiledPlayerId: string | null;
  winnerFaction: Faction | 'JESTER' | null;
  winnerMessage: string | null;
  gameOverReveal: GameOverRevealItem[] | null;
  aiError: string | null;
  timer: NodeJS.Timeout | null;
  earlyTimer: NodeJS.Timeout | null;
  botChatTimer: NodeJS.Timeout | null;
  cleanupTimer: NodeJS.Timeout | null;
}

const rooms = new Map<string, Room>();
const socketSession = new WeakMap<WebSocket, { roomCode: string; playerId: string }>();

function randomId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 1000; attempt++) {
    const code = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
    if (!rooms.has(code)) return code;
  }
  return String(Math.floor(Math.random() * 1000)).padStart(3, '0');
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function defaultSettings(): RoomSettings {
  return {
    roleCounts: { ...DEFAULT_ROLE_COUNTS },
    nightSeconds: 30,
    discussionSeconds: 90,
    votingSeconds: 30,
    anonymousVoting: false,
  };
}

function toPublicPlayer(p: ServerPlayer, room: Room): PublicPlayer {
  return {
    id: p.id,
    name: p.name,
    color: p.color,
    hat: p.hat,
    isBot: p.isBot,
    isHost: p.isHost,
    connected: p.connected,
    alive: p.alive,
    deathDay: p.deathDay,
    deathReason: p.deathReason,
    revealedRoleOnDeath: p.revealedRoleOnDeath,
    hasActedNight: p.nightTargetId !== null,
    hasVotedDay: room.settings.anonymousVoting ? undefined : p.voteTargetId !== null,
    readyToSkip: p.readyToSkip,
    voiceJoined: p.voiceJoined,
    voiceMuted: p.voiceMuted,
  };
}

function buildPrivateState(room: Room, player: ServerPlayer): PrivatePlayerState | null {
  if (room.phase === 'LOBBY') return null;

  const isImpostor = player.trueRole === 'killer' || player.trueRole === 'framer';
  const impostorTeammates = isImpostor
    ? room.players
        .filter((o) => o.id !== player.id && (o.trueRole === 'killer' || o.trueRole === 'framer'))
        .map((o) => ({ id: o.id, name: o.name }))
    : [];

  return {
    myId: player.id,
    apparentRole: player.apparentRole,
    trueRole: room.phase === 'GAME_OVER' || !player.alive ? player.trueRole : player.apparentRole,
    impostorTeammates,
    nightTargetId: player.nightTargetId,
    myVoteTargetId: player.voteTargetId,
    nightLogs: player.nightLogs,
  };
}

function broadcastRoom(room: Room) {
  const publicState: PublicRoomState = {
    roomCode: room.code,
    phase: room.phase,
    day: room.day,
    phaseEndsAt: room.phaseEndsAt,
    settings: room.settings,
    players: room.players.map((p) => toPublicPlayer(p, room)),
    messages: room.messages,
    morningEvents: room.morningEvents,
    voteResults: room.voteResults,
    voteSummary: room.voteSummary,
    exiledPlayerId: room.exiledPlayerId,
    winnerFaction: room.winnerFaction,
    winnerMessage: room.winnerMessage,
    gameOverReveal: room.gameOverReveal,
    aiError: room.aiError,
  };

  for (const p of room.players) {
    if (p.ws && p.ws.readyState === WebSocket.OPEN) {
      const payload: ServerToClientEvent = {
        type: 'room:state',
        state: publicState,
        privateState: buildPrivateState(room, p),
        myId: p.id,
        reconnectToken: p.reconnectToken,
      };
      p.ws.send(JSON.stringify(payload));
    }
  }
}

function sendError(ws: WebSocket, message: string) {
  if (ws.readyState === WebSocket.OPEN) {
    const payload: ServerToClientEvent = { type: 'room:error', message };
    ws.send(JSON.stringify(payload));
  }
}

function clearRoomTimers(room: Room) {
  if (room.timer) {
    clearTimeout(room.timer);
    room.timer = null;
  }
  if (room.earlyTimer) {
    clearTimeout(room.earlyTimer);
    room.earlyTimer = null;
  }
  if (room.botChatTimer) {
    clearTimeout(room.botChatTimer);
    room.botChatTimer = null;
  }
}

function deleteRoom(room: Room) {
  clearRoomTimers(room);
  if (room.cleanupTimer) {
    clearTimeout(room.cleanupTimer);
    room.cleanupTimer = null;
  }
  for (const p of room.players) {
    if (p.disconnectTimer) {
      clearTimeout(p.disconnectTimer);
      p.disconnectTimer = null;
    }
  }
  rooms.delete(room.code);
}

function assignRoles(room: Room) {
  const count = room.players.length;
  const counts = room.settings.roleCounts;

  const priorityKillers: TrueRoleId[] = [];
  const otherPool: TrueRoleId[] = [];

  (Object.keys(counts) as TrueRoleId[]).forEach((roleId) => {
    const qty = Math.max(0, Math.min(5, Math.floor(counts[roleId] ?? 0)));
    for (let i = 0; i < qty; i++) {
      if ((roleId === 'killer' || roleId === 'serial_killer') && priorityKillers.length === 0) {
        priorityKillers.push(roleId);
      } else {
        otherPool.push(roleId);
      }
    }
  });

  const roles: TrueRoleId[] = [...priorityKillers, ...shuffle(otherPool)].slice(0, count);

  const fallbackInnocents: ApparentRoleId[] = shuffle([
    'investigator',
    'lookout',
    'tracker',
    'doctor',
    'police',
    'trapper',
    'bait',
  ]);
  let fallbackIdx = 0;
  while (roles.length < count) {
    roles.push(fallbackInnocents[fallbackIdx % fallbackInnocents.length]);
    fallbackIdx++;
  }

  const dealt = shuffle(roles);
  room.players.forEach((p, idx) => {
    const trueRole = dealt[idx];
    p.trueRole = trueRole;
    p.apparentRole =
      trueRole === 'insane'
        ? INSANE_DISGUISE_POOL[Math.floor(Math.random() * INSANE_DISGUISE_POOL.length)]
        : trueRole;
    p.alive = true;
    p.deathDay = undefined;
    p.deathReason = undefined;
    p.revealedRoleOnDeath = undefined;
    p.nightTargetId = null;
    p.nightLogs = [];
    p.voteTargetId = null;
    p.readyToSkip = false;
  });
}

function checkWinCondition(room: Room, exiledThisTurn?: ServerPlayer | null): boolean {
  if (exiledThisTurn && exiledThisTurn.trueRole === 'jester') {
    finishGame(
      room,
      'JESTER',
      `道化師「${exiledThisTurn.name}」がまんまと処刑され、単独勝利をさらいました！`
    );
    return true;
  }

  const alive = room.players.filter((p) => p.alive);
  const impostors = alive.filter((p) => p.trueRole === 'killer' || p.trueRole === 'framer');
  const serialKillers = alive.filter((p) => p.trueRole === 'serial_killer');
  const innocents = alive.filter(
    (p) =>
      p.trueRole !== 'killer' &&
      p.trueRole !== 'framer' &&
      p.trueRole !== 'serial_killer'
  );

  // Serial Killer solo win
  if (serialKillers.length > 0 && impostors.length === 0 && alive.length <= 2) {
    finishGame(
      room,
      'NEUTRAL',
      `連続殺人鬼「${serialKillers[0].name}」が村を制圧し、単独勝利を果たしました！`
    );
    return true;
  }

  // Innocent win
  if (impostors.length === 0 && serialKillers.length === 0) {
    finishGame(
      room,
      'INNOCENT',
      'すべての人狼・殺人鬼を追放！無実陣営（とおバカたち）が村を守り抜きました！'
    );
    return true;
  }

  // Impostor win (only if no serial killer remains to contest them)
  if (serialKillers.length === 0 && impostors.length >= innocents.length) {
    finishGame(
      room,
      'IMPOSTOR',
      '人狼陣営が村の過半数を制圧！今夜からこの村は人狼たちのものです！'
    );
    return true;
  }

  return false;
}

function finishGame(
  room: Room,
  winner: Faction | 'JESTER',
  message: string
) {
  clearRoomTimers(room);
  room.phase = 'GAME_OVER';
  room.winnerFaction = winner;
  room.winnerMessage = message;
  room.phaseEndsAt = 0;
  room.gameOverReveal = room.players.map((p) => ({
    id: p.id,
    name: p.name,
    color: p.color,
    hat: p.hat,
    trueRole: p.trueRole,
    apparentRole: p.apparentRole,
    alive: p.alive,
  }));
  broadcastRoom(room);
}

function hasApiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
}

async function runBotNightActions(room: Room) {
  const bots = room.players.filter(
    (p) => p.isBot && p.alive && FEIGN_ROLES[p.apparentRole].canActAtNight
  );
  if (bots.length === 0) return;

  if (!hasApiKey()) {
    room.aiError = 'AIボット用の GEMINI_API_KEY が未設定です（Settings > Secrets で設定してください）。';
    broadcastRoom(room);
    return;
  }

  try {
    const aliveList = room.players.filter((p) => p.alive);
    const prompt = `ここは人狼ゲーム「Feign（おバカ人狼）」の ${room.day}日目の夜です。
各AIボットが今夜どの家（targetId）を訪問するか決めてください。
【生存者】
${aliveList.map((p) => `- id:${p.id} / 名前:${p.name}`).join('\n')}
【行動するボット一覧（各自の自認役職）】
${bots
  .map((b) => {
    const teammates =
      b.trueRole === 'killer' || b.trueRole === 'framer'
        ? room.players
            .filter((o) => o.id !== b.id && (o.trueRole === 'killer' || o.trueRole === 'framer'))
            .map((o) => o.name)
            .join(',')
        : '';
    return `- botId:${b.id} / 名前:${b.name} / 自認役職:${FEIGN_ROLES[b.apparentRole].name}${teammates ? ` / 人狼仲間:${teammates}` : ''}`;
  })
  .join('\n')}

ルール:
- 殺し屋は人狼仲間以外の生存者を狙うこと。
- 医者・罠師以外の役職は基本的に自分以外の家を選ぶこと。`;

    const response = await getAI().models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            actions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  botId: { type: Type.STRING },
                  targetId: { type: Type.STRING },
                },
                required: ['botId', 'targetId'],
              },
            },
          },
          required: ['actions'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{"actions":[]}').trim()) as {
      actions?: Array<{ botId: string; targetId: string }>;
    };

    const actionMap = new Map<string, string>();
    for (const a of parsed.actions ?? []) {
      actionMap.set(a.botId, a.targetId);
    }

    for (const bot of bots) {
      if (room.phase !== 'NIGHT_PHASE') return;
      const roleMeta = FEIGN_ROLES[bot.apparentRole];
      const candidates = aliveList.filter((p) => {
        if (!roleMeta.canSelfTarget && p.id === bot.id) return false;
        if (
          (bot.trueRole === 'killer' || bot.trueRole === 'framer') &&
          (p.trueRole === 'killer' || p.trueRole === 'framer')
        ) {
          return false;
        }
        return true;
      });
      const picked = actionMap.get(bot.id);
      const valid = candidates.find((c) => c.id === picked) ?? candidates[Math.floor(Math.random() * candidates.length)];
      bot.nightTargetId = valid ? valid.id : null;
    }

    room.aiError = null;
    broadcastRoom(room);
    maybeAdvanceNightEarly(room);
  } catch (err) {
    console.error('Bot night error:', err);
    room.aiError = err instanceof Error ? err.message : 'AIボットの夜行動生成に失敗しました。';
    broadcastRoom(room);
  }
}

async function runBotDiscussionBurst(room: Room, recentHumanMessage?: string) {
  const aliveBots = room.players.filter((p) => p.isBot && p.alive);
  if (aliveBots.length === 0 || room.phase !== 'DAY_DISCUSSION') return;

  if (!hasApiKey()) {
    room.aiError = 'AIボット用の GEMINI_API_KEY が未設定です（Settings > Secrets で設定してください）。';
    broadcastRoom(room);
    return;
  }

  try {
    const pickCount = Math.min(2, aliveBots.length);
    const chosenBots = shuffle(aliveBots).slice(0, pickCount);
    const recentChat = room.messages
      .slice(-10)
      .map((m) => `${m.senderName}: ${m.text}`)
      .join('\n');

    const prompt = `人狼ゲーム「Feign（おバカ人狼）」の ${room.day}日目の昼議論です。
選ばれたAIボットがチャットで発言します。
※重要ルール: 各ボットは「自分が本当はおバカかもしれない」とは絶対に知りません。自分が受け取った夜の結果ログ（実はデタラメでも！）を本気で信じて報告・推理します！

【生存者】
${room.players.filter((p) => p.alive).map((p) => `${p.name}(色:${PLAYER_COLORS[p.color].label})`).join('、')}

【今朝のニュース】
${room.morningEvents.join(' / ') || '平和な朝でした'}

【発言するボットたちの秘密情報】
${chosenBots
  .map((b) => {
    const logs = b.nightLogs.map((l) => `${l.day}日目夜:${l.text}`).join(' | ') || 'まだ情報なし';
    const isImp = b.trueRole === 'killer' || b.trueRole === 'framer';
    const roleDesc = FEIGN_ROLES[b.apparentRole].name;
    return `- id:${b.id} / 名前:${b.name} / 自認役職:${roleDesc}${isImp ? '（実は人狼陣営なのでバレないよう別の無実役職を騙ること）' : ''} / 夜ログ:${logs}`;
  })
  .join('\n')}

【直近チャット】
${recentChat || '（議論スタート直後）'}
${recentHumanMessage ? `【直前の人間プレイヤーの発言】\n${recentHumanMessage}` : ''}

各ボットにつき1文〜2文（25〜65文字）の自然な日本語チャットを作ってください。役職COや夜の結果報告、怪しい人の指摘など、Feignらしい議論をさせてください。`;

    const response = await getAI().models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            speeches: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  botId: { type: Type.STRING },
                  text: { type: Type.STRING },
                },
                required: ['botId', 'text'],
              },
            },
          },
          required: ['speeches'],
        },
      },
    });

    if (room.phase !== 'DAY_DISCUSSION') return;

    const parsed = JSON.parse((response.text ?? '{"speeches":[]}').trim()) as {
      speeches?: Array<{ botId: string; text: string }>;
    };

    for (const s of parsed.speeches ?? []) {
      const bot = chosenBots.find((b) => b.id === s.botId);
      if (bot && s.text.trim()) {
        room.messages.push({
          id: randomId('msg'),
          day: room.day,
          senderId: bot.id,
          senderName: bot.name,
          senderColor: bot.color,
          text: s.text.trim(),
          timestamp: Date.now(),
        });
      }
    }

    room.aiError = null;
    broadcastRoom(room);
  } catch (err) {
    console.error('Bot discussion error:', err);
    room.aiError = err instanceof Error ? err.message : 'AIボットの発言生成に失敗しました。';
    broadcastRoom(room);
  }
}

async function runBotVotes(room: Room) {
  const aliveBots = room.players.filter((p) => p.isBot && p.alive);
  if (aliveBots.length === 0) return;

  if (!hasApiKey()) {
    room.aiError = 'AIボット用の GEMINI_API_KEY が未設定です（Settings > Secrets で設定してください）。';
    broadcastRoom(room);
    return;
  }

  try {
    const alive = room.players.filter((p) => p.alive);
    const recentChat = room.messages
      .slice(-14)
      .map((m) => `${m.senderName}: ${m.text}`)
      .join('\n');

    const prompt = `Feign（おバカ人狼）の投票フェーズ（${room.day}日目）です。
生存している各AIボットの投票先（生存者id、または "SKIP"）を決めてください。
【生存者】
${alive.map((p) => `- id:${p.id} / 名前:${p.name}`).join('\n')}
【ボット情報】
${aliveBots
  .map((b) => `- botId:${b.id} / 名前:${b.name} / 真役職:${FEIGN_ROLES[b.trueRole].name} / 夜ログ:${b.nightLogs.map((l) => l.text).join('/')}`)
  .join('\n')}
【議論ログ】
${recentChat}

人狼は仲間に入れず怪しい村人かSKIPへ。道化師は目立たないか適当に投票。村人系は議論で怪しまれた相手か情報不足ならSKIPへ投票してください。`;

    const response = await getAI().models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            votes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  botId: { type: Type.STRING },
                  targetId: { type: Type.STRING },
                },
                required: ['botId', 'targetId'],
              },
            },
          },
          required: ['votes'],
        },
      },
    });

    if (room.phase !== 'DAY_VOTING') return;

    const parsed = JSON.parse((response.text ?? '{"votes":[]}').trim()) as {
      votes?: Array<{ botId: string; targetId: string }>;
    };
    const voteMap = new Map<string, string>();
    for (const v of parsed.votes ?? []) {
      voteMap.set(v.botId, v.targetId);
    }

    for (const bot of aliveBots) {
      const picked = voteMap.get(bot.id);
      if (picked === 'SKIP') {
        bot.voteTargetId = 'SKIP';
      } else {
        const validTarget = alive.find((p) => p.id === picked && p.id !== bot.id);
        bot.voteTargetId = validTarget ? validTarget.id : 'SKIP';
      }
    }

    room.aiError = null;
    broadcastRoom(room);
    maybeAdvanceVotingEarly(room);
  } catch (err) {
    console.error('Bot vote error:', err);
    room.aiError = err instanceof Error ? err.message : 'AIボットの投票生成に失敗しました。';
    broadcastRoom(room);
  }
}

function enterPhase(room: Room, phase: GamePhase) {
  clearRoomTimers(room);
  room.phase = phase;

  if (phase === 'ROLE_REVEAL') {
    for (const p of room.players) {
      p.readyToSkip = false;
    }
    room.phaseEndsAt = 0;
    broadcastRoom(room);
    return;
  }

  if (phase === 'NIGHT_PHASE') {
    for (const p of room.players) {
      p.nightTargetId = null;
      p.readyToSkip = false;
    }
    const ms = room.settings.nightSeconds > 0 ? room.settings.nightSeconds * 1000 : 0;
    room.phaseEndsAt = ms > 0 ? Date.now() + ms : 0;
    broadcastRoom(room);
    runBotNightActions(room);
    maybeAdvanceNightEarly(room);
    if (ms > 0) {
      room.timer = setTimeout(() => resolveNight(room), ms);
    }
    return;
  }

  if (phase === 'MORNING_REPORT') {
    room.phaseEndsAt = Date.now() + 7000;
    broadcastRoom(room);
    room.timer = setTimeout(() => enterPhase(room, 'DAY_DISCUSSION'), 7000);
    return;
  }

  if (phase === 'DAY_DISCUSSION') {
    for (const p of room.players) {
      p.readyToSkip = false;
    }
    const ms = room.settings.discussionSeconds > 0 ? room.settings.discussionSeconds * 1000 : 0;
    room.phaseEndsAt = ms > 0 ? Date.now() + ms : 0;
    room.messages.push({
      id: randomId('sys'),
      day: room.day,
      senderId: 'system',
      senderName: '村内放送',
      isSystem: true,
      text: `${room.day}日目の昼議論がスタート！夜の結果を共有して、人狼とおバカを見抜こう！`,
      timestamp: Date.now(),
    });
    broadcastRoom(room);

    // Trigger initial bot banter
    room.botChatTimer = setTimeout(() => {
      runBotDiscussionBurst(room);
    }, 1200);

    if (ms > 0) {
      room.timer = setTimeout(() => enterPhase(room, 'DAY_VOTING'), ms);
    }
    return;
  }

  if (phase === 'DAY_VOTING') {
    for (const p of room.players) {
      p.voteTargetId = null;
    }
    const ms = room.settings.votingSeconds > 0 ? room.settings.votingSeconds * 1000 : 0;
    room.phaseEndsAt = ms > 0 ? Date.now() + ms : 0;
    broadcastRoom(room);
    runBotVotes(room);
    if (ms > 0) {
      room.timer = setTimeout(() => resolveDayVoting(room), ms);
    }
    return;
  }

  if (phase === 'VOTE_RESULT') {
    room.phaseEndsAt = Date.now() + 6000;
    broadcastRoom(room);
    room.timer = setTimeout(() => {
      const exiled = room.exiledPlayerId
        ? room.players.find((p) => p.id === room.exiledPlayerId) ?? null
        : null;
      if (checkWinCondition(room, exiled)) return;
      room.day += 1;
      enterPhase(room, 'NIGHT_PHASE');
    }, 6000);
  }
}

function maybeAdvanceNightEarly(room: Room) {
  if (room.phase !== 'NIGHT_PHASE') return;
  const actingAlive = room.players.filter(
    (p) => p.alive && FEIGN_ROLES[p.apparentRole].canActAtNight
  );
  const ready = actingAlive.every((p) => p.nightTargetId !== null);
  if (ready) {
    if (!room.earlyTimer) {
      const delay = actingAlive.length === 0 ? 1500 : 900;
      room.earlyTimer = setTimeout(() => {
        room.earlyTimer = null;
        if (room.phase !== 'NIGHT_PHASE') return;
        const stillActing = room.players.filter(
          (p) => p.alive && FEIGN_ROLES[p.apparentRole].canActAtNight
        );
        if (stillActing.every((p) => p.nightTargetId !== null)) {
          resolveNight(room);
        }
      }, delay);
    }
  } else if (room.earlyTimer) {
    clearTimeout(room.earlyTimer);
    room.earlyTimer = null;
  }
}

function maybeAdvanceVotingEarly(room: Room) {
  if (room.phase !== 'DAY_VOTING') return;
  const alive = room.players.filter((p) => p.alive);
  const ready = alive.every((p) => p.voteTargetId !== null);
  if (ready) {
    if (!room.earlyTimer) {
      room.earlyTimer = setTimeout(() => {
        room.earlyTimer = null;
        if (room.phase !== 'DAY_VOTING') return;
        const stillAlive = room.players.filter((p) => p.alive);
        if (stillAlive.every((p) => p.voteTargetId !== null)) {
          resolveDayVoting(room);
        }
      }, 800);
    }
  } else if (room.earlyTimer) {
    clearTimeout(room.earlyTimer);
    room.earlyTimer = null;
  }
}

function resolveNight(room: Room) {
  if (room.phase !== 'NIGHT_PHASE') return;
  clearRoomTimers(room);

  const alive = room.players.filter((p) => p.alive);
  const blockedIds = new Set<string>();
  const framedIds = new Set<string>();
  const healedIds = new Set<string>();
  const trappedVisitors = new Map<string, string[]>(); // trapperId -> visitorNames

  // 1. Real Police blocks
  for (const p of alive) {
    if (p.trueRole === 'police' && p.nightTargetId) {
      blockedIds.add(p.nightTargetId);
    }
  }

  // 2. Real Trappers catch visitors to trapHouse
  const trapHouseMap = new Map<string, ServerPlayer[]>(); // houseId -> trappers
  for (const p of alive) {
    if (p.trueRole === 'trapper' && !blockedIds.has(p.id) && p.nightTargetId) {
      const arr = trapHouseMap.get(p.nightTargetId) ?? [];
      arr.push(p);
      trapHouseMap.set(p.nightTargetId, arr);
    }
  }
  for (const visitor of alive) {
    if (!visitor.nightTargetId || visitor.trueRole === 'trapper') continue;
    const trappers = trapHouseMap.get(visitor.nightTargetId);
    if (trappers && trappers.length > 0) {
      blockedIds.add(visitor.id);
      for (const tr of trappers) {
        const list = trappedVisitors.get(tr.id) ?? [];
        list.push(visitor.name);
        trappedVisitors.set(tr.id, list);
      }
    }
  }

  // 3. Real Framer frames target
  for (const p of alive) {
    if (p.trueRole === 'framer' && !blockedIds.has(p.id) && p.nightTargetId) {
      framedIds.add(p.nightTargetId);
    }
  }

  // 4. Real Doctor heals target
  for (const p of alive) {
    if (p.trueRole === 'doctor' && !blockedIds.has(p.id) && p.nightTargetId) {
      healedIds.add(p.nightTargetId);
    }
  }

  // 5. Real Killers & Serial Killers
  const morningNews: string[] = [];
  const deadTonight = new Set<string>();

  for (const attacker of alive) {
    if (
      (attacker.trueRole !== 'killer' && attacker.trueRole !== 'serial_killer') ||
      blockedIds.has(attacker.id) ||
      !attacker.nightTargetId
    ) {
      continue;
    }

    const victim = alive.find((v) => v.id === attacker.nightTargetId);
    if (!victim) continue;

    if (victim.trueRole === 'bait') {
      // Bait counter-kills attacker!
      deadTonight.add(attacker.id);
      attacker.deathReason = 'BAITED';
      morningNews.push(
        `${attacker.name} はベイトの罠に飛び込んでしまい、返り討ちで退場した！（正体：${FEIGN_ROLES[attacker.trueRole].name}）`
      );
      continue;
    }

    if (healedIds.has(victim.id)) {
      morningNews.push('昨夜、誰かが襲撃されたが、医者の緊急治療により一命を取り留めた！');
      continue;
    }

    if (!deadTonight.has(victim.id)) {
      deadTonight.add(victim.id);
      victim.deathReason = 'KILLED';
      const roleLabel =
        victim.trueRole === 'insane'
          ? `おバカ（自称：${FEIGN_ROLES[victim.apparentRole].name}）`
          : FEIGN_ROLES[victim.trueRole].name;
      morningNews.push(`昨夜、${victim.name} が無残に倒れていた…（正体：${roleLabel}）`);
    }
  }

  if (morningNews.length === 0) {
    morningNews.push('昨夜は誰も倒れることなく、静かな朝を迎えた。');
  }

  // Apply deaths
  for (const p of room.players) {
    if (deadTonight.has(p.id)) {
      p.alive = false;
      p.deathDay = room.day;
      p.revealedRoleOnDeath = p.apparentRole;
    }
  }

  // Promote Framer -> Killer if all Killers are dead
  const aliveKillers = room.players.filter((p) => p.alive && p.trueRole === 'killer');
  if (aliveKillers.length === 0) {
    const aliveFramer = room.players.find((p) => p.alive && p.trueRole === 'framer');
    if (aliveFramer) {
      aliveFramer.trueRole = 'killer';
      aliveFramer.apparentRole = 'killer';
      aliveFramer.nightLogs.push({
        day: room.day,
        text: '仲間の殺し屋がいなくなったため、あなたが新たな「殺し屋」に昇格しました！',
      });
    }
  }

  // 6. Generate Night Logs for everyone
  const poolSet = new Set<TrueRoleId>();
  (Object.keys(room.settings.roleCounts) as TrueRoleId[]).forEach((roleId) => {
    if ((room.settings.roleCounts[roleId] ?? 0) > 0) {
      poolSet.add(roleId);
    }
  });
  for (const pl of room.players) {
    poolSet.add(pl.trueRole);
  }
  const poolRoles = Array.from(poolSet);
  const safePool: TrueRoleId[] =
    poolRoles.length >= 2 ? poolRoles : ['investigator', 'killer'];

  for (const p of alive) {
    if (deadTonight.has(p.id)) continue;

    if (blockedIds.has(p.id)) {
      p.nightLogs.push({
        day: room.day,
        text: '今夜は警察の職務質問または罠に足止めされ、行動できませんでした…',
      });
      continue;
    }

    if (p.trueRole === 'insane') {
      // INSANE LOGIC: Plausible-looking bogus results based on apparentRole!
      const target = alive.find((t) => t.id === p.nightTargetId);
      const targetName = target?.name ?? '誰か';

      if (p.apparentRole === 'investigator') {
        const fakePair = shuffle(safePool).slice(0, 2);
        p.nightLogs.push({
          day: room.day,
          text: `${targetName} の調査結果：【${FEIGN_ROLES[fakePair[0]].name}】または【${FEIGN_ROLES[fakePair[1]].name}】`,
        });
      } else if (p.apparentRole === 'lookout') {
        const fakePool = shuffle(alive.filter((o) => o.id !== p.id));
        const fakeCount = Math.floor(Math.random() * 2); // 0 or 1
        const fakeVisitors = fakePool.slice(0, fakeCount).map((x) => x.name);
        p.nightLogs.push({
          day: room.day,
          text:
            fakeVisitors.length > 0
              ? `${targetName} の家への訪問者：${fakeVisitors.join('、')}`
              : `${targetName} の家には誰も来ませんでした。`,
        });
      } else if (p.apparentRole === 'tracker') {
        const fakeDest = shuffle(alive.filter((o) => o.id !== target?.id))[0];
        p.nightLogs.push({
          day: room.day,
          text:
            Math.random() < 0.7 && fakeDest
              ? `${targetName} は今夜「${fakeDest.name}」の家を訪問しました。`
              : `${targetName} は今夜どこにも出かけませんでした。`,
        });
      } else if (p.apparentRole === 'doctor') {
        p.nightLogs.push({
          day: room.day,
          text: `${targetName} の家の前で一晩中見張りました。`,
        });
      } else if (p.apparentRole === 'police') {
        p.nightLogs.push({
          day: room.day,
          text: `${targetName} に職務質問を行いました。`,
        });
      } else if (p.apparentRole === 'trapper') {
        p.nightLogs.push({
          day: room.day,
          text: `${targetName} の家に仕掛けた罠には誰もかかりませんでした。`,
        });
      }
      continue;
    }

    // REAL ROLE LOGS
    if (p.trueRole === 'investigator' && p.nightTargetId) {
      const target = room.players.find((t) => t.id === p.nightTargetId);
      if (target) {
        const framedRole: TrueRoleId = safePool.includes('killer')
          ? 'killer'
          : safePool.find((r) => FEIGN_ROLES[r].faction === 'IMPOSTOR') ?? 'killer';
        const realRole: TrueRoleId = framedIds.has(target.id) ? framedRole : target.trueRole;
        const decoyCandidates = shuffle(safePool.filter((r) => r !== realRole));
        const decoyRole =
          decoyCandidates[0] ?? (realRole === 'killer' ? 'investigator' : 'killer');
        const pair = shuffle([realRole, decoyRole]);
        p.nightLogs.push({
          day: room.day,
          text: `${target.name} の調査結果：【${FEIGN_ROLES[pair[0]].name}】または【${FEIGN_ROLES[pair[1]].name}】`,
        });
      }
    } else if (p.trueRole === 'lookout' && p.nightTargetId) {
      const watched = room.players.find((t) => t.id === p.nightTargetId);
      const visitors = alive
        .filter((v) => v.id !== p.id && v.nightTargetId === p.nightTargetId)
        .map((v) => v.name);
      p.nightLogs.push({
        day: room.day,
        text:
          visitors.length > 0
            ? `${watched?.name ?? ''} の家への訪問者：${visitors.join('、')}`
            : `${watched?.name ?? ''} の家には今夜誰も来ませんでした。`,
      });
    } else if (p.trueRole === 'tracker' && p.nightTargetId) {
      const followed = alive.find((t) => t.id === p.nightTargetId);
      const dest = followed?.nightTargetId
        ? room.players.find((t) => t.id === followed.nightTargetId)
        : null;
      p.nightLogs.push({
        day: room.day,
        text: dest
          ? `${followed?.name ?? ''} は今夜「${dest.name}」の家を訪問しました。`
          : `${followed?.name ?? ''} は今夜どこにも出かけませんでした。`,
      });
    } else if (p.trueRole === 'doctor' && p.nightTargetId) {
      const patient = room.players.find((t) => t.id === p.nightTargetId);
      p.nightLogs.push({
        day: room.day,
        text: `${patient?.name ?? ''} の家を治療のため見守りました。`,
      });
    } else if (p.trueRole === 'police' && p.nightTargetId) {
      const suspect = room.players.find((t) => t.id === p.nightTargetId);
      p.nightLogs.push({
        day: room.day,
        text: `${suspect?.name ?? ''} に職務質問し、今夜の行動を止めました。`,
      });
    } else if (p.trueRole === 'trapper' && p.nightTargetId) {
      const caught = trappedVisitors.get(p.id) ?? [];
      p.nightLogs.push({
        day: room.day,
        text:
          caught.length > 0
            ? `罠が発動！「${caught.join('、')}」を足止めしました！`
            : '仕掛けた罠には誰も引っかかりませんでした。',
      });
    }
  }

  room.morningEvents = morningNews;
  room.exiledPlayerId = null;

  if (checkWinCondition(room, null)) return;
  enterPhase(room, 'MORNING_REPORT');
}

function resolveDayVoting(room: Room) {
  if (room.phase !== 'DAY_VOTING') return;
  clearRoomTimers(room);

  const alive = room.players.filter((p) => p.alive);
  const tally = new Map<string, number>();
  const records: VoteTallyItem[] = [];

  for (const voter of alive) {
    const targetId = voter.voteTargetId ?? 'SKIP';
    tally.set(targetId, (tally.get(targetId) ?? 0) + 1);
    const targetName =
      targetId === 'SKIP'
        ? 'スキップ'
        : room.players.find((p) => p.id === targetId)?.name ?? '不明';
    records.push({
      voterId: voter.id,
      voterName: voter.name,
      targetId,
      targetName,
    });
  }

  let topVotes = 0;
  for (const count of tally.values()) {
    if (count > topVotes) topVotes = count;
  }

  const winners = Array.from(tally.entries())
    .filter(([, count]) => count === topVotes)
    .map(([id]) => id);

  let exiled: ServerPlayer | null = null;
  if (winners.length === 1 && winners[0] !== 'SKIP') {
    exiled = room.players.find((p) => p.id === winners[0]) ?? null;
    if (exiled) {
      exiled.alive = false;
      exiled.deathDay = room.day;
      exiled.deathReason = 'EXILED';
      exiled.revealedRoleOnDeath = exiled.apparentRole;
    }
  }

  const summary: VoteSummaryItem[] = Array.from(tally.entries())
    .map(([targetId, count]) => ({
      targetId,
      targetName:
        targetId === 'SKIP'
          ? 'スキップ'
          : room.players.find((p) => p.id === targetId)?.name ?? '不明',
      count,
    }))
    .sort((a, b) => b.count - a.count);

  room.voteSummary = summary;
  room.voteResults = room.settings.anonymousVoting ? [] : records;
  room.exiledPlayerId = exiled ? exiled.id : null;
  enterPhase(room, 'VOTE_RESULT');
}

const app = express();
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    let event: ClientToServerEvent;
    try {
      event = JSON.parse(raw.toString()) as ClientToServerEvent;
    } catch {
      sendError(ws, '不正なデータ形式です。');
      return;
    }

    if (event.type === 'room:create') {
      const code = generateRoomCode();
      const playerId = randomId('p');
      const player: ServerPlayer = {
        id: playerId,
        reconnectToken: randomId('tok'),
        name: event.name.trim().slice(0, 12) || 'ホスト',
        color: event.color,
        hat: event.hat,
        isBot: false,
        isHost: true,
        connected: true,
        ws,
        disconnectTimer: null,
        alive: true,
        trueRole: 'investigator',
        apparentRole: 'investigator',
        nightTargetId: null,
        nightLogs: [],
        voteTargetId: null,
        readyToSkip: false,
        voiceJoined: false,
        voiceMuted: false,
      };
      const room: Room = {
        code,
        phase: 'LOBBY',
        day: 1,
        phaseEndsAt: 0,
        settings: defaultSettings(),
        players: [player],
        messages: [],
        morningEvents: [],
        voteResults: [],
        voteSummary: [],
        exiledPlayerId: null,
        winnerFaction: null,
        winnerMessage: null,
        gameOverReveal: null,
        aiError: null,
        timer: null,
        earlyTimer: null,
        botChatTimer: null,
        cleanupTimer: null,
      };
      rooms.set(code, room);
      socketSession.set(ws, { roomCode: code, playerId });
      broadcastRoom(room);
      return;
    }

    if (event.type === 'room:rejoin') {
      const code = event.roomCode
        .replace(/[０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0))
        .replace(/\D/g, '')
        .slice(0, 3);
      const room = rooms.get(code);
      const player = room?.players.find(
        (p) => !p.isBot && p.id === event.playerId && p.reconnectToken === event.reconnectToken
      );
      if (!room || !player) {
        if (ws.readyState === WebSocket.OPEN) {
          const failPayload: ServerToClientEvent = {
            type: 'room:rejoin_failed',
            message: '部屋が終了したため再接続できませんでした。',
          };
          ws.send(JSON.stringify(failPayload));
        }
        return;
      }

      if (room.cleanupTimer) {
        clearTimeout(room.cleanupTimer);
        room.cleanupTimer = null;
      }
      if (player.disconnectTimer) {
        clearTimeout(player.disconnectTimer);
        player.disconnectTimer = null;
      }
      player.ws = ws;
      player.connected = true;
      player.voiceJoined = false;
      player.voiceMuted = false;
      socketSession.set(ws, { roomCode: room.code, playerId: player.id });
      broadcastRoom(room);
      return;
    }

    if (event.type === 'room:join') {
      const code = event.roomCode
        .replace(/[０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0))
        .replace(/\D/g, '')
        .slice(0, 3);
      const room = rooms.get(code);
      if (!room) {
        sendError(ws, `部屋コード「${code}」が見つかりません。`);
        return;
      }

      const trimmedName = event.name.trim().slice(0, 12);
      const disconnectedMatch = trimmedName
        ? room.players.find((p) => !p.isBot && !p.connected && p.name === trimmedName)
        : undefined;

      if (disconnectedMatch) {
        if (room.cleanupTimer) {
          clearTimeout(room.cleanupTimer);
          room.cleanupTimer = null;
        }
        if (disconnectedMatch.disconnectTimer) {
          clearTimeout(disconnectedMatch.disconnectTimer);
          disconnectedMatch.disconnectTimer = null;
        }
        disconnectedMatch.ws = ws;
        disconnectedMatch.connected = true;
        disconnectedMatch.voiceJoined = false;
        disconnectedMatch.voiceMuted = false;
        socketSession.set(ws, { roomCode: code, playerId: disconnectedMatch.id });
        broadcastRoom(room);
        return;
      }

      if (room.phase !== 'LOBBY') {
        const hasDisconnected = room.players.some((p) => !p.isBot && !p.connected);
        sendError(
          ws,
          hasDisconnected
            ? 'この部屋は進行中です。再入室する場合は切断前と同じプレイヤー名を入力してください。'
            : 'この部屋はすでにゲーム進行中です。'
        );
        return;
      }
      if (room.players.length >= 10) {
        sendError(ws, 'この部屋は満員（10人）です。');
        return;
      }

      const usedColors = new Set(room.players.map((p) => p.color));
      const freeColor =
        (Object.keys(PLAYER_COLORS) as PlayerColorId[]).find((c) => !usedColors.has(c)) ??
        event.color;

      const playerId = randomId('p');
      const player: ServerPlayer = {
        id: playerId,
        reconnectToken: randomId('tok'),
        name: trimmedName || `村人${room.players.length + 1}`,
        color: usedColors.has(event.color) ? freeColor : event.color,
        hat: event.hat,
        isBot: false,
        isHost: false,
        connected: true,
        ws,
        disconnectTimer: null,
        alive: true,
        trueRole: 'investigator',
        apparentRole: 'investigator',
        nightTargetId: null,
        nightLogs: [],
        voteTargetId: null,
        readyToSkip: false,
        voiceJoined: false,
        voiceMuted: false,
      };
      room.players.push(player);
      socketSession.set(ws, { roomCode: code, playerId });
      broadcastRoom(room);
      return;
    }

    const session = socketSession.get(ws);
    if (!session) {
      sendError(ws, '部屋に接続されていません。');
      return;
    }
    const room = rooms.get(session.roomCode);
    if (!room) {
      sendError(ws, '部屋が存在しません。');
      return;
    }
    const actor = room.players.find((p) => p.id === session.playerId);
    if (!actor) return;

    switch (event.type) {
      case 'lobby:update_profile': {
        if (room.phase !== 'LOBBY') return;
        const colorTaken = room.players.some((p) => p.id !== actor.id && p.color === event.color);
        if (!colorTaken) actor.color = event.color;
        actor.hat = event.hat;
        if (event.name && event.name.trim()) {
          actor.name = event.name.trim().slice(0, 12);
        }
        broadcastRoom(room);
        break;
      }

      case 'lobby:update_settings': {
        if (!actor.isHost || room.phase !== 'LOBBY') return;
        room.settings = {
          ...room.settings,
          ...event.settings,
          roleCounts: event.settings.roleCounts
            ? { ...room.settings.roleCounts, ...event.settings.roleCounts }
            : room.settings.roleCounts,
        };
        broadcastRoom(room);
        break;
      }

      case 'lobby:add_bot': {
        if (!actor.isHost || room.phase !== 'LOBBY') return;
        if (room.players.length >= 10) {
          sendError(ws, '最大人数（10人）に達しています。');
          return;
        }
        const usedColors = new Set(room.players.map((p) => p.color));
        const usedNames = new Set(room.players.map((p) => p.name));
        const freeColor =
          (Object.keys(PLAYER_COLORS) as PlayerColorId[]).find((c) => !usedColors.has(c)) ?? 'red';
        const botName =
          BOT_NAME_POOL.find((n) => !usedNames.has(n)) ?? `ボット${room.players.length + 1}`;
        const hats: HatId[] = ['none', 'detective', 'cat', 'propeller', 'glasses', 'beret', 'leaf'];
        const bot: ServerPlayer = {
          id: randomId('bot'),
          reconnectToken: '',
          name: botName,
          color: freeColor,
          hat: hats[Math.floor(Math.random() * hats.length)],
          isBot: true,
          isHost: false,
          connected: true,
          ws: null,
          disconnectTimer: null,
          alive: true,
          trueRole: 'investigator',
          apparentRole: 'investigator',
          nightTargetId: null,
          nightLogs: [],
          voteTargetId: null,
          readyToSkip: false,
          voiceJoined: false,
          voiceMuted: false,
        };
        room.players.push(bot);
        broadcastRoom(room);
        break;
      }

      case 'lobby:remove_bot': {
        if (!actor.isHost || room.phase !== 'LOBBY') return;
        room.players = room.players.filter((p) => !(p.id === event.botId && p.isBot));
        broadcastRoom(room);
        break;
      }

      case 'game:start': {
        if (!actor.isHost || room.phase !== 'LOBBY') return;
        if (room.players.length < 4) {
          sendError(ws, '最低4人必要です（「AIボットを追加」で人数を増やせます）。');
          return;
        }
        const killerTotal =
          (room.settings.roleCounts.killer ?? 0) + (room.settings.roleCounts.serial_killer ?? 0);
        if (killerTotal < 1) {
          sendError(ws, '「殺し屋」または「連続殺人鬼」を最低1枠設定してください。');
          return;
        }
        for (const p of room.players) {
          if (p.disconnectTimer) {
            clearTimeout(p.disconnectTimer);
            p.disconnectTimer = null;
          }
        }
        room.day = 1;
        room.messages = [];
        room.morningEvents = [];
        room.voteResults = [];
        room.voteSummary = [];
        room.exiledPlayerId = null;
        room.winnerFaction = null;
        room.winnerMessage = null;
        room.gameOverReveal = null;
        room.aiError = null;
        assignRoles(room);
        enterPhase(room, 'ROLE_REVEAL');
        break;
      }

      case 'game:ready_role_reveal': {
        if (room.phase !== 'ROLE_REVEAL') return;
        actor.readyToSkip = !actor.readyToSkip;
        const connectedHumans = room.players.filter((p) => !p.isBot && p.connected);
        broadcastRoom(room);
        if (connectedHumans.length > 0 && connectedHumans.every((p) => p.readyToSkip)) {
          enterPhase(room, 'NIGHT_PHASE');
        }
        break;
      }

      case 'game:force_next_phase': {
        if (!actor.isHost) return;
        if (room.phase === 'ROLE_REVEAL') {
          enterPhase(room, 'NIGHT_PHASE');
        } else if (room.phase === 'NIGHT_PHASE') {
          resolveNight(room);
        } else if (room.phase === 'DAY_DISCUSSION') {
          enterPhase(room, 'DAY_VOTING');
        } else if (room.phase === 'DAY_VOTING') {
          resolveDayVoting(room);
        }
        break;
      }

      case 'game:night_action': {
        if (room.phase !== 'NIGHT_PHASE' || !actor.alive) return;
        const roleMeta = FEIGN_ROLES[actor.apparentRole];
        if (!roleMeta.canActAtNight) return;
        if (event.targetId) {
          const validTarget = room.players.find((p) => p.id === event.targetId && p.alive);
          if (!validTarget) return;
          if (!roleMeta.canSelfTarget && validTarget.id === actor.id) return;
          actor.nightTargetId = validTarget.id;
        } else {
          actor.nightTargetId = null;
        }
        broadcastRoom(room);
        maybeAdvanceNightEarly(room);
        break;
      }

      case 'game:chat': {
        if (room.phase !== 'DAY_DISCUSSION' || !actor.alive) return;
        const text = event.text.trim().slice(0, 140);
        if (!text) return;
        room.messages.push({
          id: randomId('msg'),
          day: room.day,
          senderId: actor.id,
          senderName: actor.name,
          senderColor: actor.color,
          text,
          timestamp: Date.now(),
        });
        broadcastRoom(room);

        // Let AI bots react occasionally without flooding
        if (!room.botChatTimer && room.players.some((p) => p.isBot && p.alive)) {
          room.botChatTimer = setTimeout(() => {
            room.botChatTimer = null;
            runBotDiscussionBurst(room, `${actor.name}: ${text}`);
          }, 1500);
        }
        break;
      }

      case 'game:skip_discussion': {
        if (room.phase !== 'DAY_DISCUSSION' || !actor.alive) return;
        actor.readyToSkip = !actor.readyToSkip;
        const aliveHumans = room.players.filter((p) => p.alive && !p.isBot);
        const skipped = aliveHumans.filter((p) => p.readyToSkip);
        broadcastRoom(room);
        if (aliveHumans.length > 0 && skipped.length >= Math.ceil(aliveHumans.length / 2)) {
          enterPhase(room, 'DAY_VOTING');
        }
        break;
      }

      case 'game:vote': {
        if (room.phase !== 'DAY_VOTING' || !actor.alive) return;
        if (event.targetId === null) {
          actor.voteTargetId = null;
        } else if (event.targetId === 'SKIP') {
          actor.voteTargetId = 'SKIP';
        } else {
          const valid = room.players.find(
            (p) => p.id === event.targetId && p.alive && p.id !== actor.id
          );
          if (!valid) return;
          actor.voteTargetId = valid.id;
        }
        broadcastRoom(room);
        maybeAdvanceVotingEarly(room);
        break;
      }

      case 'game:return_lobby': {
        if (!actor.isHost) return;
        clearRoomTimers(room);
        room.phase = 'LOBBY';
        room.day = 1;
        room.messages = [];
        room.morningEvents = [];
        room.voteResults = [];
        room.voteSummary = [];
        room.exiledPlayerId = null;
        room.winnerFaction = null;
        room.winnerMessage = null;
        room.gameOverReveal = null;
        room.aiError = null;
        for (const p of room.players) {
          p.alive = true;
          p.nightTargetId = null;
          p.nightLogs = [];
          p.voteTargetId = null;
          p.readyToSkip = false;
        }
        broadcastRoom(room);
        break;
      }

      case 'voice:state': {
        const wasJoined = actor.voiceJoined;
        actor.voiceJoined = Boolean(event.joined);
        actor.voiceMuted = Boolean(event.joined && event.muted);

        if (wasJoined && !actor.voiceJoined) {
          const leavePayload: ServerToClientEvent = {
            type: 'voice:peer_left',
            peerId: actor.id,
          };
          const rawLeave = JSON.stringify(leavePayload);
          for (const p of room.players) {
            if (p.id !== actor.id && p.ws && p.ws.readyState === WebSocket.OPEN) {
              p.ws.send(rawLeave);
            }
          }
        }

        broadcastRoom(room);
        break;
      }

      case 'voice:signal': {
        const target = room.players.find(
          (p) => p.id === event.targetId && !p.isBot && p.connected && p.ws
        );
        if (!target || !target.ws || target.ws.readyState !== WebSocket.OPEN) return;
        const relayPayload: ServerToClientEvent = {
          type: 'voice:signal',
          fromId: actor.id,
          signal: event.signal,
        };
        target.ws.send(JSON.stringify(relayPayload));
        break;
      }

      case 'room:leave': {
        socketSession.delete(ws);
        if (actor.disconnectTimer) {
          clearTimeout(actor.disconnectTimer);
          actor.disconnectTimer = null;
        }
        const wasVoiceJoined = actor.voiceJoined;
        actor.voiceJoined = false;
        actor.voiceMuted = false;

        if (room.phase === 'LOBBY') {
          room.players = room.players.filter((p) => p.id !== actor.id);
          const remainingHumans = room.players.filter((p) => !p.isBot);
          if (remainingHumans.length === 0) {
            deleteRoom(room);
            return;
          }
          if (actor.isHost) {
            remainingHumans[0].isHost = true;
          }
        } else {
          actor.connected = false;
          actor.ws = null;
          const anyConnected = room.players.some((p) => !p.isBot && p.connected);
          if (!anyConnected) {
            deleteRoom(room);
            return;
          }
        }

        if (wasVoiceJoined) {
          const leavePayload: ServerToClientEvent = {
            type: 'voice:peer_left',
            peerId: actor.id,
          };
          const rawLeave = JSON.stringify(leavePayload);
          for (const p of room.players) {
            if (p.id !== actor.id && p.ws && p.ws.readyState === WebSocket.OPEN) {
              p.ws.send(rawLeave);
            }
          }
        }

        broadcastRoom(room);
        break;
      }
    }
  });

  ws.on('close', () => {
    const session = socketSession.get(ws);
    if (!session) return;
    socketSession.delete(ws);
    const room = rooms.get(session.roomCode);
    if (!room) return;

    const leaving = room.players.find((p) => p.id === session.playerId);
    if (!leaving) return;
    // Ignore stale close events after the player has already reconnected with a newer socket
    if (leaving.ws && leaving.ws !== ws) return;

    const wasVoiceJoined = leaving.voiceJoined;
    leaving.voiceJoined = false;
    leaving.voiceMuted = false;
    leaving.connected = false;
    leaving.ws = null;

    if (room.phase === 'LOBBY') {
      if (leaving.disconnectTimer) {
        clearTimeout(leaving.disconnectTimer);
      }
      leaving.disconnectTimer = setTimeout(() => {
        leaving.disconnectTimer = null;
        const currentRoom = rooms.get(room.code);
        if (!currentRoom || currentRoom.phase !== 'LOBBY' || leaving.connected) return;
        currentRoom.players = currentRoom.players.filter((p) => p.id !== leaving.id);
        const remainingHumans = currentRoom.players.filter((p) => !p.isBot);
        if (remainingHumans.length === 0) {
          deleteRoom(currentRoom);
          return;
        }
        if (leaving.isHost) {
          remainingHumans[0].isHost = true;
        }
        broadcastRoom(currentRoom);
      }, 25000);
    } else {
      const anyConnected = room.players.some((p) => !p.isBot && p.connected);
      if (!anyConnected && !room.cleanupTimer) {
        room.cleanupTimer = setTimeout(() => {
          const currentRoom = rooms.get(room.code);
          if (!currentRoom) return;
          currentRoom.cleanupTimer = null;
          const stillAnyConnected = currentRoom.players.some((p) => !p.isBot && p.connected);
          if (!stillAnyConnected) {
            deleteRoom(currentRoom);
          }
        }, 120000);
      }
    }

    if (wasVoiceJoined) {
      const leavePayload: ServerToClientEvent = {
        type: 'voice:peer_left',
        peerId: leaving.id,
      };
      const rawLeave = JSON.stringify(leavePayload);
      for (const p of room.players) {
        if (p.id !== leaving.id && p.ws && p.ws.readyState === WebSocket.OPEN) {
          p.ws.send(rawLeave);
        }
      }
    }

    broadcastRoom(room);
  });
});

const wsHeartbeatInterval = setInterval(() => {
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.ping();
    }
  });
}, 25000);

wss.on('close', () => {
  clearInterval(wsHeartbeatInterval);
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  app.get('/healthz', (_req, res) => {
    res.status(200).send('ok');
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Feign-style Obaka Jinro server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
