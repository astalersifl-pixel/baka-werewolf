import React, { useState } from 'react';
import {
  BookOpen,
  Bot,
  Check,
  Copy,
  Crown,
  LogIn,
  Minus,
  Play,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  FEIGN_ROLES,
  HAT_OPTIONS,
  PLAYER_COLORS,
  ROLE_PRESETS,
} from '../shared/feignRoles';
import {
  ClientToServerEvent,
  HatId,
  PlayerColorId,
  PublicRoomState,
  TrueRoleId,
} from '../shared/feignTypes';
import { FeignAvatar } from './FeignAvatar';

interface LobbyViewProps {
  roomState: PublicRoomState | null;
  myId: string | null;
  initialRoomCode: string;
  onSendEvent: (ev: ClientToServerEvent) => void;
  onOpenRules: () => void;
  sectionRefs: {
    howto: React.RefObject<HTMLElement | null>;
    roles: React.RefObject<HTMLElement | null>;
  };
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  roomState,
  myId,
  initialRoomCode,
  onSendEvent,
  onOpenRules,
  sectionRefs,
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
    const totalRoleSlots = (Object.values(counts) as number[]).reduce((sum, n) => sum + n, 0);
    const killerTotal = (counts.killer ?? 0) + (counts.serial_killer ?? 0);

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

    const applyPreset = (presetCounts: Record<TrueRoleId, number>) => {
      if (!isHost) return;
      onSendEvent({
        type: 'lobby:update_settings',
        settings: { roleCounts: { ...presetCounts } },
      });
    };

    return (
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
        <section className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8 text-slate-900 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="text-xs font-bold text-emerald-800 font-mono-num">
                部屋コード：{roomState.roomCode} · {roomState.players.length}/10人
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
                  onClick={() => onSendEvent({ type: 'game:start' })}
                  disabled={roomState.players.length < 4 || killerTotal < 1}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-45 cursor-pointer min-h-[44px]"
                >
                  <Play className="h-4 w-4" />
                  <span>ゲームスタート</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Player Roster + Profile Customization */}
            <div className="lg:col-span-5 space-y-5">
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

              {/* My Color & Hat Customization */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <p className="text-xs font-bold text-slate-700">あなたの見た目（色・帽子）</p>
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
            </div>

            {/* Right: Granular Role Pool Configurator + Timer Settings */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    入れる役職と人数の設定
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isHost
                      ? 'どの役職を何人入れるか自由にカスタマイズできます。'
                      : 'ホストが設定中です。開始までお待ちください。'}
                  </p>
                </div>

                {isHost && (
                  <div className="flex flex-wrap gap-1.5">
                    {ROLE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyPreset(preset.counts)}
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Status summary for total role slots vs player count */}
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                  killerTotal < 1
                    ? 'border-red-300 bg-red-50 text-red-900'
                    : totalRoleSlots === roomState.players.length
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-amber-200 bg-amber-50 text-amber-950'
                }`}
              >
                <span className="font-mono-num font-bold mr-2">
                  設定枠 {totalRoleSlots} / 参加 {roomState.players.length}人
                </span>
                {killerTotal < 1
                  ? '※「殺し屋」または「連続殺人鬼」を最低1枠入れてください。'
                  : totalRoleSlots === roomState.players.length
                  ? '参加人数とピッタリ一致！設定通りの役職が全員に配られます。'
                  : totalRoleSlots > roomState.players.length
                  ? '設定枠が多いため、この候補プールからランダムに抽選して配布されます。'
                  : `不足している ${roomState.players.length - totalRoleSlots} 枠は、開始時に無実役職から自動補充されます。`}
              </div>

              {/* Per-Role +/- grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {Object.values(FEIGN_ROLES).map((role) => {
                  const qty = counts[role.id] ?? 0;
                  return (
                    <div
                      key={role.id}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 transition-colors ${
                        qty > 0
                          ? 'border-slate-300 bg-white'
                          : 'border-slate-200 bg-slate-50 opacity-75'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-xs font-bold text-slate-900 truncate">{role.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{role.factionLabel}</p>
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
                  );
                })}
              </div>

              {/* Timers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">夜の行動時間</span>
                  <div className="flex gap-1">
                    {[20, 30, 45].map((sec) => (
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
                        className={`rounded-lg px-2.5 py-1.5 font-bold font-mono-num cursor-pointer ${
                          roomState.settings.nightSeconds === sec
                            ? 'bg-emerald-800 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {sec}秒
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">昼の議論時間</span>
                  <div className="flex gap-1">
                    {[60, 90, 120].map((sec) => (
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
                        className={`rounded-lg px-2.5 py-1.5 font-bold font-mono-num cursor-pointer ${
                          roomState.settings.discussionSeconds === sec
                            ? 'bg-emerald-800 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {sec}秒
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12 space-y-14">
      {/* Hero + Create / Join Room */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8 text-slate-900 shadow-2xl flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-bold text-emerald-800">
              Feign風リアルタイムおバカ人狼 · オンライン部屋＆AIボット対戦対応
            </p>
            <h1 className="font-display text-3xl sm:text-4xl leading-tight text-slate-900 [text-wrap:balance]">
              自分が「おバカ」だと気づけない！？騙し合いと勘違いの村へようこそ
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              夜に村の家々を訪問して調査・追跡・護衛・襲撃！でも村の中には「自分が正常な調査役だと思い込んでいるおバカ」が紛れ込んでいるかも…。
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 rounded-xl border border-slate-200 bg-white p-4 items-center">
            <div className="sm:col-span-3 flex flex-col items-center gap-1">
              <FeignAvatar color={color} hat={hat} size={74} />
              <span className="text-xs font-bold text-slate-500">
                {PLAYER_COLORS[color].label}の家
              </span>
            </div>

            <div className="sm:col-span-9 space-y-3">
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
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none min-h-[42px]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(PLAYER_COLORS) as PlayerColorId[]).map((cId) => (
                  <button
                    key={cId}
                    type="button"
                    onClick={() => setColor(cId)}
                    aria-label={PLAYER_COLORS[cId].label}
                    className={`h-7 w-7 rounded-md border-2 cursor-pointer ${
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
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer ${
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
              className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3.5 text-sm font-bold text-white hover:bg-red-500 transition-colors cursor-pointer min-h-[48px]"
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
                maxLength={4}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="部屋コード"
                className="w-28 rounded-xl border border-slate-300 bg-white px-3 py-2 text-center font-mono-num text-sm font-bold uppercase text-slate-900 focus:border-emerald-700 focus:outline-none min-h-[48px]"
              />
              <button
                type="submit"
                disabled={!joinCode.trim()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-45 cursor-pointer min-h-[48px]"
              >
                <LogIn className="h-4 w-4" />
                <span>参加</span>
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-white/15 bg-[#08241B] shadow-2xl flex flex-col">
          <div className="relative flex-1 min-h-[260px]">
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
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white space-y-1.5">
              <p className="text-xs font-bold text-amber-300">
                1人でAIボットと練習も、友達と通信対戦もOK
              </p>
              <p className="text-sm font-bold leading-snug">
                「部屋を作る」→「AIボットを追加」なら1人ですぐにFeignの駆け引きを遊べます！
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How to Play Feign */}
      <section ref={sectionRefs.howto} className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl text-white">Feign式「おバカ人狼」のルール</h2>
          <button
            type="button"
            onClick={onOpenRules}
            className="text-xs font-bold text-amber-300 hover:underline cursor-pointer"
          >
            詳細ルール・勝利条件を開く
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-white/15 bg-[#08241B]/90 p-6 text-white">
            <p className="font-mono-num text-xs font-bold text-amber-300">01. 「おバカ」は自覚ゼロ！</p>
            <h3 className="mt-2 text-lg font-bold">嘘の結果を本気で信じる恐怖</h3>
            <p className="mt-2 text-sm leading-relaxed text-emerald-100/80">
              おバカに選ばれた人は、画面上「調査員」や「監視者」など普通の役職に見えます。しかし夜の結果がすべてデタラメ！誰が本当におバカなのか推理しよう。
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-[#08241B]/90 p-6 text-white">
            <p className="font-mono-num text-xs font-bold text-amber-300">02. 夜の家訪問システム</p>
            <h3 className="mt-2 text-lg font-bold">誰が誰の家に行ったかが鍵</h3>
            <p className="mt-2 text-sm leading-relaxed text-emerald-100/80">
              夜はマップ上の家をクリックして訪問！監視者（家を見張る）や追跡者（尾行する）の証言を突き合わせると、殺し屋の嘘がボロボロ見えてきます。
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-[#08241B]/90 p-6 text-white">
            <p className="font-mono-num text-xs font-bold text-amber-300">03. 推理メモ帳で整理</p>
            <h3 className="mt-2 text-lg font-bold">COとクロ白をタグ付け</h3>
            <p className="mt-2 text-sm leading-relaxed text-emerald-100/80">
              画面右側の推理メモ帳で、全員の発言や役職COをワンクリックでタグ付け！情報が整理できればおバカと人狼を見分けられます。
            </p>
          </div>
        </div>
      </section>

      {/* Role Encyclopedia */}
      <section ref={sectionRefs.roles} className="space-y-5 pb-8">
        <h2 className="font-display text-2xl text-white">登場役職一覧（12種類）</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.values(FEIGN_ROLES).map((role) => (
            <div
              key={role.id}
              className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 text-slate-900 shadow-lg"
            >
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>{role.factionLabel}</span>
                <span>{role.canActAtNight ? '夜訪問あり' : 'パッシブ/昼'}</span>
              </div>
              <h3 className="mt-1.5 font-display text-xl text-slate-900">{role.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{role.summary}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
};
