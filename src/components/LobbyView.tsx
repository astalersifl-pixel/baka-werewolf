import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  Check,
  Copy,
  Crown,
  LogIn,
  Mic,
  MicOff,
  Minus,
  Play,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { VoiceChatController } from '../hooks/useVoiceChat';
import {
  DEFAULT_FACTION_COUNTS,
  DEFAULT_ROLE_FACTIONS,
  FEIGN_ROLES,
  HAT_OPTIONS,
  isFlexibleFactionRole,
  PLAYER_COLORS,
  ROLE_FACTION_SETTING_LABELS,
  ROLE_PRESETS,
} from '../shared/feignRoles';
import {
  ClientToServerEvent,
  FactionCounts,
  FlexibleFactionRoleId,
  HatId,
  PlayerColorId,
  PublicRoomState,
  RoleFactionSetting,
  TrueRoleId,
} from '../shared/feignTypes';
import { FeignAvatar } from './FeignAvatar';
import { RoleMedallion } from './RoleCard';
import { VoiceChatBar } from './VoiceChatBar';

interface LobbyViewProps {
  roomState: PublicRoomState | null;
  myId: string | null;
  initialRoomCode: string;
  voice: VoiceChatController;
  onSendEvent: (ev: ClientToServerEvent) => void;
  onOpenRules: () => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  roomState,
  myId,
  initialRoomCode,
  voice,
  onSendEvent,
  onOpenRules,
}) => {
  const [name, setName] = useState('むらびと');
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [color, setColor] = useState<PlayerColorId>('red');
  const [hat, setHat] = useState<HatId>('detective');
  const [copied, setCopied] = useState(false);
  const [bannerError, setBannerError] = useState(false);

  const me = roomState?.players.find((p) => p.id === myId) ?? null;
  const isHost = Boolean(me?.isHost);

  const handleCopyInvite = () => {
    if (!roomState) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${roomState.roomCode}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (roomState && me) {
    const usedColors = new Set(
      roomState.players.filter((p) => p.id !== me.id).map((p) => p.color)
    );
    const counts = roomState.settings.roleCounts;
    const roleFactions = roomState.settings.roleFactions ?? DEFAULT_ROLE_FACTIONS;
    const factionCounts: FactionCounts = roomState.settings.factionCounts ?? DEFAULT_FACTION_COUNTS;
    const totalRoleSlots = (Object.values(counts) as number[]).reduce((sum, n) => sum + n, 0);
    const totalFactionSlots =
      (factionCounts.INNOCENT ?? 0) +
      (factionCounts.IMPOSTOR ?? 0) +
      (factionCounts.NEUTRAL ?? 0);

    const playerTotal = roomState.players.length;
    const targetImp = Math.min(playerTotal, Math.max(0, factionCounts.IMPOSTOR ?? 0));
    const targetNeu = Math.min(
      playerTotal - targetImp,
      Math.max(0, factionCounts.NEUTRAL ?? 0)
    );
    const targetInn = Math.max(0, playerTotal - targetImp - targetNeu);

    const neutralKillerInPool =
      (counts.serial_killer ?? 0) + (counts.bomber ?? 0) + (counts.thief ?? 0);
    const hasNeutralPoolConfigured =
      neutralKillerInPool + (counts.survivor ?? 0) + (counts.jester ?? 0) > 0;
    const missingKillerSetup =
      targetImp < 1 && (targetNeu < 1 || (hasNeutralPoolConfigured && neutralKillerInPool < 1));

    const updateFactionCount = (key: keyof FactionCounts, delta: number) => {
      if (!isHost) return;
      const current = factionCounts[key] ?? 0;
      const next = Math.max(0, Math.min(10, current + delta));
      onSendEvent({
        type: 'lobby:update_settings',
        settings: {
          factionCounts: { ...factionCounts, [key]: next },
        },
      });
    };

    const matchFactionToPlayers = () => {
      if (!isHost) return;
      const imp = Math.min(playerTotal, Math.max(0, factionCounts.IMPOSTOR ?? 0));
      const neu = Math.min(playerTotal - imp, Math.max(0, factionCounts.NEUTRAL ?? 0));
      const inn = Math.max(0, playerTotal - imp - neu);
      onSendEvent({
        type: 'lobby:update_settings',
        settings: {
          factionCounts: { INNOCENT: inn, IMPOSTOR: imp, NEUTRAL: neu },
        },
      });
    };

    const updateRoleCount = (roleId: TrueRoleId, delta: number) => {
      if (!isHost) return;
      const current = counts[roleId] ?? 0;
      const next = Math.max(0, Math.min(4, current + delta));
      onSendEvent({
        type: 'lobby:update_settings',
        settings: {
          roleCounts: { ...counts, [roleId]: next },
        },
      });
    };

    const updateRoleFaction = (roleId: FlexibleFactionRoleId, faction: RoleFactionSetting) => {
      if (!isHost) return;
      onSendEvent({
        type: 'lobby:update_settings',
        settings: {
          roleFactions: { ...roleFactions, [roleId]: faction },
        },
      });
    };

    const applyPreset = (presetCounts: Record<TrueRoleId, number>) => {
      if (!isHost) return;
      onSendEvent({
        type: 'lobby:update_settings',
        settings: { roleCounts: { ...presetCounts } },
      });
    };

    if (roomState.phase === 'ROLE_SETUP') {
      return (
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8 text-slate-900 shadow-2xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <p className="text-xs font-bold text-emerald-800 font-mono-num">
                  ステップ 2 / 2 · 部屋コード：{roomState.roomCode} · 参加 {roomState.players.length}人
                </p>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl text-slate-900">
                  役職の設定
                </h1>
                <p className="mt-1 text-xs text-slate-600">
                  {isHost
                    ? 'この村に入れる役職と人数を決めて、ゲームを開始してください。'
                    : 'ホストが役職を設定しています。開始までお待ちください。'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onOpenRules}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer min-h-[42px]"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>ルール確認</span>
                </button>

                {isHost && (
                  <button
                    type="button"
                    onClick={() => onSendEvent({ type: 'lobby:back_to_lobby' })}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer min-h-[42px]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>時間・見た目設定に戻る</span>
                  </button>
                )}

                {isHost && (
                  <button
                    type="button"
                    onClick={() => onSendEvent({ type: 'game:start' })}
                    disabled={roomState.players.length < 4 || missingKillerSetup}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-45 cursor-pointer min-h-[44px]"
                  >
                    <Play className="h-4 w-4" />
                    <span>ゲームスタート</span>
                  </button>
                )}
              </div>
            </div>

            <VoiceChatBar
              players={roomState.players}
              myId={me.id}
              voice={voice}
              variant="lobby"
            />

            {/* Summary of Time, Voting & Faction Count Settings */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-700 font-medium">
                <span>
                  夜の行動：
                  <strong className="font-mono-num text-slate-900">
                    {roomState.settings.nightSeconds === 0
                      ? '無制限'
                      : `${roomState.settings.nightSeconds}秒`}
                  </strong>
                </span>
                <span>
                  昼の議論：
                  <strong className="font-mono-num text-slate-900">
                    {roomState.settings.discussionSeconds === 0
                      ? '無制限'
                      : `${roomState.settings.discussionSeconds}秒`}
                  </strong>
                </span>
                <span>
                  投票：
                  <strong className="font-mono-num text-slate-900">
                    {roomState.settings.votingSeconds === 0
                      ? '無制限'
                      : `${roomState.settings.votingSeconds}秒`}
                  </strong>
                </span>
                <span>
                  投票公開：
                  <strong className="text-slate-900">
                    {roomState.settings.anonymousVoting ? '匿名（非公開）' : '誰の票か公開'}
                  </strong>
                </span>
                <span>
                  陣営人数：
                  <strong className="font-mono-num text-slate-900">
                    無実{targetInn} / 人狼{targetImp} / 中立{targetNeu}
                  </strong>
                </span>
              </div>
              {isHost && (
                <button
                  type="button"
                  onClick={() => onSendEvent({ type: 'lobby:back_to_lobby' })}
                  className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
                >
                  時間やメンバーを変更する
                </button>
              )}
            </div>

            {/* Presets + Status */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    入れる役職と人数の設定
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isHost
                      ? 'プリセットを選ぶか、各役職の ＋／− で人数を調整してください。'
                      : 'ホストが役職をカスタマイズ中です。'}
                  </p>
                </div>

                {isHost && (
                  <div className="flex flex-wrap gap-1.5">
                    {ROLE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyPreset(preset.counts)}
                        className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                  missingKillerSetup
                    ? 'border-red-300 bg-red-50 text-red-900'
                    : totalFactionSlots === roomState.players.length
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-amber-200 bg-amber-50 text-amber-950'
                }`}
              >
                <span className="font-mono-num font-bold mr-2">
                  配分目標：無実 {targetInn}人 · 人狼 {targetImp}人 · 中立 {targetNeu}人（候補枠 {totalRoleSlots}）
                </span>
                {missingKillerSetup
                  ? '※「人狼陣営」を1人以上にするか、中立陣営に「連続殺人鬼」「ボマー」「シーフ」を入れてください。'
                  : 'この下の役職プールから各陣営の人数分がランダムに配られます（不足分は自動補充）。'}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Object.values(FEIGN_ROLES).map((role) => {
                  const qty = counts[role.id] ?? 0;
                  const isFlex = isFlexibleFactionRole(role.id);
                  const flexSetting: RoleFactionSetting | null = isFlexibleFactionRole(role.id)
                    ? (roleFactions[role.id] ?? 'INNOCENT')
                    : null;

                  const cardSurface =
                    flexSetting === 'IMPOSTOR'
                      ? '#FEF2F2'
                      : flexSetting === 'RANDOM'
                      ? '#FAF5FF'
                      : role.surfaceHex;
                  const cardBorder =
                    flexSetting === 'IMPOSTOR'
                      ? '#FCA5A5'
                      : flexSetting === 'RANDOM'
                      ? '#D8B4FE'
                      : role.borderHex;
                  const factionTextColor =
                    flexSetting === 'IMPOSTOR'
                      ? '#7F1D1D'
                      : flexSetting === 'RANDOM'
                      ? '#6B21A8'
                      : role.inkHex;
                  const factionText =
                    flexSetting === 'IMPOSTOR'
                      ? '人狼陣営（設定）'
                      : flexSetting === 'RANDOM'
                      ? '無実 / 人狼 ランダム'
                      : role.factionLabel;

                  return (
                    <div
                      key={role.id}
                      className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 transition-colors ${
                        qty > 0 ? '' : 'border-slate-200 bg-slate-50 opacity-80'
                      }`}
                      style={
                        qty > 0
                          ? {
                              backgroundColor: cardSurface,
                              borderColor: cardBorder,
                            }
                          : undefined
                      }
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <RoleMedallion
                            roleId={role.id}
                            faction={flexSetting === 'IMPOSTOR' ? 'IMPOSTOR' : undefined}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">{role.name}</p>
                            <p
                              className="text-[11px] font-bold truncate"
                              style={{ color: qty > 0 ? factionTextColor : '#64748B' }}
                            >
                              {factionText}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={!isHost || qty <= 0}
                            onClick={() => updateRoleCount(role.id, -1)}
                            aria-label={`${role.name}を減らす`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-5 text-center font-mono-num text-sm font-bold text-slate-900">
                            {qty}
                          </span>
                          <button
                            type="button"
                            disabled={!isHost || qty >= 4}
                            onClick={() => updateRoleCount(role.id, 1)}
                            aria-label={`${role.name}を増やす`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-[11px] leading-relaxed text-slate-600">{role.summary}</p>

                      {isFlex && (
                        <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                          <span className="text-[11px] font-bold text-slate-600">陣営</span>
                          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 gap-0.5">
                            {(['INNOCENT', 'IMPOSTOR', 'RANDOM'] as const).map((opt) => {
                              const active = flexSetting === opt;
                              const activeClass =
                                opt === 'IMPOSTOR'
                                  ? 'bg-red-600 text-white'
                                  : opt === 'RANDOM'
                                  ? 'bg-purple-600 text-white'
                                  : 'bg-emerald-700 text-white';
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  disabled={!isHost}
                                  onClick={() =>
                                    updateRoleFaction(role.id as FlexibleFactionRoleId, opt)
                                  }
                                  className={`rounded-md px-2 py-1 text-[11px] font-bold transition-colors cursor-pointer disabled:cursor-default ${
                                    active ? activeClass : 'text-slate-600 hover:bg-slate-100'
                                  }`}
                                >
                                  {ROLE_FACTION_SETTING_LABELS[opt]}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {isHost ? (
                <>
                  <button
                    type="button"
                    onClick={() => onSendEvent({ type: 'lobby:back_to_lobby' })}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-100 cursor-pointer min-h-[44px]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>時間・見た目設定に戻る</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendEvent({ type: 'game:start' })}
                    disabled={roomState.players.length < 4 || missingKillerSetup}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-45 cursor-pointer min-h-[46px]"
                  >
                    <Play className="h-4 w-4" />
                    <span>この役職でゲームスタート</span>
                  </button>
                </>
              ) : (
                <p className="w-full text-center text-sm font-bold text-slate-600 py-2">
                  ホストが「ゲームスタート」を押すと始まります…
                </p>
              )}
            </div>
          </section>
        </main>
      );
    }

    return (
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
        <section className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8 text-slate-900 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="text-xs font-bold text-emerald-800 font-mono-num">
                ステップ 1 / 2 · 部屋コード：{roomState.roomCode} · {roomState.players.length}/10人
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl text-slate-900">
                おバカ村のロビー
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenRules}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer min-h-[42px]"
              >
                <BookOpen className="h-4 w-4" />
                <span>ルール確認</span>
              </button>

              <button
                type="button"
                onClick={handleCopyInvite}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer min-h-[42px]"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? '招待URLをコピーしました' : '招待リンクをコピー'}</span>
              </button>

              {isHost && (
                <button
                  type="button"
                  onClick={() => onSendEvent({ type: 'lobby:enter_role_setup' })}
                  disabled={roomState.players.length < 4}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-45 cursor-pointer min-h-[44px]"
                >
                  <span>役職設定へ進む</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-5">
            <VoiceChatBar
              players={roomState.players}
              myId={me.id}
              voice={voice}
              variant="lobby"
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            {/* Left: Player Roster */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-800">
                  参加メンバー（最低4人から開始可能）
                </h2>
                {isHost && (
                  <button
                    type="button"
                    disabled={roomState.players.length >= 10}
                    onClick={() => onSendEvent({ type: 'lobby:add_bot' })}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-45 cursor-pointer min-h-[40px]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>AIボットを追加</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {roomState.players.map((p) => {
                  const col = PLAYER_COLORS[p.color];
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FeignAvatar color={p.color} hat={p.hat} size={38} />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate flex items-center gap-1">
                            <span>{p.name}</span>
                            {p.isHost && <Crown className="h-3.5 w-3.5 text-amber-500 shrink-0" />}
                            {p.isBot && <Bot className="h-3.5 w-3.5 text-slate-500 shrink-0" />}
                            {p.voiceJoined &&
                              (p.voiceMuted ? (
                                <MicOff className="h-3.5 w-3.5 text-red-500 shrink-0" />
                              ) : (
                                <Mic
                                  className={`h-3.5 w-3.5 shrink-0 ${
                                    voice.speakingIds.has(p.id)
                                      ? 'text-emerald-600'
                                      : 'text-slate-400'
                                  }`}
                                />
                              ))}
                          </p>
                          <p className="text-xs text-slate-500">
                            {col.label}の家 · {p.isBot ? 'AIボット' : p.id === me.id ? 'あなた' : 'プレイヤー'}
                          </p>
                        </div>
                      </div>

                      {isHost && p.isBot && (
                        <button
                          type="button"
                          onClick={() => onSendEvent({ type: 'lobby:remove_bot', botId: p.id })}
                          aria-label={`${p.name}を削除`}
                          className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: 1. Appearance -> 2. Night & Game Time Settings -> 3. Proceed to Role Setup */}
            <div className="lg:col-span-7 space-y-5">
              {/* My Color & Hat Customization */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">あなたの見た目（色・帽子）</p>
                  <span className="text-xs font-bold text-slate-500">
                    {PLAYER_COLORS[me.color].label}の家
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(PLAYER_COLORS) as PlayerColorId[]).map((cId) => {
                    const taken = usedColors.has(cId);
                    const active = me.color === cId;
                    return (
                      <button
                        key={cId}
                        type="button"
                        disabled={taken}
                        onClick={() =>
                          onSendEvent({
                            type: 'lobby:update_profile',
                            color: cId,
                            hat: me.hat,
                          })
                        }
                        title={PLAYER_COLORS[cId].label}
                        className={`h-7 w-7 rounded-lg border-2 transition-transform cursor-pointer disabled:opacity-25 ${
                          active ? 'border-slate-900 scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: PLAYER_COLORS[cId].fill }}
                      />
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {HAT_OPTIONS.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() =>
                        onSendEvent({
                          type: 'lobby:update_profile',
                          color: me.color,
                          hat: h.id,
                        })
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                        me.hat === h.id
                          ? 'border-emerald-800 bg-emerald-900 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Timers & Voting Rules (Right after Appearance) */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="text-sm font-bold text-slate-900">
                    時間・投票ルールの設定
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isHost
                      ? '夜の行動時間や議論時間を決めたあと、次の画面で役職を設定します。'
                      : 'ホストが時間やルールを設定中です。'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">夜の行動時間</span>
                    <div className="flex flex-wrap gap-1">
                      {[20, 30, 45, 0].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            onSendEvent({
                              type: 'lobby:update_settings',
                              settings: { nightSeconds: sec },
                            })
                          }
                          className={`rounded-lg px-2.5 py-1.5 font-bold font-mono-num cursor-pointer disabled:cursor-default ${
                            roomState.settings.nightSeconds === sec
                              ? 'bg-emerald-800 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {sec === 0 ? '無制限' : `${sec}秒`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">昼の議論時間</span>
                    <div className="flex flex-wrap gap-1">
                      {[60, 90, 120, 0].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            onSendEvent({
                              type: 'lobby:update_settings',
                              settings: { discussionSeconds: sec },
                            })
                          }
                          className={`rounded-lg px-2.5 py-1.5 font-bold font-mono-num cursor-pointer disabled:cursor-default ${
                            roomState.settings.discussionSeconds === sec
                              ? 'bg-emerald-800 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {sec === 0 ? '無制限' : `${sec}秒`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">投票時間</span>
                    <div className="flex flex-wrap gap-1">
                      {[20, 30, 45, 0].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            onSendEvent({
                              type: 'lobby:update_settings',
                              settings: { votingSeconds: sec },
                            })
                          }
                          className={`rounded-lg px-2.5 py-1.5 font-bold font-mono-num cursor-pointer disabled:cursor-default ${
                            roomState.settings.votingSeconds === sec
                              ? 'bg-emerald-800 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {sec === 0 ? '無制限' : `${sec}秒`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">投票の公開設定</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={!isHost}
                        onClick={() =>
                          onSendEvent({
                            type: 'lobby:update_settings',
                            settings: { anonymousVoting: false },
                          })
                        }
                        className={`rounded-lg px-2.5 py-1.5 font-bold cursor-pointer disabled:cursor-default ${
                          !roomState.settings.anonymousVoting
                            ? 'bg-emerald-800 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        誰の票か公開
                      </button>
                      <button
                        type="button"
                        disabled={!isHost}
                        onClick={() =>
                          onSendEvent({
                            type: 'lobby:update_settings',
                            settings: { anonymousVoting: true },
                          })
                        }
                        className={`rounded-lg px-2.5 py-1.5 font-bold cursor-pointer disabled:cursor-default ${
                          roomState.settings.anonymousVoting
                            ? 'bg-emerald-800 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        匿名（非公開）
                      </button>
                    </div>
                  </div>
                </div>

                {/* Faction Headcount Controls */}
                <div className="border-t border-slate-100 pt-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-900">陣営ごとの人数設定</p>
                      <p className="text-[11px] text-slate-500">
                        <span className="font-mono-num font-bold text-slate-700">
                          設定合計 {totalFactionSlots}人 / 参加 {playerTotal}人
                        </span>
                        {totalFactionSlots !== playerTotal && '（差額は無実陣営で自動調整）'}
                      </p>
                    </div>

                    {isHost && totalFactionSlots !== playerTotal && (
                      <button
                        type="button"
                        onClick={matchFactionToPlayers}
                        className="rounded-lg border border-emerald-700/30 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                      >
                        参加人数（{playerTotal}人）に合わせる
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        {
                          key: 'INNOCENT',
                          label: '無実陣営',
                          surface: 'border-emerald-200 bg-emerald-50/70',
                          text: 'text-emerald-900',
                        },
                        {
                          key: 'IMPOSTOR',
                          label: '人狼陣営',
                          surface: 'border-red-200 bg-red-50/70',
                          text: 'text-red-900',
                        },
                        {
                          key: 'NEUTRAL',
                          label: '中立陣営',
                          surface: 'border-purple-200 bg-purple-50/70',
                          text: 'text-purple-900',
                        },
                      ] as const
                    ).map((item) => {
                      const val = factionCounts[item.key] ?? 0;
                      return (
                        <div
                          key={item.key}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 ${item.surface}`}
                        >
                          <span className={`text-xs font-bold ${item.text}`}>{item.label}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={!isHost || val <= 0}
                              onClick={() => updateFactionCount(item.key, -1)}
                              aria-label={`${item.label}を減らす`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-6 text-center font-mono-num text-sm font-bold text-slate-900">
                              {val}
                            </span>
                            <button
                              type="button"
                              disabled={!isHost || val >= 10}
                              onClick={() => updateFactionCount(item.key, 1)}
                              aria-label={`${item.label}を増やす`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {(factionCounts.IMPOSTOR ?? 0) + (factionCounts.NEUTRAL ?? 0) < 1 && (
                    <p className="text-[11px] font-bold text-red-700">
                      ※ 人狼陣営または中立陣営を最低1人以上設定してください。
                    </p>
                  )}
                </div>

                <p className="text-[11px] text-slate-500">
                  ※ 開始時の「役職の確認」は常に時間無制限です。行動や投票は同じ対象をもう一度クリックするとキャンセルできます。
                </p>
              </div>

              {/* Next Step Action Card */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
                <p className="text-xs text-slate-600">
                  {roomState.players.length < 4
                    ? `あと ${4 - roomState.players.length} 人参加する（またはAIボットを追加する）と役職設定へ進めます。`
                    : isHost
                    ? '時間設定が終わったら、別画面で入れる役職を設定してゲームを開始します。'
                    : 'ホストが「役職設定へ進む」を押すと次の画面へ移動します。'}
                </p>
                {isHost && (
                  <button
                    type="button"
                    onClick={() => onSendEvent({ type: 'lobby:enter_role_setup' })}
                    disabled={roomState.players.length < 4}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-45 cursor-pointer min-h-[44px] shrink-0"
                  >
                    <span>次へ：役職を設定する</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:py-7 space-y-5">
      {/* Hero + Create / Join Room */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 sm:p-7 text-slate-900 shadow-2xl flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl leading-tight text-slate-900">
              おバカ人狼
            </h1>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
              夜に家々を訪問して調査・追跡・護衛・襲撃！でも「自分が正常だと思い込んでいるおバカ」が嘘の情報を流すかも…。
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 rounded-xl border border-slate-200 bg-white p-3.5 items-center">
            <div className="sm:col-span-3 flex flex-col items-center gap-1">
              <FeignAvatar color={color} hat={hat} size={66} />
              <span className="text-xs font-bold text-slate-500">
                {PLAYER_COLORS[color].label}の家
              </span>
            </div>

            <div className="sm:col-span-9 space-y-2.5">
              <div>
                <label htmlFor="player-name" className="block text-xs font-bold text-slate-700 mb-1">
                  プレイヤー名
                </label>
                <input
                  id="player-name"
                  type="text"
                  maxLength={12}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none min-h-[40px]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(PLAYER_COLORS) as PlayerColorId[]).map((cId) => (
                  <button
                    key={cId}
                    type="button"
                    onClick={() => setColor(cId)}
                    aria-label={PLAYER_COLORS[cId].label}
                    className={`h-6 w-6 rounded-md border-2 cursor-pointer ${
                      color === cId ? 'border-slate-900 scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: PLAYER_COLORS[cId].fill }}
                  />
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {HAT_OPTIONS.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setHat(h.id)}
                    className={`rounded-lg border px-2 py-1 text-xs font-bold cursor-pointer ${
                      hat === h.id
                        ? 'border-emerald-800 bg-emerald-900 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onSendEvent({ type: 'room:create', name, color, hat })}
              className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-500 transition-colors cursor-pointer min-h-[46px]"
            >
              <UserPlus className="h-4 w-4" />
              <span>新しい村（部屋）を作る</span>
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!joinCode.trim()) return;
                onSendEvent({
                  type: 'room:join',
                  roomCode: joinCode,
                  name,
                  color,
                  hat,
                });
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={3}
                value={joinCode}
                onChange={(e) =>
                  setJoinCode(
                    e.target.value
                      .replace(/[０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0))
                      .replace(/\D/g, '')
                      .slice(0, 3)
                  )
                }
                placeholder="3桁数字"
                className="w-28 rounded-xl border border-slate-300 bg-white px-3 py-2 text-center font-mono-num text-sm font-bold text-slate-900 focus:border-emerald-700 focus:outline-none min-h-[46px]"
              />
              <button
                type="submit"
                disabled={joinCode.length !== 3}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-45 cursor-pointer min-h-[46px]"
              >
                <LogIn className="h-4 w-4" />
                <span>参加</span>
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-white/15 bg-[#08241B] shadow-2xl flex flex-col">
          <div className="relative flex-1 min-h-[240px]">
            {!bannerError ? (
              <img
                src="/src/assets/images/game_village_banner_1795788143018.jpg"
                alt="村の広場で議論する住人たち"
                referrerPolicy="no-referrer"
                onError={() => setBannerError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full bg-emerald-950" />
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white space-y-1">
              <p className="text-xs font-bold text-amber-300">
                1人でAIボットと練習も、友達と通信対戦もOK
              </p>
              <p className="text-sm font-bold leading-snug">
                「部屋を作る」→「AIボットを追加」なら1人ですぐに遊べます！
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Rules & Roles Strip */}
      <section className="rounded-2xl border border-white/15 bg-[#08241B]/90 px-5 py-4 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs flex-1">
          <div>
            <p className="font-bold text-amber-300">01. 「おバカ」は自覚ゼロ</p>
            <p className="mt-0.5 text-emerald-100/80">普通の役職に見えて、実は嘘の結果が返ってくる！</p>
          </div>
          <div>
            <p className="font-bold text-amber-300">02. 夜の家訪問システム</p>
            <p className="mt-0.5 text-emerald-100/80">誰が誰の家に行ったかを監視・追跡して嘘を見抜く。</p>
          </div>
          <div>
            <p className="font-bold text-amber-300">03. 推理メモ帳で整理</p>
            <p className="mt-0.5 text-emerald-100/80">
              {Object.keys(FEIGN_ROLES).length}種類の役職COをメモしながら投票で追放しよう。
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenRules}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer shrink-0 min-h-[42px]"
        >
          <BookOpen className="h-4 w-4" />
          <span>詳しいルール・全{Object.keys(FEIGN_ROLES).length}役職を見る</span>
        </button>
      </section>
    </main>
  );
};
