// server.ts
import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { WebSocket, WebSocketServer } from "ws";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

// src/shared/feignRoles.ts
var FEIGN_ROLES = {
  insane: {
    id: "insane",
    name: "\u304A\u30D0\u30AB",
    shortLabel: "\u304A\u30D0\u30AB",
    faction: "INNOCENT",
    factionLabel: "\u7121\u5B9F\u9663\u55B6\uFF08\u304A\u30D0\u30AB\uFF09",
    summary: "\u81EA\u5206\u3067\u306F\u666E\u901A\u306E\u8ABF\u67FB\u7CFB\u5F79\u8077\u3060\u3068\u601D\u3044\u8FBC\u3093\u3067\u3044\u308B\u304C\u3001\u80FD\u529B\u304C\u58CA\u308C\u3066\u304A\u308A\u30C7\u30BF\u30E9\u30E1\u306A\u7D50\u679C\u3092\u53D7\u3051\u53D6\u3063\u3066\u3057\u307E\u3046\uFF01",
    nightInstruction: "\u8AB0\u304B\u306E\u5BB6\u3092\u8A2A\u554F\u3057\u3066\u80FD\u529B\u3092\u4F7F\u3044\u307E\u3059\uFF08\u672C\u4EBA\u306F\u6B63\u5E38\u3060\u3068\u601D\u3063\u3066\u3044\u308B\uFF09\u3002",
    canActAtNight: true,
    badgeColor: "#D97706",
    surfaceHex: "#FFFBEB",
    borderHex: "#FCD34D",
    inkHex: "#78350F",
    iconId: "dizzy",
    motto: "\u672C\u4EBA\u3060\u3051\u6C17\u3065\u304B\u306A\u3044\u8FF7\u63A2\u5075"
  },
  investigator: {
    id: "investigator",
    name: "\u8ABF\u67FB\u54E1",
    shortLabel: "\u8ABF\u67FB\u54E1",
    faction: "INNOCENT",
    factionLabel: "\u7121\u5B9F\u9663\u55B6",
    summary: "\u591C\u306B1\u4EBA\u306E\u5BB6\u3092\u8ABF\u3079\u3001\u305D\u306E\u4EBA\u306E\u5F79\u8077\u5019\u88DC\u30922\u3064\u898B\u629C\u304F\uFF081\u3064\u304C\u672C\u7269\u30011\u3064\u304C\u30C0\u30DF\u30FC\uFF09\u3002",
    nightInstruction: "\u5F79\u8077\u306E\u5019\u88DC\u3092\u8ABF\u3079\u305F\u3044\u5BB6\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    canActAtNight: true,
    badgeColor: "#0284C7",
    surfaceHex: "#F0F9FF",
    borderHex: "#7DD3FC",
    inkHex: "#0C4A6E",
    iconId: "search",
    motto: "2\u629E\u306E\u771F\u5B9F\u3092\u66B4\u304F"
  },
  lookout: {
    id: "lookout",
    name: "\u76E3\u8996\u8005",
    shortLabel: "\u76E3\u8996\u8005",
    faction: "INNOCENT",
    factionLabel: "\u7121\u5B9F\u9663\u55B6",
    summary: "\u591C\u306B1\u3064\u306E\u5BB6\u3092\u5F35\u308A\u8FBC\u307F\u3001\u4ECA\u591C\u305D\u306E\u5BB6\u3092\u8A2A\u554F\u3057\u305F\u30D7\u30EC\u30A4\u30E4\u30FC\u3092\u5168\u54E1\u76EE\u6483\u3059\u308B\u3002",
    nightInstruction: "\u8AB0\u304C\u8A2A\u308C\u308B\u304B\u5F35\u308A\u8FBC\u307F\u305F\u3044\u5BB6\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    canActAtNight: true,
    badgeColor: "#0D9488",
    surfaceHex: "#F0FDFA",
    borderHex: "#5EEAD4",
    inkHex: "#134E4A",
    iconId: "eye",
    motto: "\u95C7\u591C\u306E\u8A2A\u554F\u8005\u3092\u898B\u9003\u3055\u306A\u3044"
  },
  tracker: {
    id: "tracker",
    name: "\u8FFD\u8DE1\u8005",
    shortLabel: "\u8FFD\u8DE1\u8005",
    faction: "INNOCENT",
    factionLabel: "\u7121\u5B9F\u9663\u55B6",
    summary: "\u591C\u306B1\u4EBA\u3092\u5C3E\u884C\u3057\u3001\u305D\u306E\u4EBA\u304C\u4ECA\u591C\u3069\u306E\u5BB6\u3092\u8A2A\u554F\u3057\u305F\u304B\u3092\u7A81\u304D\u6B62\u3081\u308B\u3002",
    nightInstruction: "\u4ECA\u591C\u306E\u884C\u304D\u5148\u3092\u5C3E\u884C\u3057\u305F\u3044\u30D7\u30EC\u30A4\u30E4\u30FC\u306E\u5BB6\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    canActAtNight: true,
    badgeColor: "#059669",
    surfaceHex: "#ECFDF5",
    borderHex: "#6EE7B7",
    inkHex: "#064E3B",
    iconId: "footprints",
    motto: "\u8DB3\u8DE1\u3092\u8FBF\u308A\u884C\u304D\u5148\u3092\u7279\u5B9A"
  },
  doctor: {
    id: "doctor",
    name: "\u533B\u8005",
    shortLabel: "\u533B\u8005",
    faction: "INNOCENT",
    factionLabel: "\u7121\u5B9F\u9663\u55B6",
    summary: "\u591C\u306B1\u4EBA\u306E\u5BB6\u3078\u99C6\u3051\u3064\u3051\u3001\u8972\u6483\u304B\u3089\u547D\u3092\u6551\u3046\u3053\u3068\u304C\u3067\u304D\u308B\u3002",
    nightInstruction: "\u4ECA\u591C\u6CBB\u7642\u3057\u3066\u5B88\u308A\u305F\u3044\u30D7\u30EC\u30A4\u30E4\u30FC\u306E\u5BB6\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    canActAtNight: true,
    canSelfTarget: true,
    badgeColor: "#16A34A",
    surfaceHex: "#F0FDF4",
    borderHex: "#86EFAC",
    inkHex: "#14532D",
    iconId: "heart-pulse",
    motto: "\u3069\u3093\u306A\u591C\u8972\u3082\u7DCA\u6025\u6CBB\u7642"
  },
  police: {
    id: "police",
    name: "\u8B66\u5BDF",
    shortLabel: "\u8B66\u5BDF",
    faction: "INNOCENT",
    factionLabel: "\u7121\u5B9F\u9663\u55B6",
    summary: "\u591C\u306B1\u4EBA\u306E\u5BB6\u3078\u8077\u52D9\u8CEA\u554F\u306B\u5411\u304B\u3044\u3001\u4ECA\u591C\u306E\u884C\u52D5\uFF08\u30AD\u30EB\u3084\u80FD\u529B\uFF09\u3092\u5C01\u3058\u308B\u3002",
    nightInstruction: "\u4ECA\u591C\u306E\u884C\u52D5\u3092\u30D6\u30ED\u30C3\u30AF\u3057\u305F\u3044\u30D7\u30EC\u30A4\u30E4\u30FC\u306E\u5BB6\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    canActAtNight: true,
    badgeColor: "#2563EB",
    surfaceHex: "#EFF6FF",
    borderHex: "#93C5FD",
    inkHex: "#1E3A8A",
    iconId: "shield-alert",
    motto: "\u591C\u306E\u4E0D\u5BE9\u8005\u3092\u8077\u52D9\u8CEA\u554F"
  },
  trapper: {
    id: "trapper",
    name: "\u7F60\u5E2B",
    shortLabel: "\u7F60\u5E2B",
    faction: "INNOCENT",
    factionLabel: "\u7121\u5B9F\u9663\u55B6",
    summary: "\u591C\u306B1\u3064\u306E\u5BB6\u306E\u524D\u306B\u30C8\u30E9\u30C3\u30D7\u3092\u4ED5\u639B\u3051\u3001\u8A2A\u554F\u3057\u3066\u304D\u305F\u8005\u3092\u6355\u307E\u3048\u3066\u8DB3\u6B62\u3081\u3059\u308B\u3002",
    nightInstruction: "\u30C8\u30E9\u30C3\u30D7\u3092\u4ED5\u639B\u3051\u305F\u3044\u5BB6\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    canActAtNight: true,
    canSelfTarget: true,
    badgeColor: "#CA8A04",
    surfaceHex: "#FEFCE8",
    borderHex: "#FDE047",
    inkHex: "#713F12",
    iconId: "triangle-alert",
    motto: "\u7384\u95A2\u306B\u7F60\u3092\u5F35\u308B\u8077\u4EBA"
  },
  bait: {
    id: "bait",
    name: "\u30D9\u30A4\u30C8\uFF08\u304A\u3068\u308A\uFF09",
    shortLabel: "\u30D9\u30A4\u30C8",
    faction: "INNOCENT",
    factionLabel: "\u7121\u5B9F\u9663\u55B6",
    summary: "\u591C\u306B\u30AD\u30EB\u3057\u3088\u3046\u3068\u8972\u3063\u3066\u304D\u305F\u4EBA\u72FC\u3084\u6BBA\u4EBA\u9B3C\u3092\u8FD4\u308A\u8A0E\u3061\u306B\u3057\u3066\u9053\u9023\u308C\u306B\u3059\u308B\uFF01",
    nightInstruction: "\u30D1\u30C3\u30B7\u30D6\u80FD\u529B\u306E\u305F\u3081\u591C\u306E\u8A2A\u554F\u306F\u4E0D\u8981\u3067\u3059\u3002",
    canActAtNight: false,
    badgeColor: "#65A30D",
    surfaceHex: "#F7FEE7",
    borderHex: "#BEF264",
    inkHex: "#365314",
    iconId: "anchor",
    motto: "\u8972\u3063\u3066\u304D\u305F\u8005\u3092\u9053\u9023\u308C\u306B"
  },
  killer: {
    id: "killer",
    name: "\u6BBA\u3057\u5C4B\uFF08\u4EBA\u72FC\uFF09",
    shortLabel: "\u6BBA\u3057\u5C4B",
    faction: "IMPOSTOR",
    factionLabel: "\u4EBA\u72FC\u9663\u55B6",
    summary: "\u591C\u306B\u8AB0\u304B\u306E\u5BB6\u3078\u5FCD\u3073\u8FBC\u307F\u3001\u4F4F\u6C11\u3092\u6392\u9664\u3059\u308B\u3002\u4EF2\u9593\u3068\u5354\u529B\u3057\u3066\u6751\u3092\u4E57\u3063\u53D6\u308D\u3046\u3002",
    nightInstruction: "\u4ECA\u591C\u6392\u9664\u3057\u305F\u3044\u30D7\u30EC\u30A4\u30E4\u30FC\u306E\u5BB6\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    canActAtNight: true,
    badgeColor: "#DC2626",
    surfaceHex: "#FEF2F2",
    borderHex: "#FCA5A5",
    inkHex: "#7F1D1D",
    iconId: "skull",
    motto: "\u6751\u306B\u6F5C\u3080\u51B7\u9177\u306A\u6355\u98DF\u8005"
  },
  framer: {
    id: "framer",
    name: "\u507D\u88C5\u5C4B",
    shortLabel: "\u507D\u88C5\u5C4B",
    faction: "IMPOSTOR",
    factionLabel: "\u4EBA\u72FC\u9663\u55B6",
    summary: "\u591C\u306B\u8AB0\u304B\u306E\u5BB6\u3078\u507D\u306E\u8A3C\u62E0\u3092\u4ED5\u8FBC\u307F\u3001\u8ABF\u67FB\u54E1\u306B\u300C\u4EBA\u72FC\u7CFB\u300D\u3068\u8AA4\u8A8D\u3055\u305B\u308B\u3002",
    nightInstruction: "\u507D\u306E\u8A3C\u62E0\u3092\u690D\u3048\u4ED8\u3051\u305F\u3044\u5BB6\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    canActAtNight: true,
    badgeColor: "#EA580C",
    surfaceHex: "#FFF7ED",
    borderHex: "#FDBA74",
    inkHex: "#7C2D12",
    iconId: "theater",
    motto: "\u507D\u306E\u8A3C\u62E0\u3067\u6751\u3092\u64B9\u4E71"
  },
  serial_killer: {
    id: "serial_killer",
    name: "\u9023\u7D9A\u6BBA\u4EBA\u9B3C",
    shortLabel: "\u6BBA\u4EBA\u9B3C",
    faction: "NEUTRAL",
    factionLabel: "\u4E2D\u7ACB\u9663\u55B6",
    summary: "\u4EBA\u72FC\u3068\u3082\u6751\u4EBA\u3068\u3082\u6575\u5BFE\u3059\u308B\u4E00\u5339\u72FC\u3002\u6BCE\u66691\u4EBA\u3092\u8972\u6483\u3057\u3001\u6700\u5F8C\u307E\u3067\u751F\u304D\u6B8B\u308C\u3070\u5358\u72EC\u52DD\u5229\uFF01",
    nightInstruction: "\u4ECA\u591C\u8972\u6483\u3057\u305F\u3044\u30D7\u30EC\u30A4\u30E4\u30FC\u306E\u5BB6\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    canActAtNight: true,
    badgeColor: "#9333EA",
    surfaceHex: "#FAF5FF",
    borderHex: "#D8B4FE",
    inkHex: "#581C87",
    iconId: "flame",
    motto: "\u8AB0\u306B\u3082\u5473\u65B9\u3057\u306A\u3044\u4E00\u5339\u72FC"
  },
  jester: {
    id: "jester",
    name: "\u9053\u5316\u5E2B\uFF08\u3066\u308B\u3066\u308B\uFF09",
    shortLabel: "\u9053\u5316\u5E2B",
    faction: "NEUTRAL",
    factionLabel: "\u4E2D\u7ACB\u9663\u55B6",
    summary: "\u663C\u306E\u6295\u7968\u3067\u8FFD\u653E\u3055\u308C\u305F\u77AC\u9593\u306B\u5358\u72EC\u52DD\u5229\uFF01\u602A\u3057\u307E\u308C\u308B\u7D76\u5999\u306A\u767A\u8A00\u3067\u540A\u3089\u308C\u3088\u3046\u3002",
    nightInstruction: "\u591C\u306E\u80FD\u529B\u306F\u3042\u308A\u307E\u305B\u3093\u3002\u663C\u306E\u51E6\u5211\u3092\u72D9\u3044\u307E\u3057\u3087\u3046\u3002",
    canActAtNight: false,
    badgeColor: "#DB2777",
    surfaceHex: "#FDF2F8",
    borderHex: "#F9A8D4",
    inkHex: "#831843",
    iconId: "sparkles",
    motto: "\u540A\u3089\u308C\u305F\u77AC\u9593\u306B\u9006\u8EE2\u52DD\u5229"
  }
};
var INSANE_DISGUISE_POOL = [
  "investigator",
  "lookout",
  "tracker",
  "doctor",
  "police",
  "trapper"
];
var PLAYER_COLORS = {
  red: { label: "\u3042\u304B", fill: "#EF4444", roof: "#B91C1C", text: "#FFFFFF" },
  blue: { label: "\u3042\u304A", fill: "#3B82F6", roof: "#1D4ED8", text: "#FFFFFF" },
  green: { label: "\u307F\u3069\u308A", fill: "#22C55E", roof: "#15803D", text: "#FFFFFF" },
  yellow: { label: "\u304D\u3044\u308D", fill: "#FACC15", roof: "#CA8A04", text: "#0F172A" },
  purple: { label: "\u3080\u3089\u3055\u304D", fill: "#A855F7", roof: "#7E22CE", text: "#FFFFFF" },
  pink: { label: "\u30D4\u30F3\u30AF", fill: "#EC4899", roof: "#BE185D", text: "#FFFFFF" },
  orange: { label: "\u30AA\u30EC\u30F3\u30B8", fill: "#F97316", roof: "#C2410C", text: "#FFFFFF" },
  cyan: { label: "\u307F\u305A\u3044\u308D", fill: "#06B6D4", roof: "#0E7490", text: "#FFFFFF" },
  white: { label: "\u3057\u308D", fill: "#F1F5F9", roof: "#94A3B8", text: "#0F172A" },
  brown: { label: "\u3061\u3083\u3044\u308D", fill: "#A16207", roof: "#713F12", text: "#FFFFFF" }
};
var BOT_NAME_POOL = [
  "\u30E2\u30C1",
  "\u307D\u3093\u305A",
  "\u3054\u307E\u5869",
  "\u308F\u3089\u3073",
  "\u30BF\u30EB\u30C8",
  "\u304A\u3067\u3093",
  "\u304D\u306A\u3053",
  "\u30DE\u30ED\u30F3",
  "\u3061\u304F\u308F",
  "\u30D7\u30EA\u30F3"
];
var DEFAULT_ROLE_COUNTS = {
  insane: 1,
  investigator: 1,
  lookout: 1,
  tracker: 1,
  doctor: 1,
  police: 1,
  trapper: 0,
  bait: 0,
  killer: 1,
  framer: 0,
  serial_killer: 0,
  jester: 1
};

// server.ts
var cachedAI = null;
function getAI() {
  if (!cachedAI) {
    cachedAI = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  }
  return cachedAI;
}
var rooms = /* @__PURE__ */ new Map();
var socketSession = /* @__PURE__ */ new WeakMap();
function randomId(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}
function generateRoomCode() {
  for (let attempt = 0; attempt < 1e3; attempt++) {
    const code = String(Math.floor(Math.random() * 1e3)).padStart(3, "0");
    if (!rooms.has(code)) return code;
  }
  return String(Math.floor(Math.random() * 1e3)).padStart(3, "0");
}
function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function defaultSettings() {
  return {
    roleCounts: { ...DEFAULT_ROLE_COUNTS },
    nightSeconds: 30,
    discussionSeconds: 90,
    votingSeconds: 30,
    anonymousVoting: false
  };
}
function toPublicPlayer(p, room) {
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
    hasVotedDay: room.settings.anonymousVoting ? void 0 : p.voteTargetId !== null,
    readyToSkip: p.readyToSkip,
    voiceJoined: p.voiceJoined,
    voiceMuted: p.voiceMuted
  };
}
function buildPrivateState(room, player) {
  if (room.phase === "LOBBY") return null;
  const isImpostor = player.trueRole === "killer" || player.trueRole === "framer";
  const impostorTeammates = isImpostor ? room.players.filter((o) => o.id !== player.id && (o.trueRole === "killer" || o.trueRole === "framer")).map((o) => ({ id: o.id, name: o.name })) : [];
  return {
    myId: player.id,
    apparentRole: player.apparentRole,
    trueRole: room.phase === "GAME_OVER" || !player.alive ? player.trueRole : player.apparentRole,
    impostorTeammates,
    nightTargetId: player.nightTargetId,
    myVoteTargetId: player.voteTargetId,
    nightLogs: player.nightLogs
  };
}
function broadcastRoom(room) {
  const publicState = {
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
    aiError: room.aiError
  };
  for (const p of room.players) {
    if (p.ws && p.ws.readyState === WebSocket.OPEN) {
      const payload = {
        type: "room:state",
        state: publicState,
        privateState: buildPrivateState(room, p),
        myId: p.id
      };
      p.ws.send(JSON.stringify(payload));
    }
  }
}
function sendError(ws, message) {
  if (ws.readyState === WebSocket.OPEN) {
    const payload = { type: "room:error", message };
    ws.send(JSON.stringify(payload));
  }
}
function clearRoomTimers(room) {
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
function assignRoles(room) {
  const count = room.players.length;
  const counts = room.settings.roleCounts;
  const priorityKillers = [];
  const otherPool = [];
  Object.keys(counts).forEach((roleId) => {
    const qty = Math.max(0, Math.min(5, Math.floor(counts[roleId] ?? 0)));
    for (let i = 0; i < qty; i++) {
      if ((roleId === "killer" || roleId === "serial_killer") && priorityKillers.length === 0) {
        priorityKillers.push(roleId);
      } else {
        otherPool.push(roleId);
      }
    }
  });
  const roles = [...priorityKillers, ...shuffle(otherPool)].slice(0, count);
  const fallbackInnocents = shuffle([
    "investigator",
    "lookout",
    "tracker",
    "doctor",
    "police",
    "trapper",
    "bait"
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
    p.apparentRole = trueRole === "insane" ? INSANE_DISGUISE_POOL[Math.floor(Math.random() * INSANE_DISGUISE_POOL.length)] : trueRole;
    p.alive = true;
    p.deathDay = void 0;
    p.deathReason = void 0;
    p.revealedRoleOnDeath = void 0;
    p.nightTargetId = null;
    p.nightLogs = [];
    p.voteTargetId = null;
    p.readyToSkip = false;
  });
}
function checkWinCondition(room, exiledThisTurn) {
  if (exiledThisTurn && exiledThisTurn.trueRole === "jester") {
    finishGame(
      room,
      "JESTER",
      `\u9053\u5316\u5E2B\u300C${exiledThisTurn.name}\u300D\u304C\u307E\u3093\u307E\u3068\u51E6\u5211\u3055\u308C\u3001\u5358\u72EC\u52DD\u5229\u3092\u3055\u3089\u3044\u307E\u3057\u305F\uFF01`
    );
    return true;
  }
  const alive = room.players.filter((p) => p.alive);
  const impostors = alive.filter((p) => p.trueRole === "killer" || p.trueRole === "framer");
  const serialKillers = alive.filter((p) => p.trueRole === "serial_killer");
  const innocents = alive.filter(
    (p) => p.trueRole !== "killer" && p.trueRole !== "framer" && p.trueRole !== "serial_killer"
  );
  if (serialKillers.length > 0 && impostors.length === 0 && alive.length <= 2) {
    finishGame(
      room,
      "NEUTRAL",
      `\u9023\u7D9A\u6BBA\u4EBA\u9B3C\u300C${serialKillers[0].name}\u300D\u304C\u6751\u3092\u5236\u5727\u3057\u3001\u5358\u72EC\u52DD\u5229\u3092\u679C\u305F\u3057\u307E\u3057\u305F\uFF01`
    );
    return true;
  }
  if (impostors.length === 0 && serialKillers.length === 0) {
    finishGame(
      room,
      "INNOCENT",
      "\u3059\u3079\u3066\u306E\u4EBA\u72FC\u30FB\u6BBA\u4EBA\u9B3C\u3092\u8FFD\u653E\uFF01\u7121\u5B9F\u9663\u55B6\uFF08\u3068\u304A\u30D0\u30AB\u305F\u3061\uFF09\u304C\u6751\u3092\u5B88\u308A\u629C\u304D\u307E\u3057\u305F\uFF01"
    );
    return true;
  }
  if (serialKillers.length === 0 && impostors.length >= innocents.length) {
    finishGame(
      room,
      "IMPOSTOR",
      "\u4EBA\u72FC\u9663\u55B6\u304C\u6751\u306E\u904E\u534A\u6570\u3092\u5236\u5727\uFF01\u4ECA\u591C\u304B\u3089\u3053\u306E\u6751\u306F\u4EBA\u72FC\u305F\u3061\u306E\u3082\u306E\u3067\u3059\uFF01"
    );
    return true;
  }
  return false;
}
function finishGame(room, winner, message) {
  clearRoomTimers(room);
  room.phase = "GAME_OVER";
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
    alive: p.alive
  }));
  broadcastRoom(room);
}
function hasApiKey() {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY");
}
async function runBotNightActions(room) {
  const bots = room.players.filter(
    (p) => p.isBot && p.alive && FEIGN_ROLES[p.apparentRole].canActAtNight
  );
  if (bots.length === 0) return;
  if (!hasApiKey()) {
    room.aiError = "AI\u30DC\u30C3\u30C8\u7528\u306E GEMINI_API_KEY \u304C\u672A\u8A2D\u5B9A\u3067\u3059\uFF08Settings > Secrets \u3067\u8A2D\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\uFF09\u3002";
    broadcastRoom(room);
    return;
  }
  try {
    const aliveList = room.players.filter((p) => p.alive);
    const prompt = `\u3053\u3053\u306F\u4EBA\u72FC\u30B2\u30FC\u30E0\u300CFeign\uFF08\u304A\u30D0\u30AB\u4EBA\u72FC\uFF09\u300D\u306E ${room.day}\u65E5\u76EE\u306E\u591C\u3067\u3059\u3002
\u5404AI\u30DC\u30C3\u30C8\u304C\u4ECA\u591C\u3069\u306E\u5BB6\uFF08targetId\uFF09\u3092\u8A2A\u554F\u3059\u308B\u304B\u6C7A\u3081\u3066\u304F\u3060\u3055\u3044\u3002
\u3010\u751F\u5B58\u8005\u3011
${aliveList.map((p) => `- id:${p.id} / \u540D\u524D:${p.name}`).join("\n")}
\u3010\u884C\u52D5\u3059\u308B\u30DC\u30C3\u30C8\u4E00\u89A7\uFF08\u5404\u81EA\u306E\u81EA\u8A8D\u5F79\u8077\uFF09\u3011
${bots.map((b) => {
      const teammates = b.trueRole === "killer" || b.trueRole === "framer" ? room.players.filter((o) => o.id !== b.id && (o.trueRole === "killer" || o.trueRole === "framer")).map((o) => o.name).join(",") : "";
      return `- botId:${b.id} / \u540D\u524D:${b.name} / \u81EA\u8A8D\u5F79\u8077:${FEIGN_ROLES[b.apparentRole].name}${teammates ? ` / \u4EBA\u72FC\u4EF2\u9593:${teammates}` : ""}`;
    }).join("\n")}

\u30EB\u30FC\u30EB:
- \u6BBA\u3057\u5C4B\u306F\u4EBA\u72FC\u4EF2\u9593\u4EE5\u5916\u306E\u751F\u5B58\u8005\u3092\u72D9\u3046\u3053\u3068\u3002
- \u533B\u8005\u30FB\u7F60\u5E2B\u4EE5\u5916\u306E\u5F79\u8077\u306F\u57FA\u672C\u7684\u306B\u81EA\u5206\u4EE5\u5916\u306E\u5BB6\u3092\u9078\u3076\u3053\u3068\u3002`;
    const response = await getAI().models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            actions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  botId: { type: Type.STRING },
                  targetId: { type: Type.STRING }
                },
                required: ["botId", "targetId"]
              }
            }
          },
          required: ["actions"]
        }
      }
    });
    const parsed = JSON.parse((response.text ?? '{"actions":[]}').trim());
    const actionMap = /* @__PURE__ */ new Map();
    for (const a of parsed.actions ?? []) {
      actionMap.set(a.botId, a.targetId);
    }
    for (const bot of bots) {
      if (room.phase !== "NIGHT_PHASE") return;
      const roleMeta = FEIGN_ROLES[bot.apparentRole];
      const candidates = aliveList.filter((p) => {
        if (!roleMeta.canSelfTarget && p.id === bot.id) return false;
        if ((bot.trueRole === "killer" || bot.trueRole === "framer") && (p.trueRole === "killer" || p.trueRole === "framer")) {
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
    console.error("Bot night error:", err);
    room.aiError = err instanceof Error ? err.message : "AI\u30DC\u30C3\u30C8\u306E\u591C\u884C\u52D5\u751F\u6210\u306B\u5931\u6557\u3057\u307E\u3057\u305F\u3002";
    broadcastRoom(room);
  }
}
async function runBotDiscussionBurst(room, recentHumanMessage) {
  const aliveBots = room.players.filter((p) => p.isBot && p.alive);
  if (aliveBots.length === 0 || room.phase !== "DAY_DISCUSSION") return;
  if (!hasApiKey()) {
    room.aiError = "AI\u30DC\u30C3\u30C8\u7528\u306E GEMINI_API_KEY \u304C\u672A\u8A2D\u5B9A\u3067\u3059\uFF08Settings > Secrets \u3067\u8A2D\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\uFF09\u3002";
    broadcastRoom(room);
    return;
  }
  try {
    const pickCount = Math.min(2, aliveBots.length);
    const chosenBots = shuffle(aliveBots).slice(0, pickCount);
    const recentChat = room.messages.slice(-10).map((m) => `${m.senderName}: ${m.text}`).join("\n");
    const prompt = `\u4EBA\u72FC\u30B2\u30FC\u30E0\u300CFeign\uFF08\u304A\u30D0\u30AB\u4EBA\u72FC\uFF09\u300D\u306E ${room.day}\u65E5\u76EE\u306E\u663C\u8B70\u8AD6\u3067\u3059\u3002
\u9078\u3070\u308C\u305FAI\u30DC\u30C3\u30C8\u304C\u30C1\u30E3\u30C3\u30C8\u3067\u767A\u8A00\u3057\u307E\u3059\u3002
\u203B\u91CD\u8981\u30EB\u30FC\u30EB: \u5404\u30DC\u30C3\u30C8\u306F\u300C\u81EA\u5206\u304C\u672C\u5F53\u306F\u304A\u30D0\u30AB\u304B\u3082\u3057\u308C\u306A\u3044\u300D\u3068\u306F\u7D76\u5BFE\u306B\u77E5\u308A\u307E\u305B\u3093\u3002\u81EA\u5206\u304C\u53D7\u3051\u53D6\u3063\u305F\u591C\u306E\u7D50\u679C\u30ED\u30B0\uFF08\u5B9F\u306F\u30C7\u30BF\u30E9\u30E1\u3067\u3082\uFF01\uFF09\u3092\u672C\u6C17\u3067\u4FE1\u3058\u3066\u5831\u544A\u30FB\u63A8\u7406\u3057\u307E\u3059\uFF01

\u3010\u751F\u5B58\u8005\u3011
${room.players.filter((p) => p.alive).map((p) => `${p.name}(\u8272:${PLAYER_COLORS[p.color].label})`).join("\u3001")}

\u3010\u4ECA\u671D\u306E\u30CB\u30E5\u30FC\u30B9\u3011
${room.morningEvents.join(" / ") || "\u5E73\u548C\u306A\u671D\u3067\u3057\u305F"}

\u3010\u767A\u8A00\u3059\u308B\u30DC\u30C3\u30C8\u305F\u3061\u306E\u79D8\u5BC6\u60C5\u5831\u3011
${chosenBots.map((b) => {
      const logs = b.nightLogs.map((l) => `${l.day}\u65E5\u76EE\u591C:${l.text}`).join(" | ") || "\u307E\u3060\u60C5\u5831\u306A\u3057";
      const isImp = b.trueRole === "killer" || b.trueRole === "framer";
      const roleDesc = FEIGN_ROLES[b.apparentRole].name;
      return `- id:${b.id} / \u540D\u524D:${b.name} / \u81EA\u8A8D\u5F79\u8077:${roleDesc}${isImp ? "\uFF08\u5B9F\u306F\u4EBA\u72FC\u9663\u55B6\u306A\u306E\u3067\u30D0\u30EC\u306A\u3044\u3088\u3046\u5225\u306E\u7121\u5B9F\u5F79\u8077\u3092\u9A19\u308B\u3053\u3068\uFF09" : ""} / \u591C\u30ED\u30B0:${logs}`;
    }).join("\n")}

\u3010\u76F4\u8FD1\u30C1\u30E3\u30C3\u30C8\u3011
${recentChat || "\uFF08\u8B70\u8AD6\u30B9\u30BF\u30FC\u30C8\u76F4\u5F8C\uFF09"}
${recentHumanMessage ? `\u3010\u76F4\u524D\u306E\u4EBA\u9593\u30D7\u30EC\u30A4\u30E4\u30FC\u306E\u767A\u8A00\u3011
${recentHumanMessage}` : ""}

\u5404\u30DC\u30C3\u30C8\u306B\u3064\u304D1\u6587\u301C2\u6587\uFF0825\u301C65\u6587\u5B57\uFF09\u306E\u81EA\u7136\u306A\u65E5\u672C\u8A9E\u30C1\u30E3\u30C3\u30C8\u3092\u4F5C\u3063\u3066\u304F\u3060\u3055\u3044\u3002\u5F79\u8077CO\u3084\u591C\u306E\u7D50\u679C\u5831\u544A\u3001\u602A\u3057\u3044\u4EBA\u306E\u6307\u6458\u306A\u3069\u3001Feign\u3089\u3057\u3044\u8B70\u8AD6\u3092\u3055\u305B\u3066\u304F\u3060\u3055\u3044\u3002`;
    const response = await getAI().models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            speeches: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  botId: { type: Type.STRING },
                  text: { type: Type.STRING }
                },
                required: ["botId", "text"]
              }
            }
          },
          required: ["speeches"]
        }
      }
    });
    if (room.phase !== "DAY_DISCUSSION") return;
    const parsed = JSON.parse((response.text ?? '{"speeches":[]}').trim());
    for (const s of parsed.speeches ?? []) {
      const bot = chosenBots.find((b) => b.id === s.botId);
      if (bot && s.text.trim()) {
        room.messages.push({
          id: randomId("msg"),
          day: room.day,
          senderId: bot.id,
          senderName: bot.name,
          senderColor: bot.color,
          text: s.text.trim(),
          timestamp: Date.now()
        });
      }
    }
    room.aiError = null;
    broadcastRoom(room);
  } catch (err) {
    console.error("Bot discussion error:", err);
    room.aiError = err instanceof Error ? err.message : "AI\u30DC\u30C3\u30C8\u306E\u767A\u8A00\u751F\u6210\u306B\u5931\u6557\u3057\u307E\u3057\u305F\u3002";
    broadcastRoom(room);
  }
}
async function runBotVotes(room) {
  const aliveBots = room.players.filter((p) => p.isBot && p.alive);
  if (aliveBots.length === 0) return;
  if (!hasApiKey()) {
    room.aiError = "AI\u30DC\u30C3\u30C8\u7528\u306E GEMINI_API_KEY \u304C\u672A\u8A2D\u5B9A\u3067\u3059\uFF08Settings > Secrets \u3067\u8A2D\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\uFF09\u3002";
    broadcastRoom(room);
    return;
  }
  try {
    const alive = room.players.filter((p) => p.alive);
    const recentChat = room.messages.slice(-14).map((m) => `${m.senderName}: ${m.text}`).join("\n");
    const prompt = `Feign\uFF08\u304A\u30D0\u30AB\u4EBA\u72FC\uFF09\u306E\u6295\u7968\u30D5\u30A7\u30FC\u30BA\uFF08${room.day}\u65E5\u76EE\uFF09\u3067\u3059\u3002
\u751F\u5B58\u3057\u3066\u3044\u308B\u5404AI\u30DC\u30C3\u30C8\u306E\u6295\u7968\u5148\uFF08\u751F\u5B58\u8005id\u3001\u307E\u305F\u306F "SKIP"\uFF09\u3092\u6C7A\u3081\u3066\u304F\u3060\u3055\u3044\u3002
\u3010\u751F\u5B58\u8005\u3011
${alive.map((p) => `- id:${p.id} / \u540D\u524D:${p.name}`).join("\n")}
\u3010\u30DC\u30C3\u30C8\u60C5\u5831\u3011
${aliveBots.map((b) => `- botId:${b.id} / \u540D\u524D:${b.name} / \u771F\u5F79\u8077:${FEIGN_ROLES[b.trueRole].name} / \u591C\u30ED\u30B0:${b.nightLogs.map((l) => l.text).join("/")}`).join("\n")}
\u3010\u8B70\u8AD6\u30ED\u30B0\u3011
${recentChat}

\u4EBA\u72FC\u306F\u4EF2\u9593\u306B\u5165\u308C\u305A\u602A\u3057\u3044\u6751\u4EBA\u304BSKIP\u3078\u3002\u9053\u5316\u5E2B\u306F\u76EE\u7ACB\u305F\u306A\u3044\u304B\u9069\u5F53\u306B\u6295\u7968\u3002\u6751\u4EBA\u7CFB\u306F\u8B70\u8AD6\u3067\u602A\u3057\u307E\u308C\u305F\u76F8\u624B\u304B\u60C5\u5831\u4E0D\u8DB3\u306A\u3089SKIP\u3078\u6295\u7968\u3057\u3066\u304F\u3060\u3055\u3044\u3002`;
    const response = await getAI().models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            votes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  botId: { type: Type.STRING },
                  targetId: { type: Type.STRING }
                },
                required: ["botId", "targetId"]
              }
            }
          },
          required: ["votes"]
        }
      }
    });
    if (room.phase !== "DAY_VOTING") return;
    const parsed = JSON.parse((response.text ?? '{"votes":[]}').trim());
    const voteMap = /* @__PURE__ */ new Map();
    for (const v of parsed.votes ?? []) {
      voteMap.set(v.botId, v.targetId);
    }
    for (const bot of aliveBots) {
      const picked = voteMap.get(bot.id);
      if (picked === "SKIP") {
        bot.voteTargetId = "SKIP";
      } else {
        const validTarget = alive.find((p) => p.id === picked && p.id !== bot.id);
        bot.voteTargetId = validTarget ? validTarget.id : "SKIP";
      }
    }
    room.aiError = null;
    broadcastRoom(room);
    maybeAdvanceVotingEarly(room);
  } catch (err) {
    console.error("Bot vote error:", err);
    room.aiError = err instanceof Error ? err.message : "AI\u30DC\u30C3\u30C8\u306E\u6295\u7968\u751F\u6210\u306B\u5931\u6557\u3057\u307E\u3057\u305F\u3002";
    broadcastRoom(room);
  }
}
function enterPhase(room, phase) {
  clearRoomTimers(room);
  room.phase = phase;
  if (phase === "ROLE_REVEAL") {
    for (const p of room.players) {
      p.readyToSkip = false;
    }
    room.phaseEndsAt = 0;
    broadcastRoom(room);
    return;
  }
  if (phase === "NIGHT_PHASE") {
    for (const p of room.players) {
      p.nightTargetId = null;
      p.readyToSkip = false;
    }
    const ms = room.settings.nightSeconds > 0 ? room.settings.nightSeconds * 1e3 : 0;
    room.phaseEndsAt = ms > 0 ? Date.now() + ms : 0;
    broadcastRoom(room);
    runBotNightActions(room);
    maybeAdvanceNightEarly(room);
    if (ms > 0) {
      room.timer = setTimeout(() => resolveNight(room), ms);
    }
    return;
  }
  if (phase === "MORNING_REPORT") {
    room.phaseEndsAt = Date.now() + 7e3;
    broadcastRoom(room);
    room.timer = setTimeout(() => enterPhase(room, "DAY_DISCUSSION"), 7e3);
    return;
  }
  if (phase === "DAY_DISCUSSION") {
    for (const p of room.players) {
      p.readyToSkip = false;
    }
    const ms = room.settings.discussionSeconds > 0 ? room.settings.discussionSeconds * 1e3 : 0;
    room.phaseEndsAt = ms > 0 ? Date.now() + ms : 0;
    room.messages.push({
      id: randomId("sys"),
      day: room.day,
      senderId: "system",
      senderName: "\u6751\u5185\u653E\u9001",
      isSystem: true,
      text: `${room.day}\u65E5\u76EE\u306E\u663C\u8B70\u8AD6\u304C\u30B9\u30BF\u30FC\u30C8\uFF01\u591C\u306E\u7D50\u679C\u3092\u5171\u6709\u3057\u3066\u3001\u4EBA\u72FC\u3068\u304A\u30D0\u30AB\u3092\u898B\u629C\u3053\u3046\uFF01`,
      timestamp: Date.now()
    });
    broadcastRoom(room);
    room.botChatTimer = setTimeout(() => {
      runBotDiscussionBurst(room);
    }, 1200);
    if (ms > 0) {
      room.timer = setTimeout(() => enterPhase(room, "DAY_VOTING"), ms);
    }
    return;
  }
  if (phase === "DAY_VOTING") {
    for (const p of room.players) {
      p.voteTargetId = null;
    }
    const ms = room.settings.votingSeconds > 0 ? room.settings.votingSeconds * 1e3 : 0;
    room.phaseEndsAt = ms > 0 ? Date.now() + ms : 0;
    broadcastRoom(room);
    runBotVotes(room);
    if (ms > 0) {
      room.timer = setTimeout(() => resolveDayVoting(room), ms);
    }
    return;
  }
  if (phase === "VOTE_RESULT") {
    room.phaseEndsAt = Date.now() + 6e3;
    broadcastRoom(room);
    room.timer = setTimeout(() => {
      const exiled = room.exiledPlayerId ? room.players.find((p) => p.id === room.exiledPlayerId) ?? null : null;
      if (checkWinCondition(room, exiled)) return;
      room.day += 1;
      enterPhase(room, "NIGHT_PHASE");
    }, 6e3);
  }
}
function maybeAdvanceNightEarly(room) {
  if (room.phase !== "NIGHT_PHASE") return;
  const actingAlive = room.players.filter(
    (p) => p.alive && FEIGN_ROLES[p.apparentRole].canActAtNight
  );
  const ready = actingAlive.every((p) => p.nightTargetId !== null);
  if (ready) {
    if (!room.earlyTimer) {
      const delay = actingAlive.length === 0 ? 1500 : 900;
      room.earlyTimer = setTimeout(() => {
        room.earlyTimer = null;
        if (room.phase !== "NIGHT_PHASE") return;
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
function maybeAdvanceVotingEarly(room) {
  if (room.phase !== "DAY_VOTING") return;
  const alive = room.players.filter((p) => p.alive);
  const ready = alive.every((p) => p.voteTargetId !== null);
  if (ready) {
    if (!room.earlyTimer) {
      room.earlyTimer = setTimeout(() => {
        room.earlyTimer = null;
        if (room.phase !== "DAY_VOTING") return;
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
function resolveNight(room) {
  if (room.phase !== "NIGHT_PHASE") return;
  clearRoomTimers(room);
  const alive = room.players.filter((p) => p.alive);
  const blockedIds = /* @__PURE__ */ new Set();
  const framedIds = /* @__PURE__ */ new Set();
  const healedIds = /* @__PURE__ */ new Set();
  const trappedVisitors = /* @__PURE__ */ new Map();
  for (const p of alive) {
    if (p.trueRole === "police" && p.nightTargetId) {
      blockedIds.add(p.nightTargetId);
    }
  }
  const trapHouseMap = /* @__PURE__ */ new Map();
  for (const p of alive) {
    if (p.trueRole === "trapper" && !blockedIds.has(p.id) && p.nightTargetId) {
      const arr = trapHouseMap.get(p.nightTargetId) ?? [];
      arr.push(p);
      trapHouseMap.set(p.nightTargetId, arr);
    }
  }
  for (const visitor of alive) {
    if (!visitor.nightTargetId || visitor.trueRole === "trapper") continue;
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
  for (const p of alive) {
    if (p.trueRole === "framer" && !blockedIds.has(p.id) && p.nightTargetId) {
      framedIds.add(p.nightTargetId);
    }
  }
  for (const p of alive) {
    if (p.trueRole === "doctor" && !blockedIds.has(p.id) && p.nightTargetId) {
      healedIds.add(p.nightTargetId);
    }
  }
  const morningNews = [];
  const deadTonight = /* @__PURE__ */ new Set();
  for (const attacker of alive) {
    if (attacker.trueRole !== "killer" && attacker.trueRole !== "serial_killer" || blockedIds.has(attacker.id) || !attacker.nightTargetId) {
      continue;
    }
    const victim = alive.find((v) => v.id === attacker.nightTargetId);
    if (!victim) continue;
    if (victim.trueRole === "bait") {
      deadTonight.add(attacker.id);
      attacker.deathReason = "BAITED";
      morningNews.push(
        `${attacker.name} \u306F\u30D9\u30A4\u30C8\u306E\u7F60\u306B\u98DB\u3073\u8FBC\u3093\u3067\u3057\u307E\u3044\u3001\u8FD4\u308A\u8A0E\u3061\u3067\u9000\u5834\u3057\u305F\uFF01\uFF08\u6B63\u4F53\uFF1A${FEIGN_ROLES[attacker.trueRole].name}\uFF09`
      );
      continue;
    }
    if (healedIds.has(victim.id)) {
      morningNews.push("\u6628\u591C\u3001\u8AB0\u304B\u304C\u8972\u6483\u3055\u308C\u305F\u304C\u3001\u533B\u8005\u306E\u7DCA\u6025\u6CBB\u7642\u306B\u3088\u308A\u4E00\u547D\u3092\u53D6\u308A\u7559\u3081\u305F\uFF01");
      continue;
    }
    if (!deadTonight.has(victim.id)) {
      deadTonight.add(victim.id);
      victim.deathReason = "KILLED";
      const roleLabel = victim.trueRole === "insane" ? `\u304A\u30D0\u30AB\uFF08\u81EA\u79F0\uFF1A${FEIGN_ROLES[victim.apparentRole].name}\uFF09` : FEIGN_ROLES[victim.trueRole].name;
      morningNews.push(`\u6628\u591C\u3001${victim.name} \u304C\u7121\u6B8B\u306B\u5012\u308C\u3066\u3044\u305F\u2026\uFF08\u6B63\u4F53\uFF1A${roleLabel}\uFF09`);
    }
  }
  if (morningNews.length === 0) {
    morningNews.push("\u6628\u591C\u306F\u8AB0\u3082\u5012\u308C\u308B\u3053\u3068\u306A\u304F\u3001\u9759\u304B\u306A\u671D\u3092\u8FCE\u3048\u305F\u3002");
  }
  for (const p of room.players) {
    if (deadTonight.has(p.id)) {
      p.alive = false;
      p.deathDay = room.day;
      p.revealedRoleOnDeath = p.apparentRole;
    }
  }
  const aliveKillers = room.players.filter((p) => p.alive && p.trueRole === "killer");
  if (aliveKillers.length === 0) {
    const aliveFramer = room.players.find((p) => p.alive && p.trueRole === "framer");
    if (aliveFramer) {
      aliveFramer.trueRole = "killer";
      aliveFramer.apparentRole = "killer";
      aliveFramer.nightLogs.push({
        day: room.day,
        text: "\u4EF2\u9593\u306E\u6BBA\u3057\u5C4B\u304C\u3044\u306A\u304F\u306A\u3063\u305F\u305F\u3081\u3001\u3042\u306A\u305F\u304C\u65B0\u305F\u306A\u300C\u6BBA\u3057\u5C4B\u300D\u306B\u6607\u683C\u3057\u307E\u3057\u305F\uFF01"
      });
    }
  }
  const allApparentRoles = [
    "investigator",
    "lookout",
    "tracker",
    "doctor",
    "police",
    "trapper",
    "bait",
    "killer",
    "framer",
    "insane"
  ];
  for (const p of alive) {
    if (deadTonight.has(p.id)) continue;
    if (blockedIds.has(p.id)) {
      p.nightLogs.push({
        day: room.day,
        text: "\u4ECA\u591C\u306F\u8B66\u5BDF\u306E\u8077\u52D9\u8CEA\u554F\u307E\u305F\u306F\u7F60\u306B\u8DB3\u6B62\u3081\u3055\u308C\u3001\u884C\u52D5\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u2026"
      });
      continue;
    }
    if (p.trueRole === "insane") {
      const target = alive.find((t) => t.id === p.nightTargetId);
      const targetName = target?.name ?? "\u8AB0\u304B";
      if (p.apparentRole === "investigator") {
        const fakePair = shuffle(allApparentRoles).slice(0, 2);
        p.nightLogs.push({
          day: room.day,
          text: `${targetName} \u306E\u8ABF\u67FB\u7D50\u679C\uFF1A\u3010${FEIGN_ROLES[fakePair[0]].name}\u3011\u307E\u305F\u306F\u3010${FEIGN_ROLES[fakePair[1]].name}\u3011`
        });
      } else if (p.apparentRole === "lookout") {
        const fakePool = shuffle(alive.filter((o) => o.id !== p.id));
        const fakeCount = Math.floor(Math.random() * 2);
        const fakeVisitors = fakePool.slice(0, fakeCount).map((x) => x.name);
        p.nightLogs.push({
          day: room.day,
          text: fakeVisitors.length > 0 ? `${targetName} \u306E\u5BB6\u3078\u306E\u8A2A\u554F\u8005\uFF1A${fakeVisitors.join("\u3001")}` : `${targetName} \u306E\u5BB6\u306B\u306F\u8AB0\u3082\u6765\u307E\u305B\u3093\u3067\u3057\u305F\u3002`
        });
      } else if (p.apparentRole === "tracker") {
        const fakeDest = shuffle(alive.filter((o) => o.id !== target?.id))[0];
        p.nightLogs.push({
          day: room.day,
          text: Math.random() < 0.7 && fakeDest ? `${targetName} \u306F\u4ECA\u591C\u300C${fakeDest.name}\u300D\u306E\u5BB6\u3092\u8A2A\u554F\u3057\u307E\u3057\u305F\u3002` : `${targetName} \u306F\u4ECA\u591C\u3069\u3053\u306B\u3082\u51FA\u304B\u3051\u307E\u305B\u3093\u3067\u3057\u305F\u3002`
        });
      } else if (p.apparentRole === "doctor") {
        p.nightLogs.push({
          day: room.day,
          text: `${targetName} \u306E\u5BB6\u306E\u524D\u3067\u4E00\u6669\u4E2D\u898B\u5F35\u308A\u307E\u3057\u305F\u3002`
        });
      } else if (p.apparentRole === "police") {
        p.nightLogs.push({
          day: room.day,
          text: `${targetName} \u306B\u8077\u52D9\u8CEA\u554F\u3092\u884C\u3044\u307E\u3057\u305F\u3002`
        });
      } else if (p.apparentRole === "trapper") {
        p.nightLogs.push({
          day: room.day,
          text: `${targetName} \u306E\u5BB6\u306B\u4ED5\u639B\u3051\u305F\u7F60\u306B\u306F\u8AB0\u3082\u304B\u304B\u308A\u307E\u305B\u3093\u3067\u3057\u305F\u3002`
        });
      }
      continue;
    }
    if (p.trueRole === "investigator" && p.nightTargetId) {
      const target = room.players.find((t) => t.id === p.nightTargetId);
      if (target) {
        const realRole = framedIds.has(target.id) ? "killer" : target.trueRole;
        const decoyCandidates = shuffle(allApparentRoles.filter((r) => r !== realRole));
        const pair = shuffle([realRole, decoyCandidates[0]]);
        p.nightLogs.push({
          day: room.day,
          text: `${target.name} \u306E\u8ABF\u67FB\u7D50\u679C\uFF1A\u3010${FEIGN_ROLES[pair[0]].name}\u3011\u307E\u305F\u306F\u3010${FEIGN_ROLES[pair[1]].name}\u3011`
        });
      }
    } else if (p.trueRole === "lookout" && p.nightTargetId) {
      const watched = room.players.find((t) => t.id === p.nightTargetId);
      const visitors = alive.filter((v) => v.id !== p.id && v.nightTargetId === p.nightTargetId).map((v) => v.name);
      p.nightLogs.push({
        day: room.day,
        text: visitors.length > 0 ? `${watched?.name ?? ""} \u306E\u5BB6\u3078\u306E\u8A2A\u554F\u8005\uFF1A${visitors.join("\u3001")}` : `${watched?.name ?? ""} \u306E\u5BB6\u306B\u306F\u4ECA\u591C\u8AB0\u3082\u6765\u307E\u305B\u3093\u3067\u3057\u305F\u3002`
      });
    } else if (p.trueRole === "tracker" && p.nightTargetId) {
      const followed = alive.find((t) => t.id === p.nightTargetId);
      const dest = followed?.nightTargetId ? room.players.find((t) => t.id === followed.nightTargetId) : null;
      p.nightLogs.push({
        day: room.day,
        text: dest ? `${followed?.name ?? ""} \u306F\u4ECA\u591C\u300C${dest.name}\u300D\u306E\u5BB6\u3092\u8A2A\u554F\u3057\u307E\u3057\u305F\u3002` : `${followed?.name ?? ""} \u306F\u4ECA\u591C\u3069\u3053\u306B\u3082\u51FA\u304B\u3051\u307E\u305B\u3093\u3067\u3057\u305F\u3002`
      });
    } else if (p.trueRole === "doctor" && p.nightTargetId) {
      const patient = room.players.find((t) => t.id === p.nightTargetId);
      p.nightLogs.push({
        day: room.day,
        text: `${patient?.name ?? ""} \u306E\u5BB6\u3092\u6CBB\u7642\u306E\u305F\u3081\u898B\u5B88\u308A\u307E\u3057\u305F\u3002`
      });
    } else if (p.trueRole === "police" && p.nightTargetId) {
      const suspect = room.players.find((t) => t.id === p.nightTargetId);
      p.nightLogs.push({
        day: room.day,
        text: `${suspect?.name ?? ""} \u306B\u8077\u52D9\u8CEA\u554F\u3057\u3001\u4ECA\u591C\u306E\u884C\u52D5\u3092\u6B62\u3081\u307E\u3057\u305F\u3002`
      });
    } else if (p.trueRole === "trapper" && p.nightTargetId) {
      const caught = trappedVisitors.get(p.id) ?? [];
      p.nightLogs.push({
        day: room.day,
        text: caught.length > 0 ? `\u7F60\u304C\u767A\u52D5\uFF01\u300C${caught.join("\u3001")}\u300D\u3092\u8DB3\u6B62\u3081\u3057\u307E\u3057\u305F\uFF01` : "\u4ED5\u639B\u3051\u305F\u7F60\u306B\u306F\u8AB0\u3082\u5F15\u3063\u304B\u304B\u308A\u307E\u305B\u3093\u3067\u3057\u305F\u3002"
      });
    }
  }
  room.morningEvents = morningNews;
  room.exiledPlayerId = null;
  if (checkWinCondition(room, null)) return;
  enterPhase(room, "MORNING_REPORT");
}
function resolveDayVoting(room) {
  if (room.phase !== "DAY_VOTING") return;
  clearRoomTimers(room);
  const alive = room.players.filter((p) => p.alive);
  const tally = /* @__PURE__ */ new Map();
  const records = [];
  for (const voter of alive) {
    const targetId = voter.voteTargetId ?? "SKIP";
    tally.set(targetId, (tally.get(targetId) ?? 0) + 1);
    const targetName = targetId === "SKIP" ? "\u30B9\u30AD\u30C3\u30D7" : room.players.find((p) => p.id === targetId)?.name ?? "\u4E0D\u660E";
    records.push({
      voterId: voter.id,
      voterName: voter.name,
      targetId,
      targetName
    });
  }
  let topVotes = 0;
  for (const count of tally.values()) {
    if (count > topVotes) topVotes = count;
  }
  const winners = Array.from(tally.entries()).filter(([, count]) => count === topVotes).map(([id]) => id);
  let exiled = null;
  if (winners.length === 1 && winners[0] !== "SKIP") {
    exiled = room.players.find((p) => p.id === winners[0]) ?? null;
    if (exiled) {
      exiled.alive = false;
      exiled.deathDay = room.day;
      exiled.deathReason = "EXILED";
      exiled.revealedRoleOnDeath = exiled.apparentRole;
    }
  }
  const summary = Array.from(tally.entries()).map(([targetId, count]) => ({
    targetId,
    targetName: targetId === "SKIP" ? "\u30B9\u30AD\u30C3\u30D7" : room.players.find((p) => p.id === targetId)?.name ?? "\u4E0D\u660E",
    count
  })).sort((a, b) => b.count - a.count);
  room.voteSummary = summary;
  room.voteResults = room.settings.anonymousVoting ? [] : records;
  room.exiledPlayerId = exiled ? exiled.id : null;
  enterPhase(room, "VOTE_RESULT");
}
var app = express();
app.use(express.json());
var server = http.createServer(app);
var wss = new WebSocketServer({ server, path: "/ws" });
wss.on("connection", (ws) => {
  ws.on("message", (raw) => {
    let event;
    try {
      event = JSON.parse(raw.toString());
    } catch {
      sendError(ws, "\u4E0D\u6B63\u306A\u30C7\u30FC\u30BF\u5F62\u5F0F\u3067\u3059\u3002");
      return;
    }
    if (event.type === "room:create") {
      const code = generateRoomCode();
      const playerId = randomId("p");
      const player = {
        id: playerId,
        name: event.name.trim().slice(0, 12) || "\u30DB\u30B9\u30C8",
        color: event.color,
        hat: event.hat,
        isBot: false,
        isHost: true,
        connected: true,
        ws,
        alive: true,
        trueRole: "investigator",
        apparentRole: "investigator",
        nightTargetId: null,
        nightLogs: [],
        voteTargetId: null,
        readyToSkip: false,
        voiceJoined: false,
        voiceMuted: false
      };
      const room2 = {
        code,
        phase: "LOBBY",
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
        botChatTimer: null
      };
      rooms.set(code, room2);
      socketSession.set(ws, { roomCode: code, playerId });
      broadcastRoom(room2);
      return;
    }
    if (event.type === "room:join") {
      const code = event.roomCode.replace(/[０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 65248)).replace(/\D/g, "").slice(0, 3);
      const room2 = rooms.get(code);
      if (!room2) {
        sendError(ws, `\u90E8\u5C4B\u30B3\u30FC\u30C9\u300C${code}\u300D\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3002`);
        return;
      }
      if (room2.phase !== "LOBBY") {
        sendError(ws, "\u3053\u306E\u90E8\u5C4B\u306F\u3059\u3067\u306B\u30B2\u30FC\u30E0\u9032\u884C\u4E2D\u3067\u3059\u3002");
        return;
      }
      if (room2.players.length >= 10) {
        sendError(ws, "\u3053\u306E\u90E8\u5C4B\u306F\u6E80\u54E1\uFF0810\u4EBA\uFF09\u3067\u3059\u3002");
        return;
      }
      const usedColors = new Set(room2.players.map((p) => p.color));
      const freeColor = Object.keys(PLAYER_COLORS).find((c) => !usedColors.has(c)) ?? event.color;
      const playerId = randomId("p");
      const player = {
        id: playerId,
        name: event.name.trim().slice(0, 12) || `\u6751\u4EBA${room2.players.length + 1}`,
        color: usedColors.has(event.color) ? freeColor : event.color,
        hat: event.hat,
        isBot: false,
        isHost: false,
        connected: true,
        ws,
        alive: true,
        trueRole: "investigator",
        apparentRole: "investigator",
        nightTargetId: null,
        nightLogs: [],
        voteTargetId: null,
        readyToSkip: false,
        voiceJoined: false,
        voiceMuted: false
      };
      room2.players.push(player);
      socketSession.set(ws, { roomCode: code, playerId });
      broadcastRoom(room2);
      return;
    }
    const session = socketSession.get(ws);
    if (!session) {
      sendError(ws, "\u90E8\u5C4B\u306B\u63A5\u7D9A\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002");
      return;
    }
    const room = rooms.get(session.roomCode);
    if (!room) {
      sendError(ws, "\u90E8\u5C4B\u304C\u5B58\u5728\u3057\u307E\u305B\u3093\u3002");
      return;
    }
    const actor = room.players.find((p) => p.id === session.playerId);
    if (!actor) return;
    switch (event.type) {
      case "lobby:update_profile": {
        if (room.phase !== "LOBBY") return;
        const colorTaken = room.players.some((p) => p.id !== actor.id && p.color === event.color);
        if (!colorTaken) actor.color = event.color;
        actor.hat = event.hat;
        if (event.name && event.name.trim()) {
          actor.name = event.name.trim().slice(0, 12);
        }
        broadcastRoom(room);
        break;
      }
      case "lobby:update_settings": {
        if (!actor.isHost || room.phase !== "LOBBY") return;
        room.settings = {
          ...room.settings,
          ...event.settings,
          roleCounts: event.settings.roleCounts ? { ...room.settings.roleCounts, ...event.settings.roleCounts } : room.settings.roleCounts
        };
        broadcastRoom(room);
        break;
      }
      case "lobby:add_bot": {
        if (!actor.isHost || room.phase !== "LOBBY") return;
        if (room.players.length >= 10) {
          sendError(ws, "\u6700\u5927\u4EBA\u6570\uFF0810\u4EBA\uFF09\u306B\u9054\u3057\u3066\u3044\u307E\u3059\u3002");
          return;
        }
        const usedColors = new Set(room.players.map((p) => p.color));
        const usedNames = new Set(room.players.map((p) => p.name));
        const freeColor = Object.keys(PLAYER_COLORS).find((c) => !usedColors.has(c)) ?? "red";
        const botName = BOT_NAME_POOL.find((n) => !usedNames.has(n)) ?? `\u30DC\u30C3\u30C8${room.players.length + 1}`;
        const hats = ["none", "detective", "cat", "propeller", "glasses", "beret", "leaf"];
        const bot = {
          id: randomId("bot"),
          name: botName,
          color: freeColor,
          hat: hats[Math.floor(Math.random() * hats.length)],
          isBot: true,
          isHost: false,
          connected: true,
          ws: null,
          alive: true,
          trueRole: "investigator",
          apparentRole: "investigator",
          nightTargetId: null,
          nightLogs: [],
          voteTargetId: null,
          readyToSkip: false,
          voiceJoined: false,
          voiceMuted: false
        };
        room.players.push(bot);
        broadcastRoom(room);
        break;
      }
      case "lobby:remove_bot": {
        if (!actor.isHost || room.phase !== "LOBBY") return;
        room.players = room.players.filter((p) => !(p.id === event.botId && p.isBot));
        broadcastRoom(room);
        break;
      }
      case "game:start": {
        if (!actor.isHost || room.phase !== "LOBBY") return;
        if (room.players.length < 4) {
          sendError(ws, "\u6700\u4F4E4\u4EBA\u5FC5\u8981\u3067\u3059\uFF08\u300CAI\u30DC\u30C3\u30C8\u3092\u8FFD\u52A0\u300D\u3067\u4EBA\u6570\u3092\u5897\u3084\u305B\u307E\u3059\uFF09\u3002");
          return;
        }
        const killerTotal = (room.settings.roleCounts.killer ?? 0) + (room.settings.roleCounts.serial_killer ?? 0);
        if (killerTotal < 1) {
          sendError(ws, "\u300C\u6BBA\u3057\u5C4B\u300D\u307E\u305F\u306F\u300C\u9023\u7D9A\u6BBA\u4EBA\u9B3C\u300D\u3092\u6700\u4F4E1\u67A0\u8A2D\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
          return;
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
        enterPhase(room, "ROLE_REVEAL");
        break;
      }
      case "game:ready_role_reveal": {
        if (room.phase !== "ROLE_REVEAL") return;
        actor.readyToSkip = !actor.readyToSkip;
        const connectedHumans = room.players.filter((p) => !p.isBot && p.connected);
        broadcastRoom(room);
        if (connectedHumans.length > 0 && connectedHumans.every((p) => p.readyToSkip)) {
          enterPhase(room, "NIGHT_PHASE");
        }
        break;
      }
      case "game:force_next_phase": {
        if (!actor.isHost) return;
        if (room.phase === "ROLE_REVEAL") {
          enterPhase(room, "NIGHT_PHASE");
        } else if (room.phase === "NIGHT_PHASE") {
          resolveNight(room);
        } else if (room.phase === "DAY_DISCUSSION") {
          enterPhase(room, "DAY_VOTING");
        } else if (room.phase === "DAY_VOTING") {
          resolveDayVoting(room);
        }
        break;
      }
      case "game:night_action": {
        if (room.phase !== "NIGHT_PHASE" || !actor.alive) return;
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
      case "game:chat": {
        if (room.phase !== "DAY_DISCUSSION" || !actor.alive) return;
        const text = event.text.trim().slice(0, 140);
        if (!text) return;
        room.messages.push({
          id: randomId("msg"),
          day: room.day,
          senderId: actor.id,
          senderName: actor.name,
          senderColor: actor.color,
          text,
          timestamp: Date.now()
        });
        broadcastRoom(room);
        if (!room.botChatTimer && room.players.some((p) => p.isBot && p.alive)) {
          room.botChatTimer = setTimeout(() => {
            room.botChatTimer = null;
            runBotDiscussionBurst(room, `${actor.name}: ${text}`);
          }, 1500);
        }
        break;
      }
      case "game:skip_discussion": {
        if (room.phase !== "DAY_DISCUSSION" || !actor.alive) return;
        actor.readyToSkip = !actor.readyToSkip;
        const aliveHumans = room.players.filter((p) => p.alive && !p.isBot);
        const skipped = aliveHumans.filter((p) => p.readyToSkip);
        broadcastRoom(room);
        if (aliveHumans.length > 0 && skipped.length >= Math.ceil(aliveHumans.length / 2)) {
          enterPhase(room, "DAY_VOTING");
        }
        break;
      }
      case "game:vote": {
        if (room.phase !== "DAY_VOTING" || !actor.alive) return;
        if (event.targetId === null) {
          actor.voteTargetId = null;
        } else if (event.targetId === "SKIP") {
          actor.voteTargetId = "SKIP";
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
      case "game:return_lobby": {
        if (!actor.isHost) return;
        clearRoomTimers(room);
        room.phase = "LOBBY";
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
      case "voice:state": {
        const wasJoined = actor.voiceJoined;
        actor.voiceJoined = Boolean(event.joined);
        actor.voiceMuted = Boolean(event.joined && event.muted);
        if (wasJoined && !actor.voiceJoined) {
          const leavePayload = {
            type: "voice:peer_left",
            peerId: actor.id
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
      case "voice:signal": {
        const target = room.players.find(
          (p) => p.id === event.targetId && !p.isBot && p.connected && p.ws
        );
        if (!target || !target.ws || target.ws.readyState !== WebSocket.OPEN) return;
        const relayPayload = {
          type: "voice:signal",
          fromId: actor.id,
          signal: event.signal
        };
        target.ws.send(JSON.stringify(relayPayload));
        break;
      }
    }
  });
  ws.on("close", () => {
    const session = socketSession.get(ws);
    if (!session) return;
    const room = rooms.get(session.roomCode);
    if (!room) return;
    const leaving = room.players.find((p) => p.id === session.playerId);
    if (!leaving) return;
    const wasVoiceJoined = leaving.voiceJoined;
    leaving.voiceJoined = false;
    leaving.voiceMuted = false;
    if (room.phase === "LOBBY") {
      room.players = room.players.filter((p) => p.id !== leaving.id);
      const remainingHumans = room.players.filter((p) => !p.isBot);
      if (remainingHumans.length === 0) {
        clearRoomTimers(room);
        rooms.delete(room.code);
        return;
      }
      if (leaving.isHost) {
        remainingHumans[0].isHost = true;
      }
    } else {
      leaving.connected = false;
      leaving.ws = null;
      const anyConnected = room.players.some((p) => !p.isBot && p.connected);
      if (!anyConnected) {
        clearRoomTimers(room);
        rooms.delete(room.code);
        return;
      }
    }
    if (wasVoiceJoined) {
      const leavePayload = {
        type: "voice:peer_left",
        peerId: leaving.id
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
async function startServer() {
  const PORT = Number(process.env.PORT) || 3e3;
  app.get("/healthz", (_req, res) => {
    res.status(200).send("ok");
  });
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Feign-style Obaka Jinro server running on http://0.0.0.0:${PORT}`);
  });
}
startServer();
