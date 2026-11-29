import { ApparentRoleId, HatId, PlayerColorId, TrueRoleId } from './feignTypes';

export type RoleIconId =
  | 'dizzy'
  | 'search'
  | 'eye'
  | 'footprints'
  | 'heart-pulse'
  | 'shield-alert'
  | 'triangle-alert'
  | 'anchor'
  | 'skull'
  | 'theater'
  | 'flame'
  | 'sparkles';

export interface RoleMeta {
  id: TrueRoleId;
  name: string;
  shortLabel: string;
  faction: 'INNOCENT' | 'IMPOSTOR' | 'NEUTRAL';
  factionLabel: string;
  summary: string;
  nightInstruction: string;
  canActAtNight: boolean;
  canSelfTarget?: boolean;
  badgeColor: string;
  surfaceHex: string;
  borderHex: string;
  inkHex: string;
  iconId: RoleIconId;
  motto: string;
}

export const FEIGN_ROLES: Record<TrueRoleId, RoleMeta> = {
  insane: {
    id: 'insane',
    name: 'おバカ',
    shortLabel: 'おバカ',
    faction: 'INNOCENT',
    factionLabel: '無実陣営（おバカ）',
    summary: '自分では普通の調査系役職だと思い込んでいるが、能力が壊れておりデタラメな結果を受け取ってしまう！',
    nightInstruction: '誰かの家を訪問して能力を使います（本人は正常だと思っている）。',
    canActAtNight: true,
    badgeColor: '#D97706',
    surfaceHex: '#FFFBEB',
    borderHex: '#FCD34D',
    inkHex: '#78350F',
    iconId: 'dizzy',
    motto: '本人だけ気づかない迷探偵',
  },
  investigator: {
    id: 'investigator',
    name: '調査員',
    shortLabel: '調査員',
    faction: 'INNOCENT',
    factionLabel: '無実陣営',
    summary: '夜に1人の家を調べ、その人の役職候補を2つ見抜く（1つが本物、1つがダミー）。',
    nightInstruction: '役職の候補を調べたい家をクリックしてください。',
    canActAtNight: true,
    badgeColor: '#0284C7',
    surfaceHex: '#F0F9FF',
    borderHex: '#7DD3FC',
    inkHex: '#0C4A6E',
    iconId: 'search',
    motto: '2択の真実を暴く',
  },
  lookout: {
    id: 'lookout',
    name: '監視者',
    shortLabel: '監視者',
    faction: 'INNOCENT',
    factionLabel: '無実陣営',
    summary: '夜に1つの家を張り込み、今夜その家を訪問したプレイヤーを全員目撃する。',
    nightInstruction: '誰が訪れるか張り込みたい家をクリックしてください。',
    canActAtNight: true,
    badgeColor: '#0D9488',
    surfaceHex: '#F0FDFA',
    borderHex: '#5EEAD4',
    inkHex: '#134E4A',
    iconId: 'eye',
    motto: '闇夜の訪問者を見逃さない',
  },
  tracker: {
    id: 'tracker',
    name: '追跡者',
    shortLabel: '追跡者',
    faction: 'INNOCENT',
    factionLabel: '無実陣営',
    summary: '夜に1人を尾行し、その人が今夜どの家を訪問したかを突き止める。',
    nightInstruction: '今夜の行き先を尾行したいプレイヤーの家をクリックしてください。',
    canActAtNight: true,
    badgeColor: '#059669',
    surfaceHex: '#ECFDF5',
    borderHex: '#6EE7B7',
    inkHex: '#064E3B',
    iconId: 'footprints',
    motto: '足跡を辿り行き先を特定',
  },
  doctor: {
    id: 'doctor',
    name: '医者',
    shortLabel: '医者',
    faction: 'INNOCENT',
    factionLabel: '無実陣営',
    summary: '夜に1人の家へ駆けつけ、襲撃から命を救うことができる。',
    nightInstruction: '今夜治療して守りたいプレイヤーの家をクリックしてください。',
    canActAtNight: true,
    canSelfTarget: true,
    badgeColor: '#16A34A',
    surfaceHex: '#F0FDF4',
    borderHex: '#86EFAC',
    inkHex: '#14532D',
    iconId: 'heart-pulse',
    motto: 'どんな夜襲も緊急治療',
  },
  police: {
    id: 'police',
    name: '警察',
    shortLabel: '警察',
    faction: 'INNOCENT',
    factionLabel: '無実陣営',
    summary: '夜に1人の家へ職務質問に向かい、今夜の行動（キルや能力）を封じる。',
    nightInstruction: '今夜の行動をブロックしたいプレイヤーの家をクリックしてください。',
    canActAtNight: true,
    badgeColor: '#2563EB',
    surfaceHex: '#EFF6FF',
    borderHex: '#93C5FD',
    inkHex: '#1E3A8A',
    iconId: 'shield-alert',
    motto: '夜の不審者を職務質問',
  },
  trapper: {
    id: 'trapper',
    name: '罠師',
    shortLabel: '罠師',
    faction: 'INNOCENT',
    factionLabel: '無実陣営',
    summary: '夜に1つの家の前にトラップを仕掛け、訪問してきた者を捕まえて足止めする。',
    nightInstruction: 'トラップを仕掛けたい家をクリックしてください。',
    canActAtNight: true,
    canSelfTarget: true,
    badgeColor: '#CA8A04',
    surfaceHex: '#FEFCE8',
    borderHex: '#FDE047',
    inkHex: '#713F12',
    iconId: 'triangle-alert',
    motto: '玄関に罠を張る職人',
  },
  bait: {
    id: 'bait',
    name: 'ベイト（おとり）',
    shortLabel: 'ベイト',
    faction: 'INNOCENT',
    factionLabel: '無実陣営',
    summary: '夜にキルしようと襲ってきた人狼や殺人鬼を返り討ちにして道連れにする！',
    nightInstruction: 'パッシブ能力のため夜の訪問は不要です。',
    canActAtNight: false,
    badgeColor: '#65A30D',
    surfaceHex: '#F7FEE7',
    borderHex: '#BEF264',
    inkHex: '#365314',
    iconId: 'anchor',
    motto: '襲ってきた者を道連れに',
  },
  killer: {
    id: 'killer',
    name: '殺し屋（人狼）',
    shortLabel: '殺し屋',
    faction: 'IMPOSTOR',
    factionLabel: '人狼陣営',
    summary: '夜に誰かの家へ忍び込み、住民を排除する。仲間と協力して村を乗っ取ろう。',
    nightInstruction: '今夜排除したいプレイヤーの家をクリックしてください。',
    canActAtNight: true,
    badgeColor: '#DC2626',
    surfaceHex: '#FEF2F2',
    borderHex: '#FCA5A5',
    inkHex: '#7F1D1D',
    iconId: 'skull',
    motto: '村に潜む冷酷な捕食者',
  },
  framer: {
    id: 'framer',
    name: '偽装屋',
    shortLabel: '偽装屋',
    faction: 'IMPOSTOR',
    factionLabel: '人狼陣営',
    summary: '夜に誰かの家へ偽の証拠を仕込み、調査員に「人狼系」と誤認させる。',
    nightInstruction: '偽の証拠を植え付けたい家をクリックしてください。',
    canActAtNight: true,
    badgeColor: '#EA580C',
    surfaceHex: '#FFF7ED',
    borderHex: '#FDBA74',
    inkHex: '#7C2D12',
    iconId: 'theater',
    motto: '偽の証拠で村を撹乱',
  },
  serial_killer: {
    id: 'serial_killer',
    name: '連続殺人鬼',
    shortLabel: '殺人鬼',
    faction: 'NEUTRAL',
    factionLabel: '中立陣営',
    summary: '人狼とも村人とも敵対する一匹狼。毎晩1人を襲撃し、最後まで生き残れば単独勝利！',
    nightInstruction: '今夜襲撃したいプレイヤーの家をクリックしてください。',
    canActAtNight: true,
    badgeColor: '#9333EA',
    surfaceHex: '#FAF5FF',
    borderHex: '#D8B4FE',
    inkHex: '#581C87',
    iconId: 'flame',
    motto: '誰にも味方しない一匹狼',
  },
  jester: {
    id: 'jester',
    name: '道化師（てるてる）',
    shortLabel: '道化師',
    faction: 'NEUTRAL',
    factionLabel: '中立陣営',
    summary: '昼の投票で追放された瞬間に単独勝利！怪しまれる絶妙な発言で吊られよう。',
    nightInstruction: '夜の能力はありません。昼の処刑を狙いましょう。',
    canActAtNight: false,
    badgeColor: '#DB2777',
    surfaceHex: '#FDF2F8',
    borderHex: '#F9A8D4',
    inkHex: '#831843',
    iconId: 'sparkles',
    motto: '吊られた瞬間に逆転勝利',
  },
};

export const INSANE_DISGUISE_POOL: ApparentRoleId[] = [
  'investigator',
  'lookout',
  'tracker',
  'doctor',
  'police',
  'trapper',
];

export const PLAYER_COLORS: Record<
  PlayerColorId,
  { label: string; fill: string; roof: string; text: string }
> = {
  red: { label: 'あか', fill: '#EF4444', roof: '#B91C1C', text: '#FFFFFF' },
  blue: { label: 'あお', fill: '#3B82F6', roof: '#1D4ED8', text: '#FFFFFF' },
  green: { label: 'みどり', fill: '#22C55E', roof: '#15803D', text: '#FFFFFF' },
  yellow: { label: 'きいろ', fill: '#FACC15', roof: '#CA8A04', text: '#0F172A' },
  purple: { label: 'むらさき', fill: '#A855F7', roof: '#7E22CE', text: '#FFFFFF' },
  pink: { label: 'ピンク', fill: '#EC4899', roof: '#BE185D', text: '#FFFFFF' },
  orange: { label: 'オレンジ', fill: '#F97316', roof: '#C2410C', text: '#FFFFFF' },
  cyan: { label: 'みずいろ', fill: '#06B6D4', roof: '#0E7490', text: '#FFFFFF' },
  white: { label: 'しろ', fill: '#F1F5F9', roof: '#94A3B8', text: '#0F172A' },
  brown: { label: 'ちゃいろ', fill: '#A16207', roof: '#713F12', text: '#FFFFFF' },
};

export const HAT_OPTIONS: Array<{ id: HatId; label: string }> = [
  { id: 'none', label: 'なし' },
  { id: 'crown', label: '王冠' },
  { id: 'detective', label: '探偵帽' },
  { id: 'cat', label: 'ネコ耳' },
  { id: 'propeller', label: 'プロペラ' },
  { id: 'glasses', label: '丸メガネ' },
  { id: 'beret', label: 'ベレー帽' },
  { id: 'leaf', label: 'はっぱ' },
];

export const BOT_NAME_POOL = [
  'モチ',
  'ぽんず',
  'ごま塩',
  'わらび',
  'タルト',
  'おでん',
  'きなこ',
  'マロン',
  'ちくわ',
  'プリン',
];

export const MEMO_TAG_OPTIONS: Array<{ id: string; label: string; color: string }> = [
  { id: 'none', label: '未メモ', color: '#E2E8F0' },
  { id: 'clear', label: '確定シロ', color: '#BBF7D0' },
  { id: 'investigator', label: '調査員CO', color: '#BAE6FD' },
  { id: 'lookout', label: '監視者CO', color: '#99F6E4' },
  { id: 'tracker', label: '追跡者CO', color: '#A7F3D0' },
  { id: 'doctor', label: '医者CO', color: '#DCFCE7' },
  { id: 'police', label: '警察CO', color: '#BFDBFE' },
  { id: 'trapper', label: '罠師CO', color: '#FEF08A' },
  { id: 'insane', label: 'おバカ疑い', color: '#FDE68A' },
  { id: 'suspect', label: '人狼・クロ疑い', color: '#FECACA' },
];

export const DEFAULT_ROLE_COUNTS: Record<TrueRoleId, number> = {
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
  jester: 1,
};

export const ROLE_PRESETS: Array<{
  id: string;
  label: string;
  counts: Record<TrueRoleId, number>;
}> = [
  {
    id: 'standard',
    label: '標準バランス',
    counts: {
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
      jester: 1,
    },
  },
  {
    id: 'chaos',
    label: 'おバカ増量カオス',
    counts: {
      insane: 2,
      investigator: 2,
      lookout: 1,
      tracker: 1,
      doctor: 1,
      police: 0,
      trapper: 1,
      bait: 1,
      killer: 1,
      framer: 1,
      serial_killer: 1,
      jester: 1,
    },
  },
  {
    id: 'info_war',
    label: 'ガチ情報戦',
    counts: {
      insane: 1,
      investigator: 1,
      lookout: 1,
      tracker: 1,
      doctor: 1,
      police: 1,
      trapper: 1,
      bait: 1,
      killer: 2,
      framer: 1,
      serial_killer: 0,
      jester: 0,
    },
  },
];

