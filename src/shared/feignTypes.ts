export type Faction = 'INNOCENT' | 'IMPOSTOR' | 'NEUTRAL';

export type TrueRoleId =
  | 'insane'
  | 'investigator'
  | 'snitch'
  | 'lookout'
  | 'tracker'
  | 'doctor'
  | 'police'
  | 'trapper'
  | 'bait'
  | 'killer'
  | 'framer'
  | 'cleaner'
  | 'serial_killer'
  | 'bomber'
  | 'thief'
  | 'survivor'
  | 'jester';

export type ApparentRoleId = Exclude<TrueRoleId, 'insane'>;

export type FlexibleFactionRoleId =
  | 'snitch'
  | 'police'
  | 'trapper'
  | 'lookout'
  | 'investigator'
  | 'tracker';

export type RoleFactionSetting = 'INNOCENT' | 'IMPOSTOR' | 'RANDOM';

export type NightActionMode = 'ABILITY' | 'KILL';

export interface FactionCounts {
  INNOCENT: number;
  IMPOSTOR: number;
  NEUTRAL: number;
}

export type PlayerColorId =
  | 'red'
  | 'blue'
  | 'green'
  | 'yellow'
  | 'purple'
  | 'pink'
  | 'orange'
  | 'cyan'
  | 'white'
  | 'brown';

export type HatId = 'none' | 'crown' | 'detective' | 'cat' | 'propeller' | 'glasses' | 'beret' | 'leaf';

export type GamePhase =
  | 'LOBBY'
  | 'ROLE_SETUP'
  | 'ROLE_REVEAL'
  | 'NIGHT_PHASE'
  | 'MORNING_REPORT'
  | 'DAY_DISCUSSION'
  | 'DAY_VOTING'
  | 'VOTE_RESULT'
  | 'GAME_OVER';

export interface RoomSettings {
  roleCounts: Record<TrueRoleId, number>;
  roleFactions: Record<FlexibleFactionRoleId, RoleFactionSetting>;
  factionCounts: FactionCounts;
  nightSeconds: number;
  discussionSeconds: number;
  votingSeconds: number;
  anonymousVoting: boolean;
}

export interface PublicPlayer {
  id: string;
  name: string;
  color: PlayerColorId;
  hat: HatId;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  alive: boolean;
  deathDay?: number;
  deathReason?: 'KILLED' | 'EXILED' | 'BAITED';
  revealedRoleOnDeath?: ApparentRoleId;
  revealedFactionOnDeath?: Faction;
  roleCleanedOnDeath?: boolean;
  hasActedNight?: boolean;
  hasVotedDay?: boolean;
  readyToSkip?: boolean;
  voiceJoined?: boolean;
  voiceMuted?: boolean;
}

export interface ChatMessage {
  id: string;
  day: number;
  senderId: string;
  senderName: string;
  senderColor?: PlayerColorId;
  isSystem?: boolean;
  text: string;
  timestamp: number;
}

export interface VoteTallyItem {
  voterId: string;
  voterName: string;
  targetId: string | 'SKIP';
  targetName: string;
}

export interface VoteSummaryItem {
  targetId: string | 'SKIP';
  targetName: string;
  count: number;
}

export interface PrivatePlayerState {
  myId: string;
  apparentRole: ApparentRoleId;
  trueRole: TrueRoleId;
  myFaction: Faction;
  impostorTeammates: Array<{ id: string; name: string }>;
  nightTargetId: string | null;
  nightActionMode: NightActionMode;
  myVoteTargetId: string | 'SKIP' | null;
  nightLogs: Array<{ day: number; text: string }>;
  abilityUsesLeft?: number;
  bombedTargetIds?: string[];
}

export interface GameOverRevealItem {
  id: string;
  name: string;
  color: PlayerColorId;
  hat: HatId;
  trueRole: TrueRoleId;
  apparentRole: ApparentRoleId;
  faction: Faction;
  alive: boolean;
}

export interface PublicRoomState {
  roomCode: string;
  phase: GamePhase;
  day: number;
  phaseEndsAt: number;
  settings: RoomSettings;
  players: PublicPlayer[];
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
}

export interface VoiceSignalPayload {
  kind: 'offer' | 'answer' | 'ice';
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}

export type ClientToServerEvent =
  | { type: 'room:create'; name: string; color: PlayerColorId; hat: HatId }
  | { type: 'room:join'; roomCode: string; name: string; color: PlayerColorId; hat: HatId }
  | { type: 'room:rejoin'; roomCode: string; playerId: string; reconnectToken: string }
  | { type: 'room:leave' }
  | { type: 'lobby:update_profile'; color: PlayerColorId; hat: HatId; name?: string }
  | { type: 'lobby:update_settings'; settings: Partial<RoomSettings> }
  | { type: 'lobby:add_bot' }
  | { type: 'lobby:remove_bot'; botId: string }
  | { type: 'lobby:enter_role_setup' }
  | { type: 'lobby:back_to_lobby' }
  | { type: 'game:start' }
  | { type: 'game:ready_role_reveal' }
  | { type: 'game:force_next_phase' }
  | { type: 'game:night_action'; targetId: string | null; mode?: NightActionMode }
  | { type: 'game:chat'; text: string }
  | { type: 'game:skip_discussion' }
  | { type: 'game:vote'; targetId: string | 'SKIP' | null }
  | { type: 'game:return_lobby' }
  | { type: 'voice:state'; joined: boolean; muted: boolean }
  | { type: 'voice:signal'; targetId: string; signal: VoiceSignalPayload };

export type ServerToClientEvent =
  | {
      type: 'room:state';
      state: PublicRoomState;
      privateState: PrivatePlayerState | null;
      myId: string;
      reconnectToken?: string;
    }
  | { type: 'room:error'; message: string }
  | { type: 'room:rejoin_failed'; message: string }
  | { type: 'voice:signal'; fromId: string; signal: VoiceSignalPayload }
  | { type: 'voice:peer_left'; peerId: string };
