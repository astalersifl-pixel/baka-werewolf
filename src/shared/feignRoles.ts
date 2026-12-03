import {
  ApparentRoleId,
  FactionCounts,
  FlexibleFactionRoleId,
  HatId,
  PlayerColorId,
  RoleFactionSetting,
  TrueRoleId,
} from './feignTypes';

export type RoleIconId =
  | 'dizzy'
  | 'search'
  | 'megaphone'
  | 'eye'
  | 'footprints'
  | 'heart-pulse'
  | 'shield-alert'
  | 'triangle-alert'
  | 'anchor'
  | 'skull'
  | 'theater'
  | 'spray-can'
  | 'flame'
  | 'bomb'
  | 'hand'
  | 'shield-check'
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
  selfOnly?: boolean;
  maxUses?: number;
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
  snitch: {
    id: 'snitch',
    name: 'スニッチ（密告者）',
    shortLabel: 'スニッチ',
    faction: 'INNOCENT',
    factionLabel: '無実陣営',
    summary: '夜に1人の家を密告調査し、2択ではなく「正確な1つの役職名」を見抜く！（1試合2回まで）',
    nightInstruction: '正体をピンポイントで見抜きたい家をクリックしてください（残り回数消費）。',
    canActAtNight: true,
    maxUses: 2,
    badgeColor: '#0891B2',
    surfaceHex: '#ECFEFF',
    borderHex: '#67E8F9',
    inkHex: '#164E63',
    iconId: 'megaphone',
    motto: '確かな密告で一点透視',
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
    summary: '夜に「偽の証拠を仕込む」か「相手を殺す（襲撃）」かを選んで行動できる！',
    nightInstruction: '下のモード切替で「効果」か「殺害」を選び、対象の家をクリックしてください。',
    canActAtNight: true,
    badgeColor: '#EA580C',
    surfaceHex: '#FFF7ED',
    borderHex: '#FDBA74',
    inkHex: '#7C2D12',
    iconId: 'theater',
    motto: '偽の証拠で村を撹乱',
  },
  cleaner: {
    id: 'cleaner',
    name: 'クリーナー（掃除屋）',
    shortLabel: '掃除屋',
    faction: 'IMPOSTOR',
    factionLabel: '人狼陣営',
    summary: '夜に「死体を掃除して正体を隠す」か「相手を殺す（襲撃）」かを選んで行動できる！',
    nightInstruction: '下のモード切替で「効果」か「殺害」を選び、対象の家をクリックしてください。',
    canActAtNight: true,
    badgeColor: '#B91C1C',
    surfaceHex: '#FEF2F2',
    borderHex: '#FCA5A5',
    inkHex: '#7F1D1D',
    iconId: 'spray-can',
    motto: '証拠も正体も綺麗に消す',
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
  bomber: {
    id: 'bomber',
    name: 'ボマー（爆弾魔）',
    shortLabel: '爆弾魔',
    faction: 'NEUTRAL',
    factionLabel: '中立陣営',
    summary: '他人の家に爆弾を仕掛け、自分の家を選ぶと仕掛けた全爆弾を一斉起爆！最後の1人になれば単独勝利！',
    nightInstruction: '他人の家＝爆弾を設置 ／ 自分の家＝設置済みの爆弾を一斉起爆！',
    canActAtNight: true,
    canSelfTarget: true,
    badgeColor: '#D97706',
    surfaceHex: '#FFFBEB',
    borderHex: '#FCD34D',
    inkHex: '#78350F',
    iconId: 'bomb',
    motto: 'まとめて吹っ飛ばす爆破狂',
  },
  thief: {
    id: 'thief',
    name: 'シーフ（泥棒）',
    shortLabel: '泥棒',
    faction: 'NEUTRAL',
    factionLabel: '中立陣営',
    summary: '夜に1人を襲って倒し、その相手の役職と陣営をそっくり奪い取って変身する！',
    nightInstruction: '倒して役職を奪いたいプレイヤーの家をクリックしてください。',
    canActAtNight: true,
    badgeColor: '#4F46E5',
    surfaceHex: '#EEF2FF',
    borderHex: '#A5B4FC',
    inkHex: '#312E81',
    iconId: 'hand',
    motto: '狙った役職を丸ごと強奪',
  },
  survivor: {
    id: 'survivor',
    name: 'サバイバー',
    shortLabel: 'サバイバー',
    faction: 'NEUTRAL',
    factionLabel: '中立陣営',
    summary: 'どの陣営が勝ってもゲーム終了時に生存していれば勝利！夜に自分の家で3回まで防弾ベストを使える。',
    nightInstruction: '自分の家をクリックすると今夜だけ襲撃・爆発を防ぐベストを着用します。',
    canActAtNight: true,
    canSelfTarget: true,
    selfOnly: true,
    maxUses: 3,
    badgeColor: '#0F766E',
    surfaceHex: '#F0FDFA',
    borderHex: '#5EEAD4',
    inkHex: '#134E4A',
    iconId: 'shield-check',
    motto: '誰が勝っても生き残れば勝ち',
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
  'snitch',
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
  { id: 'snitch', label: 'スニッチCO', color: '#A5F3FC' },
  { id: 'lookout', label: '監視者CO', color: '#99F6E4' },
  { id: 'tracker', label: '追跡者CO', color: '#A7F3D0' },
  { id: 'doctor', label: '医者CO', color: '#DCFCE7' },
  { id: 'police', label: '警察CO', color: '#BFDBFE' },
  { id: 'trapper', label: '罠師CO', color: '#FEF08A' },
  { id: 'insane', label: 'おバカ疑い', color: '#FDE68A' },
  { id: 'suspect', label: '人狼・クロ疑い', color: '#FECACA' },
];

export const FLEXIBLE_FACTION_ROLE_IDS: FlexibleFactionRoleId[] = [
  'snitch',
  'police',
  'trapper',
  'lookout',
  'investigator',
  'tracker',
];

export function isFlexibleFactionRole(roleId: TrueRoleId): roleId is FlexibleFactionRoleId {
  return (FLEXIBLE_FACTION_ROLE_IDS as readonly string[]).includes(roleId);
}

export const DEFAULT_ROLE_FACTIONS: Record<FlexibleFactionRoleId, RoleFactionSetting> = {
  snitch: 'INNOCENT',
  police: 'INNOCENT',
  trapper: 'INNOCENT',
  lookout: 'INNOCENT',
  investigator: 'INNOCENT',
  tracker: 'INNOCENT',
};

export const ROLE_FACTION_SETTING_LABELS: Record<RoleFactionSetting, string> = {
  INNOCENT: '無実',
  IMPOSTOR: '人狼',
  RANDOM: 'ランダム',
};

export const DEFAULT_FACTION_COUNTS: FactionCounts = {
  INNOCENT: 2,
  IMPOSTOR: 1,
  NEUTRAL: 1,
};

export const DEFAULT_ROLE_COUNTS: Record<TrueRoleId, number> = {
  insane: 1,
  investigator: 1,
  snitch: 0,
  lookout: 1,
  tracker: 1,
  doctor: 1,
  police: 1,
  trapper: 0,
  bait: 0,
  killer: 1,
  framer: 0,
  cleaner: 0,
  serial_killer: 0,
  bomber: 0,
  thief: 0,
  survivor: 0,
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
      snitch: 0,
      lookout: 1,
      tracker: 1,
      doctor: 1,
      police: 1,
      trapper: 0,
      bait: 0,
      killer: 1,
      framer: 0,
      cleaner: 0,
      serial_killer: 0,
      bomber: 0,
      thief: 0,
      survivor: 0,
      jester: 1,
    },
  },
  {
    id: 'feign_full',
    label: 'Feign新役職入り',
    counts: {
      insane: 1,
      investigator: 1,
      snitch: 1,
      lookout: 1,
      tracker: 0,
      doctor: 1,
      police: 0,
      trapper: 0,
      bait: 0,
      killer: 1,
      framer: 0,
      cleaner: 1,
      serial_killer: 0,
      bomber: 1,
      thief: 1,
      survivor: 1,
      jester: 0,
    },
  },
  {
    id: 'chaos',
    label: 'おバカ増量カオス',
    counts: {
      insane: 2,
      investigator: 1,
      snitch: 1,
      lookout: 1,
      tracker: 1,
      doctor: 1,
      police: 0,
      trapper: 1,
      bait: 1,
      killer: 1,
      framer: 1,
      cleaner: 0,
      serial_killer: 1,
      bomber: 0,
      thief: 0,
      survivor: 1,
      jester: 1,
    },
  },
  {
    id: 'info_war',
    label: 'ガチ情報戦',
    counts: {
      insane: 1,
      investigator: 1,
      snitch: 1,
      lookout: 1,
      tracker: 1,
      doctor: 1,
      police: 1,
      trapper: 1,
      bait: 1,
      killer: 1,
      framer: 1,
      cleaner: 1,
      serial_killer: 0,
      bomber: 0,
      thief: 0,
      survivor: 0,
      jester: 0,
    },
  },
];

