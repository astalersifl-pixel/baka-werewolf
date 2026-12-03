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
  NightActionMode,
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
  DEFAULT_FACTION_COUNTS,
  DEFAULT_ROLE_COUNTS,
  DEFAULT_ROLE_FACTIONS,
  FEIGN_ROLES,
  INSANE_DISGUISE_POOL,
  isFlexibleFactionRole,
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
  revealedFactionOnDeath?: Faction;
  roleCleanedOnDeath?: boolean;
  trueRole: TrueRoleId;
  apparentRole: ApparentRoleId;
  faction: Faction;
  nightTargetId: string | null;
  nightActionMode: NightActionMode;
  nightLogs: Array<{ day: number; text: string }>;
  abilityUsesLeft?: number;
  bombedPlayerIds: string[];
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
  survivorWinners?: string[];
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
    roleFactions: { ...DEFAULT_ROLE_FACTIONS },
    factionCounts: { ...DEFAULT_FACTION_COUNTS },
    nightSeconds: 30,
    discussionSeconds: 90,
    votingSeconds: 30,
    anonymousVoting: false,
  };
}

function canPlayerActAtNight(p: ServerPlayer): boolean {
  if (!p.alive) return false;
  if (p.faction === 'IMPOSTOR') return true;
  if (!FEIGN_ROLES[p.apparentRole].canActAtNight) return false;
  if (p.abilityUsesLeft !== undefined && p.abilityUsesLeft <= 0) return false;
  return true;
}

function isPlayerReadyAtNight(p: ServerPlayer): boolean {
  if (!canPlayerActAtNight(p)) return true;
  return p.nightTargetId !== null;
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
    revealedRoleOnDeath: p.roleCleanedOnDeath ? undefined : p.revealedRoleOnDeath,
    revealedFactionOnDeath: p.roleCleanedOnDeath ? undefined : p.revealedFactionOnDeath,
    roleCleanedOnDeath: p.roleCleanedOnDeath,
    hasActedNight: p.nightTargetId !== null,
    hasVotedDay: room.settings.anonymousVoting ? undefined : p.voteTargetId !== null,
    readyToSkip: p.readyToSkip,
    voiceJoined: p.voiceJoined,
    voiceMuted: p.voiceMuted,
  };
}

function buildPrivateState(room: Room, player: ServerPlayer): PrivatePlayerState | null {
  if (room.phase === 'LOBBY' || room.phase === 'ROLE_SETUP') return null;

  const isImpostor = player.faction === 'IMPOSTOR';
  const impostorTeammates = isImpostor
    ? room.players
        .filter((o) => o.id !== player.id && o.faction === 'IMPOSTOR')
        .map((o) => ({ id: o.id, name: o.name }))
    : [];

  return {
    myId: player.id,
    apparentRole: player.apparentRole,
    trueRole: room.phase === 'GAME_OVER' || !player.alive ? player.trueRole : player.apparentRole,
    myFaction:
      room.phase === 'GAME_OVER' || !player.alive
        ? player.faction
        : player.trueRole === 'insane'
        ? 'INNOCENT'
        : player.faction,
    impostorTeammates,
    nightTargetId: player.nightTargetId,
    nightActionMode: player.nightActionMode,
    myVoteTargetId: player.voteTargetId,
    nightLogs: player.nightLogs,
    abilityUsesLeft: player.abilityUsesLeft,
    bombedTargetIds: player.trueRole === 'bomber' ? player.bombedPlayerIds : undefined,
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
    survivorWinners: room.survivorWinners,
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
  const roleFactions = room.settings.roleFactions ?? DEFAULT_ROLE_FACTIONS;
  const fc = room.settings.factionCounts ?? DEFAULT_FACTION_COUNTS;

  const targetImpostors = Math.min(count, Math.max(0, Math.floor(fc.IMPOSTOR ?? 0)));
  const targetNeutrals = Math.min(
    count - targetImpostors,
    Math.max(0, Math.floor(fc.NEUTRAL ?? 0))
  );
  const targetInnocents = count - targetImpostors - targetNeutrals;

  const innocentPool: TrueRoleId[] = [];
  const impostorPool: TrueRoleId[] = [];
  const neutralPool: TrueRoleId[] = [];
  const randomFlexPool: TrueRoleId[] = [];

  (Object.keys(counts) as TrueRoleId[]).forEach((roleId) => {
    const qty = Math.max(0, Math.min(5, Math.floor(counts[roleId] ?? 0)));
    for (let i = 0; i < qty; i++) {
      if (isFlexibleFactionRole(roleId)) {
        const setting = roleFactions[roleId] ?? 'INNOCENT';
        if (setting === 'IMPOSTOR') {
          impostorPool.push(roleId);
        } else if (setting === 'RANDOM') {
          randomFlexPool.push(roleId);
        } else {
          innocentPool.push(roleId);
        }
      } else {
        const baseFaction = FEIGN_ROLES[roleId].faction;
        if (baseFaction === 'IMPOSTOR') impostorPool.push(roleId);
        else if (baseFaction === 'NEUTRAL') neutralPool.push(roleId);
        else innocentPool.push(roleId);
      }
    }
  });

  // Coin-toss RANDOM roles between impostorPref and innocentPref
  const impostorPref: TrueRoleId[] = [];
  const innocentPref: TrueRoleId[] = [];
  for (const r of shuffle(randomFlexPool)) {
    if (Math.random() < 0.5) impostorPref.push(r);
    else innocentPref.push(r);
  }

  // 1. Select Impostor roles up to targetImpostors
  const impostorCandidates = shuffle([...impostorPool, ...impostorPref]);
  const chosenImpostors: TrueRoleId[] = [];
  for (const r of impostorCandidates) {
    if (chosenImpostors.length < targetImpostors) chosenImpostors.push(r);
  }
  const leftoverInnocentPref: TrueRoleId[] = [];
  for (const r of shuffle(innocentPref)) {
    if (chosenImpostors.length < targetImpostors) {
      chosenImpostors.push(r);
    } else {
      leftoverInnocentPref.push(r);
    }
  }
  const fallbackImpostors: TrueRoleId[] = ['killer', 'framer', 'cleaner'];
  let impFallbackIdx = 0;
  while (chosenImpostors.length < targetImpostors) {
    chosenImpostors.push(fallbackImpostors[impFallbackIdx % fallbackImpostors.length]);
    impFallbackIdx++;
  }

  // 2. Select Neutral roles up to targetNeutrals
  const neutralCandidates = shuffle(neutralPool);
  const chosenNeutrals: TrueRoleId[] = [];
  for (const r of neutralCandidates) {
    if (chosenNeutrals.length < targetNeutrals) chosenNeutrals.push(r);
  }
  const fallbackNeutrals: TrueRoleId[] =
    targetImpostors === 0
      ? ['serial_killer', 'bomber', 'thief', 'jester', 'survivor']
      : shuffle(['jester', 'serial_killer', 'survivor', 'bomber', 'thief']);
  let neuFallbackIdx = 0;
  while (chosenNeutrals.length < targetNeutrals) {
    chosenNeutrals.push(fallbackNeutrals[neuFallbackIdx % fallbackNeutrals.length]);
    neuFallbackIdx++;
  }

  // 3. Select Innocent roles up to targetInnocents
  const innocentCandidates = shuffle([...innocentPool, ...leftoverInnocentPref]);
  const chosenInnocents: TrueRoleId[] = [];
  for (const r of innocentCandidates) {
    if (chosenInnocents.length < targetInnocents) chosenInnocents.push(r);
  }
  const fallbackInnocents: ApparentRoleId[] = shuffle([
    'investigator',
    'snitch',
    'lookout',
    'tracker',
    'doctor',
    'police',
    'trapper',
    'bait',
  ]);
  let innFallbackIdx = 0;
  while (chosenInnocents.length < targetInnocents) {
    chosenInnocents.push(fallbackInnocents[innFallbackIdx % fallbackInnocents.length]);
    innFallbackIdx++;
  }

  const dealt = shuffle([
    ...chosenImpostors.map((role) => ({ role, faction: 'IMPOSTOR' as Faction })),
    ...chosenNeutrals.map((role) => ({ role, faction: 'NEUTRAL' as Faction })),
    ...chosenInnocents.map((role) => ({ role, faction: 'INNOCENT' as Faction })),
  ]);

  const nonImpostorDisguises = INSANE_DISGUISE_POOL.filter(
    (r) => !isFlexibleFactionRole(r) || roleFactions[r] !== 'IMPOSTOR'
  );
  const disguisePool =
    nonImpostorDisguises.length > 0 ? nonImpostorDisguises : INSANE_DISGUISE_POOL;

  room.players.forEach((p, idx) => {
    const slot = dealt[idx];
    const trueRole = slot.role;
    const apparentRole: ApparentRoleId =
      trueRole === 'insane'
        ? disguisePool[Math.floor(Math.random() * disguisePool.length)]
        : trueRole;

    p.trueRole = trueRole;
    p.apparentRole = apparentRole;
    p.faction = trueRole === 'insane' ? 'INNOCENT' : slot.faction;
    p.alive = true;
    p.deathDay = undefined;
    p.deathReason = undefined;
    p.revealedRoleOnDeath = undefined;
    p.revealedFactionOnDeath = undefined;
    p.roleCleanedOnDeath = false;
    p.nightTargetId = null;
    p.nightActionMode = p.trueRole === 'killer' ? 'KILL' : 'ABILITY';
    p.nightLogs = [];
    p.abilityUsesLeft = FEIGN_ROLES[apparentRole].maxUses;
    p.bombedPlayerIds = [];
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
  const impostors = alive.filter((p) => p.faction === 'IMPOSTOR');
  const serialKillers = alive.filter((p) => p.trueRole === 'serial_killer');
  const bombers = alive.filter((p) => p.trueRole === 'bomber');
  const thieves = alive.filter((p) => p.trueRole === 'thief');
  const neutralKillersCount = serialKillers.length + bombers.length + thieves.length;

  const nonImpostorContestants = alive.filter(
    (p) =>
      p.faction !== 'IMPOSTOR' &&
      p.trueRole !== 'serial_killer' &&
      p.trueRole !== 'bomber' &&
      p.trueRole !== 'thief' &&
      p.trueRole !== 'survivor'
  );

  // Solo Bomber win
  if (
    bombers.length > 0 &&
    impostors.length === 0 &&
    serialKillers.length === 0 &&
    thieves.length === 0 &&
    alive.length <= 2
  ) {
    finishGame(
      room,
      'NEUTRAL',
      `ボマー（爆弾魔）「${bombers[0].name}」が村を吹き飛ばし、単独勝利を果たしました！`
    );
    return true;
  }

  // Serial Killer solo win
  if (
    serialKillers.length > 0 &&
    impostors.length === 0 &&
    bombers.length === 0 &&
    thieves.length === 0 &&
    alive.length <= 2
  ) {
    finishGame(
      room,
      'NEUTRAL',
      `連続殺人鬼「${serialKillers[0].name}」が村を制圧し、単独勝利を果たしました！`
    );
    return true;
  }

  // Innocent win
  if (impostors.length === 0 && neutralKillersCount === 0) {
    finishGame(
      room,
      'INNOCENT',
      'すべての人狼・中立キラーを追放！無実陣営（とおバカたち）が村を守り抜きました！'
    );
    return true;
  }

  // Impostor win (only if no neutral killers remain to contest them)
  if (neutralKillersCount === 0 && impostors.length >= nonImpostorContestants.length) {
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
  const survivorWinners =
    winner === 'JESTER'
      ? []
      : room.players.filter((p) => p.alive && p.trueRole === 'survivor').map((p) => p.name);
  room.survivorWinners = survivorWinners;
  room.winnerMessage =
    survivorWinners.length > 0
      ? `${message}（生存していたサバイバー「${survivorWinners.join('、')}」も勝利！）`
      : message;
  room.phaseEndsAt = 0;
  room.gameOverReveal = room.players.map((p) => ({
    id: p.id,
    name: p.name,
    color: p.color,
    hat: p.hat,
    trueRole: p.trueRole,
    apparentRole: p.apparentRole,
    faction: p.faction,
    alive: p.alive,
  }));
  broadcastRoom(room);
}

function hasApiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type GeminiResponseSchema = NonNullable<
  Parameters<GoogleGenAI['models']['generateContent']>[0]['config']
>['responseSchema'];

async function callGeminiWithModelFallback<T>(
  prompt: string,
  responseSchema: GeminiResponseSchema
): Promise<{ data: T | null; noKey?: boolean }> {
  if (!hasApiKey()) {
    return { data: null, noKey: true };
  }

  const attempts: Array<{ model: string; useThinking: boolean; delayMs: number }> = [
    { model: 'gemini-4-hydrogen', useThinking: true, delayMs: 0 },
    { model: 'gemini-3.1-flash-lite', useThinking: false, delayMs: 700 },
    { model: 'gemini-3.1-flash-lite', useThinking: false, delayMs: 1100 },
  ];

  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    try {
      const response = await getAI().models.generateContent({
        model: attempt.model,
        contents: prompt,
        config: {
          ...(attempt.useThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim()) as T;
      return { data: parsed };
    } catch (err) {
      console.warn(`Gemini attempt (${attempt.model}) failed:`, err instanceof Error ? err.message : err);
    }
  }

  return { data: null };
}

function pickRandomNightTargetForBot(
  bot: ServerPlayer,
  aliveList: ServerPlayer[],
  hasAliveKiller: boolean
): { targetId: string | null; mode: NightActionMode } {
  const roleMeta = FEIGN_ROLES[bot.apparentRole];
  const isFlexibleImpostor = bot.faction === 'IMPOSTOR' && bot.trueRole !== 'killer';

  let mode: NightActionMode = bot.trueRole === 'killer' ? 'KILL' : 'ABILITY';
  if (isFlexibleImpostor) {
    if (bot.abilityUsesLeft !== undefined && bot.abilityUsesLeft <= 0) {
      mode = 'KILL';
    } else if (!hasAliveKiller) {
      mode = Math.random() < 0.75 ? 'KILL' : 'ABILITY';
    } else {
      mode = Math.random() < 0.35 ? 'KILL' : 'ABILITY';
    }
  }

  if (mode === 'ABILITY' && roleMeta.selfOnly) {
    return {
      targetId: bot.abilityUsesLeft !== undefined && bot.abilityUsesLeft <= 0 ? null : bot.id,
      mode,
    };
  }
  if (bot.trueRole === 'bomber') {
    const aliveBombed = bot.bombedPlayerIds.filter((id) => aliveList.some((p) => p.id === id));
    if (aliveBombed.length >= 2 || (aliveBombed.length >= 1 && aliveList.length <= 3)) {
      return { targetId: bot.id, mode: 'ABILITY' };
    }
    const unbombedTargets = aliveList.filter(
      (p) => p.id !== bot.id && !bot.bombedPlayerIds.includes(p.id)
    );
    const pool = unbombedTargets.length > 0 ? unbombedTargets : aliveList.filter((p) => p.id !== bot.id);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    return { targetId: chosen ? chosen.id : bot.id, mode: 'ABILITY' };
  }

  const allowSelf = mode === 'ABILITY' && Boolean(roleMeta.canSelfTarget);
  const candidates = aliveList.filter((p) => {
    if (!allowSelf && p.id === bot.id) return false;
    if (bot.faction === 'IMPOSTOR' && p.faction === 'IMPOSTOR') {
      return false;
    }
    return true;
  });
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  return { targetId: chosen ? chosen.id : null, mode };
}

async function runBotNightActions(room: Room) {
  const bots = room.players.filter((p) => p.isBot && canPlayerActAtNight(p));
  if (bots.length === 0) return;

  const aliveList = room.players.filter((p) => p.alive);
  const hasAliveKiller = aliveList.some((p) => p.trueRole === 'killer');
  const prompt = `ここは人狼ゲーム「Feign（おバカ人狼）」の ${room.day}日目の夜です。
各AIボットが今夜どの家（targetId）を訪問するか、また殺し屋以外の人狼陣営は「役職の効果(ABILITY)」と「相手を殺す(KILL)」のどちらを行うか決めてください。
【生存者】
${aliveList.map((p) => `- id:${p.id} / 名前:${p.name}`).join('\n')}
【行動するボット一覧（各自の自認役職）】
${bots
  .map((b) => {
    const teammates =
      b.faction === 'IMPOSTOR'
        ? room.players
            .filter((o) => o.id !== b.id && o.faction === 'IMPOSTOR')
            .map((o) => o.name)
            .join(',')
        : '';
    return `- botId:${b.id} / 名前:${b.name} / 自認役職:${FEIGN_ROLES[b.apparentRole].name}${
      b.faction === 'IMPOSTOR'
        ? ` / 陣営:人狼陣営（仲間:${teammates || 'なし'}${
            b.trueRole !== 'killer' ? '・KILLとABILITYを選択可能' : '・KILL専用'
          }）`
        : ''
    }`;
  })
  .join('\n')}

ルール:
- 殺し屋・人狼陣営のプレイヤーは、人狼仲間以外の生存者を狙うこと（仲間を妨害・襲撃しない）。
- 殺し屋以外の人狼陣営（偽装屋・掃除屋・人狼側役職）は mode に "KILL"（殺害）または "ABILITY"（役職効果）を指定できる。
- サバイバー（無実/中立）は自分のidのみ選ぶこと。
- 医者・罠師（ABILITY時）・ボマー（起爆したい時）以外の役職は自分以外の家を選ぶこと。`;

  const result = await callGeminiWithModelFallback<{
    actions?: Array<{ botId: string; targetId: string; mode?: NightActionMode }>;
  }>(prompt, {
    type: Type.OBJECT,
    properties: {
      actions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            botId: { type: Type.STRING },
            targetId: { type: Type.STRING },
            mode: { type: Type.STRING },
          },
          required: ['botId', 'targetId'],
        },
      },
    },
    required: ['actions'],
  });

  if (room.phase !== 'NIGHT_PHASE') return;

  const actionMap = new Map<string, { targetId: string; mode?: string }>();
  for (const a of result.data?.actions ?? []) {
    actionMap.set(a.botId, { targetId: a.targetId, mode: a.mode });
  }

  for (const bot of bots) {
    const roleMeta = FEIGN_ROLES[bot.apparentRole];
    const picked = actionMap.get(bot.id);
    const isFlexImp = bot.faction === 'IMPOSTOR' && bot.trueRole !== 'killer';
    let chosenMode: NightActionMode = bot.trueRole === 'killer' ? 'KILL' : 'ABILITY';
    if (isFlexImp) {
      if (bot.abilityUsesLeft !== undefined && bot.abilityUsesLeft <= 0) {
        chosenMode = 'KILL';
      } else if (picked?.mode === 'KILL' || picked?.mode === 'ABILITY') {
        chosenMode = picked.mode;
      }
    }

    const allowSelf = chosenMode === 'ABILITY' && Boolean(roleMeta.canSelfTarget);
    const validPicked = aliveList.find((c) => {
      if (c.id !== picked?.targetId) return false;
      if (chosenMode === 'ABILITY' && roleMeta.selfOnly && c.id !== bot.id) return false;
      if (!allowSelf && c.id === bot.id) return false;
      if (bot.faction === 'IMPOSTOR' && c.faction === 'IMPOSTOR') return false;
      return true;
    });

    if (validPicked) {
      bot.nightActionMode = chosenMode;
      bot.nightTargetId = validPicked.id;
    } else {
      const fb = pickRandomNightTargetForBot(bot, aliveList, hasAliveKiller);
      bot.nightActionMode = fb.mode;
      bot.nightTargetId = fb.targetId;
    }
  }

  if (result.data) {
    room.aiError = null;
  } else if (result.noKey) {
    room.aiError = 'GEMINI_API_KEY が未設定のため、AIボットはランダム行動モードで動作しました。';
  } else {
    room.aiError = 'AIサーバーが混雑していたため、ボットは自動でランダム行動に切り替えました。';
  }

  broadcastRoom(room);
  maybeAdvanceNightEarly(room);
}

async function runBotDiscussionBurst(room: Room, recentHumanMessage?: string) {
  const aliveBots = room.players.filter((p) => p.isBot && p.alive);
  if (aliveBots.length === 0 || room.phase !== 'DAY_DISCUSSION') return;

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
    const isImp = b.faction === 'IMPOSTOR';
    const roleDesc = FEIGN_ROLES[b.apparentRole].name;
    return `- id:${b.id} / 名前:${b.name} / 自認役職:${roleDesc}${isImp ? '（実は人狼陣営なのでバレないよう無実陣営のふりをして立ち回ること）' : ''} / 夜ログ:${logs}`;
  })
  .join('\n')}

【直近チャット】
${recentChat || '（議論スタート直後）'}
${recentHumanMessage ? `【直前の人間プレイヤーの発言】\n${recentHumanMessage}` : ''}

各ボットにつき1文〜2文（25〜65文字）の自然な日本語チャットを作ってください。役職COや夜の結果報告、怪しい人の指摘など、Feignらしい議論をさせてください。`;

  const result = await callGeminiWithModelFallback<{
    speeches?: Array<{ botId: string; text: string }>;
  }>(prompt, {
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
  });

  if (room.phase !== 'DAY_DISCUSSION') return;

  if (result.data) {
    for (const s of result.data.speeches ?? []) {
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
  } else {
    // Simple fallback speech when AI is unavailable/congested
    const bot = chosenBots[0];
    if (bot) {
      const latestLog = bot.nightLogs[bot.nightLogs.length - 1]?.text;
      const fallbackText =
        latestLog && bot.faction !== 'IMPOSTOR'
          ? `私は${FEIGN_ROLES[bot.apparentRole].shortLabel}です！昨日の結果：${latestLog}`
          : 'まだ情報が少ないですね。みんなのCOや動きを聞いて整理したいです！';
      room.messages.push({
        id: randomId('msg'),
        day: room.day,
        senderId: bot.id,
        senderName: bot.name,
        senderColor: bot.color,
        text: fallbackText.slice(0, 130),
        timestamp: Date.now(),
      });
    }
    if (!result.noKey) {
      room.aiError = 'AIサーバーが混雑していたため、ボットは定型コメントモードで発言しました。';
    }
  }

  broadcastRoom(room);
}

async function runBotVotes(room: Room) {
  const aliveBots = room.players.filter((p) => p.isBot && p.alive);
  if (aliveBots.length === 0) return;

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
  .map((b) => `- botId:${b.id} / 名前:${b.name} / 真役職:${FEIGN_ROLES[b.trueRole].name} / 陣営:${b.faction === 'IMPOSTOR' ? '人狼陣営' : b.faction === 'NEUTRAL' ? '中立陣営' : '無実陣営'} / 夜ログ:${b.nightLogs.map((l) => l.text).join('/')}`)
  .join('\n')}
【議論ログ】
${recentChat}

人狼陣営は仲間に入れず怪しい村人かSKIPへ。道化師は目立たないか適当に投票。村人系は議論で怪しまれた相手か情報不足ならSKIPへ投票してください。`;

  const result = await callGeminiWithModelFallback<{
    votes?: Array<{ botId: string; targetId: string }>;
  }>(prompt, {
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
  });

  if (room.phase !== 'DAY_VOTING') return;

  const voteMap = new Map<string, string>();
  for (const v of result.data?.votes ?? []) {
    voteMap.set(v.botId, v.targetId);
  }

  for (const bot of aliveBots) {
    const picked = voteMap.get(bot.id);
    if (picked === 'SKIP') {
      bot.voteTargetId = 'SKIP';
    } else if (picked) {
      const validTarget = alive.find((p) => p.id === picked && p.id !== bot.id);
      bot.voteTargetId = validTarget ? validTarget.id : 'SKIP';
    } else {
      // Fallback random vote when AI failed
      const candidates = alive.filter(
        (p) => p.id !== bot.id && !(bot.faction === 'IMPOSTOR' && p.faction === 'IMPOSTOR')
      );
      if (candidates.length > 0 && Math.random() < 0.7) {
        bot.voteTargetId = candidates[Math.floor(Math.random() * candidates.length)].id;
      } else {
        bot.voteTargetId = 'SKIP';
      }
    }
  }

  if (result.data) {
    room.aiError = null;
  } else if (result.noKey) {
    room.aiError = 'GEMINI_API_KEY が未設定のため、AIボットはランダム投票モードで動作しました。';
  } else {
    room.aiError = 'AIサーバーが混雑していたため、ボットは自動でランダム投票に切り替えました。';
  }

  broadcastRoom(room);
  maybeAdvanceVotingEarly(room);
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
      if (p.trueRole === 'killer') {
        p.nightActionMode = 'KILL';
      } else if (
        p.faction === 'IMPOSTOR' &&
        p.abilityUsesLeft !== undefined &&
        p.abilityUsesLeft <= 0
      ) {
        p.nightActionMode = 'KILL';
      } else {
        p.nightActionMode = 'ABILITY';
      }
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
  const actingAlive = room.players.filter((p) => canPlayerActAtNight(p));
  const ready = actingAlive.every((p) => isPlayerReadyAtNight(p));
  if (ready) {
    if (!room.earlyTimer) {
      const delay = actingAlive.length === 0 ? 1500 : 900;
      room.earlyTimer = setTimeout(() => {
        room.earlyTimer = null;
        if (room.phase !== 'NIGHT_PHASE') return;
        const stillActing = room.players.filter((p) => canPlayerActAtNight(p));
        if (stillActing.every((p) => isPlayerReadyAtNight(p))) {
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
  const cleanedIds = new Set<string>();
  const healedIds = new Set<string>();
  const shieldedIds = new Set<string>();
  const trappedVisitors = new Map<string, string[]>(); // trapperId -> visitorNames

  // 1. Real Police blocks (skip if Impostor Police chose KILL)
  for (const p of alive) {
    if (
      p.trueRole === 'police' &&
      (p.faction !== 'IMPOSTOR' || p.nightActionMode === 'ABILITY') &&
      p.nightTargetId
    ) {
      blockedIds.add(p.nightTargetId);
    }
  }

  // 2. Real Trappers catch visitors to trapHouse (skip self-stay actions or Impostor Trapper in KILL mode)
  const trapHouseMap = new Map<string, ServerPlayer[]>(); // houseId -> trappers
  for (const p of alive) {
    if (
      p.trueRole === 'trapper' &&
      (p.faction !== 'IMPOSTOR' || p.nightActionMode === 'ABILITY') &&
      !blockedIds.has(p.id) &&
      p.nightTargetId
    ) {
      const arr = trapHouseMap.get(p.nightTargetId) ?? [];
      arr.push(p);
      trapHouseMap.set(p.nightTargetId, arr);
    }
  }
  for (const visitor of alive) {
    const isTrapping =
      visitor.trueRole === 'trapper' &&
      (visitor.faction !== 'IMPOSTOR' || visitor.nightActionMode === 'ABILITY');
    if (!visitor.nightTargetId || isTrapping || visitor.nightTargetId === visitor.id) {
      continue;
    }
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

  // 3. Real Framer frames target (only in ABILITY mode)
  for (const p of alive) {
    if (
      p.trueRole === 'framer' &&
      p.nightActionMode === 'ABILITY' &&
      !blockedIds.has(p.id) &&
      p.nightTargetId
    ) {
      framedIds.add(p.nightTargetId);
    }
  }

  // 4. Real Cleaner prepares to clean target (only in ABILITY mode)
  for (const p of alive) {
    if (
      p.trueRole === 'cleaner' &&
      p.nightActionMode === 'ABILITY' &&
      !blockedIds.has(p.id) &&
      p.nightTargetId
    ) {
      cleanedIds.add(p.nightTargetId);
    }
  }

  // 5. Real Doctor heals & Survivor vests
  for (const p of alive) {
    if (p.trueRole === 'doctor' && !blockedIds.has(p.id) && p.nightTargetId) {
      healedIds.add(p.nightTargetId);
    }
    if (
      p.trueRole === 'survivor' &&
      !blockedIds.has(p.id) &&
      p.nightTargetId === p.id &&
      (p.abilityUsesLeft ?? 0) > 0
    ) {
      p.abilityUsesLeft = (p.abilityUsesLeft ?? 1) - 1;
      shieldedIds.add(p.id);
      p.nightLogs.push({
        day: room.day,
        text: `防弾ベストを着て今夜の襲撃に備えました。（残り${p.abilityUsesLeft}回）`,
      });
    }
  }

  // 6. Killers, Serial Killers, Bombers, and Thieves
  const morningNews: string[] = [];
  const deadTonight = new Set<string>();
  const deathNewsMap = new Map<string, string>();
  const thiefTransformations: Array<{ thief: ServerPlayer; victim: ServerPlayer }> = [];

  const formatVictimDeathLine = (v: ServerPlayer, prefix: string): string => {
    if (cleanedIds.has(v.id)) {
      return `${prefix}（死体が掃除され、正体は不明！）`;
    }
    const roleLabel =
      v.trueRole === 'insane'
        ? `おバカ（自称：${FEIGN_ROLES[v.apparentRole].name}）`
        : FEIGN_ROLES[v.trueRole].name;
    const factionNote =
      v.faction === 'IMPOSTOR' && FEIGN_ROLES[v.trueRole].faction !== 'IMPOSTOR'
        ? '・人狼陣営'
        : '';
    return `${prefix}（正体：${roleLabel}${factionNote}）`;
  };

  for (const attacker of alive) {
    const isDirectKiller =
      attacker.trueRole === 'killer' ||
      attacker.trueRole === 'serial_killer' ||
      (attacker.faction === 'IMPOSTOR' && attacker.nightActionMode === 'KILL');
    if (!isDirectKiller || blockedIds.has(attacker.id) || !attacker.nightTargetId) {
      continue;
    }

    const victim = alive.find((v) => v.id === attacker.nightTargetId);
    if (!victim) continue;

    if (victim.trueRole === 'bait') {
      deadTonight.add(attacker.id);
      attacker.deathReason = 'BAITED';
      deathNewsMap.set(
        attacker.id,
        formatVictimDeathLine(
          attacker,
          `${attacker.name} はベイトの罠に飛び込んでしまい、返り討ちで退場した！`
        )
      );
      continue;
    }

    if (healedIds.has(victim.id) || shieldedIds.has(victim.id)) {
      morningNews.push('昨夜、誰かが襲撃されたが、治療または防弾ベストで一命を取り留めた！');
      if (attacker.faction === 'IMPOSTOR' && attacker.trueRole !== 'killer') {
        attacker.nightLogs.push({
          day: room.day,
          text: `${victim.name} を襲撃しましたが、治療または防弾ベストで防がれました。`,
        });
      }
      continue;
    }

    if (!deadTonight.has(victim.id)) {
      deadTonight.add(victim.id);
      victim.deathReason = 'KILLED';
      deathNewsMap.set(victim.id, formatVictimDeathLine(victim, `昨夜、${victim.name} が無残に倒れていた…`));
    }
    if (attacker.faction === 'IMPOSTOR' && attacker.trueRole !== 'killer') {
      attacker.nightLogs.push({
        day: room.day,
        text: `襲撃を実行し、${victim.name} を排除しました！`,
      });
    }
  }

  // Bomber plant / detonate
  for (const bomber of alive) {
    if (bomber.trueRole !== 'bomber' || blockedIds.has(bomber.id) || !bomber.nightTargetId) {
      continue;
    }
    if (bomber.nightTargetId === bomber.id) {
      const targets = bomber.bombedPlayerIds
        .map((id) => alive.find((v) => v.id === id))
        .filter((v): v is ServerPlayer => Boolean(v));
      if (targets.length === 0) {
        bomber.nightLogs.push({
          day: room.day,
          text: '起爆スイッチを押しましたが、まだ爆弾が仕掛けられた家がありませんでした。',
        });
      } else {
        for (const victim of targets) {
          if (healedIds.has(victim.id) || shieldedIds.has(victim.id)) {
            morningNews.push('昨夜、爆弾が爆発したが、治療または防弾ベストにより命を取り留めた！');
            continue;
          }
          if (!deadTonight.has(victim.id)) {
            deadTonight.add(victim.id);
            victim.deathReason = 'KILLED';
            deathNewsMap.set(
              victim.id,
              formatVictimDeathLine(victim, `ドカーン！${victim.name} の家で爆弾が爆発した！`)
            );
          }
        }
        bomber.bombedPlayerIds = [];
        bomber.nightLogs.push({
          day: room.day,
          text: `仕掛けた爆弾（${targets.length}軒分）を一斉起爆しました！`,
        });
      }
    } else {
      const target = alive.find((v) => v.id === bomber.nightTargetId);
      if (target) {
        if (!bomber.bombedPlayerIds.includes(target.id)) {
          bomber.bombedPlayerIds.push(target.id);
        }
        bomber.nightLogs.push({
          day: room.day,
          text: `${target.name} の家に爆弾を仕掛けました。（現在${bomber.bombedPlayerIds.length}軒／自分の家を選ぶと一斉起爆）`,
        });
      }
    }
  }

  // Thief steal attempt
  for (const thief of alive) {
    if (thief.trueRole !== 'thief' || blockedIds.has(thief.id) || !thief.nightTargetId) {
      continue;
    }
    const victim = alive.find((v) => v.id === thief.nightTargetId);
    if (!victim) continue;

    if (victim.trueRole === 'bait') {
      deadTonight.add(thief.id);
      thief.deathReason = 'BAITED';
      deathNewsMap.set(
        thief.id,
        formatVictimDeathLine(
          thief,
          `${thief.name} はベイトの罠に飛び込んでしまい、返り討ちで退場した！`
        )
      );
      continue;
    }

    if (healedIds.has(victim.id) || shieldedIds.has(victim.id)) {
      morningNews.push('昨夜、誰かが狙われたが、治療または防弾ベストにより防がれた！');
      thief.nightLogs.push({
        day: room.day,
        text: `${victim.name} の役職を奪おうとしましたが、守られていて失敗しました。`,
      });
      continue;
    }

    if (!deadTonight.has(victim.id)) {
      deadTonight.add(victim.id);
      victim.deathReason = 'KILLED';
      deathNewsMap.set(victim.id, formatVictimDeathLine(victim, `昨夜、${victim.name} が無残に倒れていた…`));
    }
    thiefTransformations.push({ thief, victim });
  }

  for (const line of deathNewsMap.values()) {
    morningNews.push(line);
  }

  if (morningNews.length === 0) {
    morningNews.push('昨夜は誰も倒れることなく、静かな朝を迎えた。');
  }

  // Apply deaths (preserving original role on victim before thief steals it)
  for (const p of room.players) {
    if (deadTonight.has(p.id)) {
      p.alive = false;
      p.deathDay = room.day;
      if (cleanedIds.has(p.id)) {
        p.roleCleanedOnDeath = true;
        p.revealedRoleOnDeath = undefined;
        p.revealedFactionOnDeath = undefined;
      } else {
        p.roleCleanedOnDeath = false;
        p.revealedRoleOnDeath = p.apparentRole;
        p.revealedFactionOnDeath = p.faction;
      }
    }
  }

  // Apply Thief role theft after recording victim death metadata
  for (const { thief, victim } of thiefTransformations) {
    if (!thief.alive) continue;
    const stolenTrue = victim.trueRole;
    const stolenApparent = victim.apparentRole;
    thief.trueRole = stolenTrue;
    thief.apparentRole = stolenApparent;
    thief.faction = victim.faction;
    thief.abilityUsesLeft = FEIGN_ROLES[stolenApparent].maxUses;
    thief.bombedPlayerIds = [];
    const factionLabel =
      victim.faction === 'IMPOSTOR'
        ? '（人狼陣営）'
        : victim.faction === 'INNOCENT'
        ? '（無実陣営）'
        : '';
    thief.nightLogs.push({
      day: room.day,
      text: `${victim.name} を倒し、役職【${FEIGN_ROLES[stolenApparent].name}${factionLabel}】を奪い取りました！今日からこの役職として戦います。`,
    });
  }

  // Promote Framer/Cleaner (or another surviving Impostor-aligned role) -> Killer if all Killers are dead
  const aliveKillers = room.players.filter((p) => p.alive && p.trueRole === 'killer');
  if (aliveKillers.length === 0) {
    const aliveBackup =
      room.players.find(
        (p) => p.alive && (p.trueRole === 'framer' || p.trueRole === 'cleaner')
      ) ??
      room.players.find((p) => p.alive && p.faction === 'IMPOSTOR' && p.trueRole !== 'killer');
    if (aliveBackup) {
      aliveBackup.trueRole = 'killer';
      aliveBackup.apparentRole = 'killer';
      aliveBackup.faction = 'IMPOSTOR';
      aliveBackup.nightLogs.push({
        day: room.day,
        text: '仲間の殺し屋がいなくなったため、あなたが新たな「殺し屋」に昇格しました！',
      });
    }
  }

  // 7. Generate Night Logs for everyone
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
      } else if (p.apparentRole === 'snitch' && (p.abilityUsesLeft ?? 0) > 0 && p.nightTargetId) {
        p.abilityUsesLeft = (p.abilityUsesLeft ?? 1) - 1;
        const fakeRole = safePool[Math.floor(Math.random() * safePool.length)];
        p.nightLogs.push({
          day: room.day,
          text: `${targetName} を密告調査した結果：正体は【${FEIGN_ROLES[fakeRole].name}】です！（残り${p.abilityUsesLeft}回）`,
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

    // Skip role-ability logs if an Impostor chose KILL mode this night
    if (p.faction === 'IMPOSTOR' && p.nightActionMode === 'KILL') {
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
    } else if (p.trueRole === 'snitch' && p.nightTargetId && (p.abilityUsesLeft ?? 0) > 0) {
      const target = room.players.find((t) => t.id === p.nightTargetId);
      if (target) {
        p.abilityUsesLeft = (p.abilityUsesLeft ?? 1) - 1;
        const framedRole: TrueRoleId = safePool.includes('killer')
          ? 'killer'
          : safePool.find((r) => FEIGN_ROLES[r].faction === 'IMPOSTOR') ?? 'killer';
        const seenRole: TrueRoleId = framedIds.has(target.id) ? framedRole : target.trueRole;
        p.nightLogs.push({
          day: room.day,
          text: `${target.name} を密告調査した結果：正体は【${FEIGN_ROLES[seenRole].name}】です！（残り${p.abilityUsesLeft}回）`,
        });
      }
    } else if (p.trueRole === 'cleaner' && p.nightTargetId) {
      const target = room.players.find((t) => t.id === p.nightTargetId);
      if (target) {
        p.nightLogs.push({
          day: room.day,
          text: deadTonight.has(target.id)
            ? `${target.name} の死体を綺麗に掃除し、正体を隠しました！`
            : `${target.name} の家を掃除しようと待機しましたが、倒れませんでした。`,
        });
      }
    } else if (p.trueRole === 'framer' && p.nightTargetId) {
      const target = room.players.find((t) => t.id === p.nightTargetId);
      if (target) {
        p.nightLogs.push({
          day: room.day,
          text: `${target.name} の家に偽の証拠を仕込みました。`,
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
      exiled.revealedFactionOnDeath = exiled.faction;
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
        faction: 'INNOCENT',
        nightTargetId: null,
        nightActionMode: 'ABILITY',
        nightLogs: [],
        bombedPlayerIds: [],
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

      if (room.phase !== 'LOBBY' && room.phase !== 'ROLE_SETUP') {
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
        faction: 'INNOCENT',
        nightTargetId: null,
        nightActionMode: 'ABILITY',
        nightLogs: [],
        bombedPlayerIds: [],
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
        if (room.phase !== 'LOBBY' && room.phase !== 'ROLE_SETUP') return;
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
        if (!actor.isHost || (room.phase !== 'LOBBY' && room.phase !== 'ROLE_SETUP')) return;
        room.settings = {
          ...room.settings,
          ...event.settings,
          roleCounts: event.settings.roleCounts
            ? { ...room.settings.roleCounts, ...event.settings.roleCounts }
            : room.settings.roleCounts,
          roleFactions: event.settings.roleFactions
            ? { ...room.settings.roleFactions, ...event.settings.roleFactions }
            : room.settings.roleFactions,
          factionCounts: event.settings.factionCounts
            ? { ...room.settings.factionCounts, ...event.settings.factionCounts }
            : room.settings.factionCounts,
        };
        broadcastRoom(room);
        break;
      }

      case 'lobby:add_bot': {
        if (!actor.isHost || (room.phase !== 'LOBBY' && room.phase !== 'ROLE_SETUP')) return;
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
          faction: 'INNOCENT',
          nightTargetId: null,
          nightActionMode: 'ABILITY',
          nightLogs: [],
          bombedPlayerIds: [],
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
        if (!actor.isHost || (room.phase !== 'LOBBY' && room.phase !== 'ROLE_SETUP')) return;
        room.players = room.players.filter((p) => !(p.id === event.botId && p.isBot));
        if (room.phase === 'ROLE_SETUP' && room.players.length < 4) {
          room.phase = 'LOBBY';
        }
        broadcastRoom(room);
        break;
      }

      case 'lobby:enter_role_setup': {
        if (!actor.isHost || room.phase !== 'LOBBY') return;
        if (room.players.length < 4) {
          sendError(ws, '最低4人必要です（「AIボットを追加」で人数を増やせます）。');
          return;
        }
        room.phase = 'ROLE_SETUP';
        broadcastRoom(room);
        break;
      }

      case 'lobby:back_to_lobby': {
        if (!actor.isHost || room.phase !== 'ROLE_SETUP') return;
        room.phase = 'LOBBY';
        broadcastRoom(room);
        break;
      }

      case 'game:start': {
        if (!actor.isHost || (room.phase !== 'LOBBY' && room.phase !== 'ROLE_SETUP')) return;
        if (room.players.length < 4) {
          sendError(ws, '最低4人必要です（「AIボットを追加」で人数を増やせます）。');
          return;
        }
        const fc = room.settings.factionCounts ?? DEFAULT_FACTION_COUNTS;
        const impTarget = Math.min(room.players.length, Math.max(0, Math.floor(fc.IMPOSTOR ?? 0)));
        const neuTarget = Math.min(
          room.players.length - impTarget,
          Math.max(0, Math.floor(fc.NEUTRAL ?? 0))
        );
        const neutralKillerInPool =
          (room.settings.roleCounts.serial_killer ?? 0) +
          (room.settings.roleCounts.bomber ?? 0) +
          (room.settings.roleCounts.thief ?? 0);
        const hasNeutralPoolConfigured =
          neutralKillerInPool +
            (room.settings.roleCounts.survivor ?? 0) +
            (room.settings.roleCounts.jester ?? 0) >
          0;
        if (impTarget < 1 && (neuTarget < 1 || (hasNeutralPoolConfigured && neutralKillerInPool < 1))) {
          sendError(
            ws,
            '「人狼陣営」を1人以上にするか、中立陣営に「連続殺人鬼」「ボマー」「シーフ」のいずれかを入れてください。'
          );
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
        room.survivorWinners = undefined;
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
        if (room.phase !== 'NIGHT_PHASE' || !canPlayerActAtNight(actor)) return;
        const roleMeta = FEIGN_ROLES[actor.apparentRole];
        const canSwitchMode = actor.faction === 'IMPOSTOR' && actor.trueRole !== 'killer';
        let nextMode: NightActionMode = actor.nightActionMode;
        if (canSwitchMode && (event.mode === 'KILL' || event.mode === 'ABILITY')) {
          if (
            event.mode === 'ABILITY' &&
            actor.abilityUsesLeft !== undefined &&
            actor.abilityUsesLeft <= 0
          ) {
            nextMode = 'KILL';
          } else {
            nextMode = event.mode;
          }
        } else if (actor.trueRole === 'killer') {
          nextMode = 'KILL';
        }
        actor.nightActionMode = nextMode;

        if (nextMode === 'ABILITY' && actor.abilityUsesLeft !== undefined && actor.abilityUsesLeft <= 0) {
          actor.nightTargetId = null;
          broadcastRoom(room);
          return;
        }

        if (event.targetId) {
          const validTarget = room.players.find((p) => p.id === event.targetId && p.alive);
          if (!validTarget) return;
          if (nextMode === 'KILL') {
            if (validTarget.id === actor.id) {
              actor.nightTargetId = null;
            } else {
              actor.nightTargetId = validTarget.id;
            }
          } else {
            if (roleMeta.selfOnly && validTarget.id !== actor.id) return;
            if (!roleMeta.canSelfTarget && validTarget.id === actor.id) return;
            actor.nightTargetId = validTarget.id;
          }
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
        room.survivorWinners = undefined;
        room.gameOverReveal = null;
        room.aiError = null;
        for (const p of room.players) {
          p.alive = true;
          p.deathDay = undefined;
          p.deathReason = undefined;
          p.revealedRoleOnDeath = undefined;
          p.revealedFactionOnDeath = undefined;
          p.roleCleanedOnDeath = false;
          p.faction = 'INNOCENT';
          p.nightTargetId = null;
          p.nightActionMode = 'ABILITY';
          p.nightLogs = [];
          p.abilityUsesLeft = undefined;
          p.bombedPlayerIds = [];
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

        if (room.phase === 'LOBBY' || room.phase === 'ROLE_SETUP') {
          room.players = room.players.filter((p) => p.id !== actor.id);
          const remainingHumans = room.players.filter((p) => !p.isBot);
          if (remainingHumans.length === 0) {
            deleteRoom(room);
            return;
          }
          if (actor.isHost) {
            remainingHumans[0].isHost = true;
          }
          if (room.phase === 'ROLE_SETUP' && room.players.length < 4) {
            room.phase = 'LOBBY';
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

    if (room.phase === 'LOBBY' || room.phase === 'ROLE_SETUP') {
      if (leaving.disconnectTimer) {
        clearTimeout(leaving.disconnectTimer);
      }
      leaving.disconnectTimer = setTimeout(() => {
        leaving.disconnectTimer = null;
        const currentRoom = rooms.get(room.code);
        if (
          !currentRoom ||
          (currentRoom.phase !== 'LOBBY' && currentRoom.phase !== 'ROLE_SETUP') ||
          leaving.connected
        ) {
          return;
        }
        currentRoom.players = currentRoom.players.filter((p) => p.id !== leaving.id);
        const remainingHumans = currentRoom.players.filter((p) => !p.isBot);
        if (remainingHumans.length === 0) {
          deleteRoom(currentRoom);
          return;
        }
        if (leaving.isHost) {
          remainingHumans[0].isHost = true;
        }
        if (currentRoom.phase === 'ROLE_SETUP' && currentRoom.players.length < 4) {
          currentRoom.phase = 'LOBBY';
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
