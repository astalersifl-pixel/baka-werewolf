export type Faction = 'INNOCENT' | 'IMPOSTOR' | 'NEUTRAL';

export type TrueRoleId =
  | 'insane'
  | 'investigator'
  | 'lookout'
  | 'tracker'
  | 'doctor'
  | 'police'
  | 'trapper'
  | 'bait'
  | 'killer'
  | 'framer'
  | 'serial_killer'
  | 'jester';

export type ApparentRoleId = Exclude<TrueRoleId, 'insane'>;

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
  | 'ROLE_REVEAL'
  | 'NIGHT_PHASE'
  | 'MORNING_REPORT'
  | 'DAY_DISCUSSION'
  | 'DAY_VOTING'
  | 'VOTE_RESULT'
  | 'GAME_OVER';

export interface RoomSettings {
  roleCounts: Record<TrueRoleId, number>;
  nightSeconds: number;
  discussionSeconds: number;
  votingSeconds: number;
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
  hasActedNight?: boolean;
  hasVotedDay?: boolean;
  readyToSkip?: boolean;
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

export interface PrivatePlayerState {
  myId: string;
  apparentRole: ApparentRoleId;
  trueRole: TrueRoleId;
  impostorTeammates: Array<{ id: string; name: string }>;
  nightTargetId: string | null;
  nightLogs: Array<{ day: number; text: string }>;
}

export interface GameOverRevealItem {
  id: string;
  name: string;
  color: PlayerColorId;
  hat: HatId;
  trueRole: TrueRoleId;
  apparentRole: ApparentRoleId;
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
  exiledPlayerId: string | null;
  winnerFaction: Faction | 'JESTER' | null;
  winnerMessage: string | null;
  gameOverReveal: GameOverRevealItem[] | null;
  aiError: string | null;
}

export type ClientToServerEvent =
  | { type: 'room:create'; name: string; color: PlayerColorId; hat: HatId }
  | { type: 'room:join'; roomCode: string; name: string; color: PlayerColorId; hat: HatId }
  | { type: 'lobby:update_profile'; color: PlayerColorId; hat: HatId; name?: string }
  | { type: 'lobby:update_settings'; settings: Partial<RoomSettings> }
  | { type: 'lobby:add_bot' }
  | { type: 'lobby:remove_bot'; botId: string }
  | { type: 'game:start' }
  | { type: 'game:night_action'; targetId: string | null }
  | { type: 'game:chat'; text: string }
  | { type: 'game:skip_discussion' }
  | { type: 'game:vote'; targetId: string | 'SKIP' }
  | { type: 'game:return_lobby' };

export type ServerToClientEvent =
  | { type: 'room:state'; state: PublicRoomState; privateState: PrivatePlayerState | null; myId: string }
  | { type: 'room:error'; message: string };
