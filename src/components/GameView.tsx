import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Eye,
  EyeOff,
  FileText,
  Gavel,
  Ghost,
  MessageSquare,
  Moon,
  RotateCcw,
  Send,
  Shield,
  SkipForward,
  Sun,
  Timer,
  Trophy,
} from 'lucide-react';
import { VoiceChatController } from '../hooks/useVoiceChat';
import { FEIGN_ROLES, PLAYER_COLORS } from '../shared/feignRoles';
import {
  ClientToServerEvent,
  PrivatePlayerState,
  PublicRoomState,
} from '../shared/feignTypes';
import { sfx } from '../utils/sound';
import { DeathOverlay } from './DeathOverlay';
import { FeignAvatar } from './FeignAvatar';
import { MemoPad, PlayerMemo } from './MemoPad';
import { PlayerRoleDetailCard, RoleMedallion } from './RoleCard';
import { VillageMap } from './VillageMap';
import { VoiceChatBar } from './VoiceChatBar';

interface GameViewProps {
  roomState: PublicRoomState;
  privateState: PrivatePlayerState | null;
  myId: string;
  voice: VoiceChatController;
  onSendEvent: (ev: ClientToServerEvent) => void;
  onOpenRules: () => void;
}

export const GameView: React.FC<GameViewProps> = ({
  roomState,
  privateState,
  myId,
  voice,
  onSendEvent,
  onOpenRules,
}) => {
  const [nowMs, setNowMs] = useState(Date.now());
  const [rightTab, setRightTab] = useState<'CHAT' | 'MEMO'>('CHAT');
  const [chatInput, setChatInput] = useState('');
  const [showRoleBanner, setShowRoleBanner] = useState(true);
  const [selectedVoteId, setSelectedVoteId] = useState<string | 'SKIP' | null>(null);
  const [memos, setMemos] = useState<Record<string, PlayerMemo>>({});
  const [showDeathOverlay, setShowDeathOverlay] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const prevAliveRef = useRef<boolean | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (roomState.phase !== 'DAY_VOTING') {
      setSelectedVoteId(null);
    } else if (privateState) {
      setSelectedVoteId(privateState.myVoteTargetId ?? null);
    }
  }, [roomState.phase, privateState]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomState.messages.length]);

  const secondsLeft = useMemo(() => {
    if (!roomState.phaseEndsAt) return 0;
    return Math.max(0, Math.ceil((roomState.phaseEndsAt - nowMs) / 1000));
  }, [roomState.phaseEndsAt, nowMs]);

  const me = roomState.players.find((p) => p.id === myId);
  const isHost = Boolean(me?.isHost);
  const connectedHumans = roomState.players.filter((p) => !p.isBot && p.connected);
  const readyHumansCount = connectedHumans.filter((p) => p.readyToSkip).length;

  useEffect(() => {
    if (!me) return;
    if (prevAliveRef.current === true && me.alive === false) {
      setShowDeathOverlay(true);
      sfx.playEliminated(me.deathReason);
    } else if (me.alive) {
      setShowDeathOverlay(false);
    }
    prevAliveRef.current = me.alive;
  }, [me?.alive, me?.deathReason]);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !me?.alive || roomState.phase !== 'DAY_DISCUSSION') return;
    onSendEvent({ type: 'game:chat', text: chatInput });
    setChatInput('');
  };

  const handleVote = (targetId: string | 'SKIP' | null) => {
    setSelectedVoteId(targetId);
    onSendEvent({ type: 'game:vote', targetId });
  };

  const updateMemo = (playerId: string, patch: Partial<PlayerMemo>) => {
    setMemos((prev) => ({
      ...prev,
      [playerId]: {
        tagId: prev[playerId]?.tagId ?? 'none',
        note: prev[playerId]?.note ?? '',
        ...patch,
      },
    }));
  };

  const phaseLabels: Record<string, string> = {
    ROLE_REVEAL: '役職配布中',
    NIGHT_PHASE: `${roomState.day}日目 · 夜（訪問タイム）`,
    MORNING_REPORT: `${roomState.day}日目 · 朝の被害報告`,
    DAY_DISCUSSION: `${roomState.day}日目 · 昼の議論`,
    DAY_VOTING: `${roomState.day}日目 · 投票タイム`,
    VOTE_RESULT: `${roomState.day}日目 · 開票結果`,
    GAME_OVER: '決着 · ネタバレ',
  };

  return (
    <div
      className={`min-h-[calc(100vh-61px)] transition-colors duration-500 ${
        roomState.phase === 'NIGHT_PHASE' ? 'felt-table-night' : 'felt-table-day'
      }`}
    >
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 space-y-5">
        {/* Error Alert if AI Bot Gemini key missing or failed */}
        {roomState.aiError && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-900"
          >
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
            <span>{roomState.aiError}</span>
          </div>
        )}

        {/* Compact Top Game Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#08241B]/95 px-5 py-3 text-white shadow-lg">
          <div className="flex items-center gap-3">
            {roomState.phase === 'NIGHT_PHASE' ? (
              <Moon className="h-5 w-5 text-sky-300" />
            ) : (
              <Sun className="h-5 w-5 text-amber-300" />
            )}
            <div>
              <p className="font-display text-base sm:text-lg text-amber-300">
                {phaseLabels[roomState.phase] ?? roomState.phase}
              </p>
              <p className="text-xs text-emerald-100/75 font-mono-num">
                部屋 {roomState.roomCode} · 生存 {roomState.players.filter((p) => p.alive).length}/
                {roomState.players.length}人
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {roomState.phase !== 'GAME_OVER' && (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/30 px-3.5 py-2 font-mono-num text-sm sm:text-base font-bold text-amber-300">
                <Timer className="h-4 w-4" />
                <span>{roomState.phaseEndsAt > 0 ? `${secondsLeft}s` : '無制限'}</span>
              </div>
            )}

            {isHost &&
              roomState.phaseEndsAt === 0 &&
              (roomState.phase === 'NIGHT_PHASE' ||
                roomState.phase === 'DAY_DISCUSSION' ||
                roomState.phase === 'DAY_VOTING') && (
                <button
                  type="button"
                  onClick={() => onSendEvent({ type: 'game:force_next_phase' })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20 cursor-pointer min-h-[40px]"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  <span>次へ進める</span>
                </button>
              )}

            <button
              type="button"
              onClick={onOpenRules}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-400/15 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-400/25 cursor-pointer min-h-[40px]"
            >
              <BookOpen className="h-4 w-4" />
              <span>ルール・役職</span>
            </button>

            <button
              type="button"
              onClick={() => setShowRoleBanner((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 cursor-pointer min-h-[40px]"
            >
              {showRoleBanner ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              <span>{showRoleBanner ? '役職を隠す' : '自分の役職'}</span>
            </button>
          </div>
        </div>

        {/* WebRTC Voice Chat Strip */}
        <VoiceChatBar
          players={roomState.players}
          myId={myId}
          voice={voice}
          variant="game"
        />

        {/* Ghost Mode Status Banner */}
        {me && !me.alive && roomState.phase !== 'GAME_OVER' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-400/35 bg-slate-900/90 px-4 py-2.5 text-xs text-red-100 shadow-md">
            <div className="flex items-center gap-2 font-bold">
              <Ghost className="h-4 w-4 text-red-400 shrink-0" />
              <span>
                幽霊モードで観戦中（{me.deathDay ?? roomState.day}日目に退場）
                {privateState?.trueRole === 'insane'
                  ? ` · 真の正体は「おバカ」（自認：${FEIGN_ROLES[privateState.apparentRole].name}）でした`
                  : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowDeathOverlay(true)}
              className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              退場演出を再表示
            </button>
          </div>
        )}

        {/* Secret Role & Teammate Card */}
        {showRoleBanner && privateState && (
          <PlayerRoleDetailCard
            roleId={me?.alive ? privateState.apparentRole : privateState.trueRole}
            faction={privateState.myFaction}
            player={me}
            impostorTeammates={privateState.impostorTeammates}
            abilityUsesLeft={privateState.abilityUsesLeft}
            bombedCount={privateState.bombedTargetIds?.length ?? 0}
            variant="panel"
          />
        )}

        {me && (
          <DeathOverlay
            open={showDeathOverlay}
            player={me}
            privateState={privateState}
            onDismiss={() => setShowDeathOverlay(false)}
          />
        )}

        {/* ROLE REVEAL OVERLAY */}
        {roomState.phase === 'ROLE_REVEAL' && privateState && (
          <PlayerRoleDetailCard
            roleId={privateState.apparentRole}
            faction={privateState.myFaction}
            player={me}
            impostorTeammates={privateState.impostorTeammates}
            variant="reveal"
            readyToContinue={Boolean(me?.readyToSkip)}
            readyHumanCount={readyHumansCount}
            totalHumanCount={connectedHumans.length}
            isHost={isHost}
            onConfirmReady={() => onSendEvent({ type: 'game:ready_role_reveal' })}
            onHostForceNext={() => onSendEvent({ type: 'game:force_next_phase' })}
          />
        )}

        {/* GAME OVER REVEAL */}
        {roomState.phase === 'GAME_OVER' && roomState.gameOverReveal && (
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8 text-slate-900 shadow-2xl space-y-6">
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                {roomState.winnerFaction === 'INNOCENT' ? (
                  <Shield className="h-7 w-7" />
                ) : (
                  <Trophy className="h-7 w-7" />
                )}
              </div>
              <p className="text-xs font-bold text-slate-500">決着 · 全員の真の正体</p>
              <h2 className="font-display text-3xl text-slate-900">
                {roomState.winnerFaction === 'INNOCENT' && '無実陣営の勝利！'}
                {roomState.winnerFaction === 'IMPOSTOR' && '人狼陣営の勝利！'}
                {roomState.winnerFaction === 'JESTER' && '道化師（てるてる）の単独勝利！'}
                {roomState.winnerFaction === 'NEUTRAL' && '中立キラーの単独勝利！'}
              </h2>
              <p className="text-sm text-slate-600">{roomState.winnerMessage}</p>
              {roomState.survivorWinners && roomState.survivorWinners.length > 0 && (
                <p className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-900">
                  サバイバー生存達成：{roomState.survivorWinners.join('、')}
                </p>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5 font-bold">プレイヤー</th>
                    <th className="px-4 py-2.5 font-bold">真の役職</th>
                    <th className="px-4 py-2.5 font-bold">生存</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {roomState.gameOverReveal.map((item) => {
                    const isInsane = item.trueRole === 'insane';
                    const roleMeta = FEIGN_ROLES[item.trueRole];
                    const isCustomImpostor =
                      item.faction === 'IMPOSTOR' && roleMeta.faction !== 'IMPOSTOR';
                    return (
                      <tr key={item.id}>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          <div className="flex items-center gap-2.5">
                            <FeignAvatar color={item.color} hat={item.hat} alive={item.alive} size={32} />
                            <span>{item.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <RoleMedallion roleId={item.trueRole} faction={item.faction} size="sm" />
                            {isInsane ? (
                              <span className="font-bold" style={{ color: roleMeta.inkHex }}>
                                おバカ（本人には「{FEIGN_ROLES[item.apparentRole].name}」に見えていた！）
                              </span>
                            ) : (
                              <div>
                                <span
                                  className="font-bold"
                                  style={{ color: isCustomImpostor ? '#7F1D1D' : roleMeta.inkHex }}
                                >
                                  {roleMeta.name}
                                </span>
                                <span
                                  className={`text-xs ml-1.5 ${
                                    isCustomImpostor ? 'font-bold text-red-700' : 'text-slate-500'
                                  }`}
                                >
                                  · {isCustomImpostor ? '人狼陣営' : roleMeta.factionLabel}
                                </span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {item.alive ? '生存' : '退場'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {isHost ? (
              <button
                type="button"
                onClick={() => onSendEvent({ type: 'game:return_lobby' })}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-6 py-3.5 text-sm font-bold text-white hover:bg-emerald-700 cursor-pointer min-h-[48px]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>ロビーに戻ってもう一度遊ぶ</span>
              </button>
            ) : (
              <p className="text-center text-xs text-slate-500">
                ホストがロビーに戻るのを待っています…
              </p>
            )}
          </div>
        )}

        {/* MAIN PLAY AREA: Village Map (left) + Chat/Memo & Logs (right) */}
        {roomState.phase !== 'GAME_OVER' && roomState.phase !== 'ROLE_REVEAL' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
            {/* Left/Center: Village Map + Morning/Vote/Night Reports */}
            <div className="lg:col-span-7 space-y-4">
              <VillageMap
                players={roomState.players}
                myId={myId}
                phase={roomState.phase}
                privateState={privateState}
                selectedVoteId={selectedVoteId}
                speakingIds={voice.speakingIds}
                onSelectNightTarget={(targetId, mode) =>
                  onSendEvent({ type: 'game:night_action', targetId, mode })
                }
                onVoteTarget={handleVote}
              />

              {/* Morning Events Box */}
              {(roomState.phase === 'MORNING_REPORT' ||
                roomState.phase === 'DAY_DISCUSSION') &&
                roomState.morningEvents.length > 0 && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950 shadow-md space-y-1">
                    <p className="text-xs font-bold text-amber-800">今朝の村ニュース</p>
                    {roomState.morningEvents.map((ev, i) => (
                      <p key={i} className="text-sm font-medium">
                        {ev}
                      </p>
                    ))}
                  </div>
                )}

              {/* Vote Result Box */}
              {roomState.phase === 'VOTE_RESULT' && (
                <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 text-slate-900 shadow-xl space-y-3">
                  <div className="flex items-center justify-between gap-2 text-red-600 text-xs font-bold">
                    <div className="flex items-center gap-2">
                      <Gavel className="h-4 w-4" />
                      <span>
                        {roomState.settings.anonymousVoting
                          ? '開票結果（匿名投票 · 票数のみ）'
                          : '開票結果'}
                      </span>
                    </div>
                  </div>
                  <p className="font-display text-xl">
                    {roomState.exiledPlayerId
                      ? `「${
                          roomState.players.find((p) => p.id === roomState.exiledPlayerId)?.name ?? ''
                        }」が村から追放されました！`
                      : '同票またはスキップ多数のため、誰も追放されませんでした。'}
                  </p>
                  {roomState.settings.anonymousVoting || roomState.voteResults.length === 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {roomState.voteSummary.map((s, i) => (
                        <div
                          key={i}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 flex justify-between"
                        >
                          <span className="font-bold text-slate-900">{s.targetName}</span>
                          <span className="font-mono-num text-red-700 font-bold">{s.count}票</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {roomState.voteResults.map((v, i) => (
                        <div
                          key={i}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 flex justify-between"
                        >
                          <span className="font-bold">{v.voterName}</span>
                          <span className="text-red-700 font-bold">→ {v.targetName}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Private Night Result Logs */}
              {privateState && privateState.nightLogs.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 text-slate-900 shadow-md space-y-2">
                  <p className="text-xs font-bold text-emerald-800">
                    あなたの夜行動レポート（最新が下）
                  </p>
                  <ul className="space-y-1.5 text-sm">
                    {privateState.nightLogs.map((log, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-800"
                      >
                        <span className="font-mono-num text-xs font-bold text-slate-500 mr-2">
                          {log.day}日目夜
                        </span>
                        <span className="font-medium">{log.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Right: Town Chat & Memo Pad */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-[#F8FAFC] text-slate-900 shadow-2xl overflow-hidden flex flex-col">
              {/* Tabs */}
              <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-100 p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setRightTab('CHAT')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold cursor-pointer min-h-[40px] ${
                    rightTab === 'CHAT'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>村チャット</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('MEMO')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold cursor-pointer min-h-[40px] ${
                    rightTab === 'MEMO'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="h-4 w-4" />
                  <span>推理メモ帳</span>
                </button>
              </div>

              <div className="p-4 flex-1 flex flex-col">
                {rightTab === 'CHAT' ? (
                  <>
                    <div className="h-[360px] overflow-y-auto space-y-2.5 pr-1 game-scroll">
                      {roomState.messages.length === 0 && (
                        <p className="text-center text-xs text-slate-400 py-10">
                          昼の議論になるとチャットできます。
                        </p>
                      )}
                      {roomState.messages.map((m) => {
                        if (m.isSystem) {
                          return (
                            <div
                              key={m.id}
                              className="rounded-lg bg-slate-200/70 px-3 py-1.5 text-center text-xs font-medium text-slate-600"
                            >
                              {m.text}
                            </div>
                          );
                        }
                        const col = m.senderColor ? PLAYER_COLORS[m.senderColor] : null;
                        return (
                          <div
                            key={m.id}
                            className={`rounded-xl border px-3 py-2 text-sm ${
                              m.senderId === myId
                                ? 'border-emerald-800/20 bg-emerald-50'
                                : 'border-slate-200 bg-white'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 mb-0.5">
                              {col && (
                                <span
                                  className="h-2.5 w-2.5 rounded-xs shrink-0"
                                  style={{ backgroundColor: col.fill }}
                                  aria-hidden="true"
                                />
                              )}
                              <span className="text-xs font-bold text-slate-700">
                                {m.senderName}
                              </span>
                            </div>
                            <p className="text-slate-900 leading-relaxed">{m.text}</p>
                          </div>
                        );
                      })}
                      <div ref={chatEndRef} />
                    </div>

                    {roomState.phase === 'DAY_DISCUSSION' && (
                      <div className="mt-3 pt-3 border-t border-slate-200 space-y-2.5">
                        {me?.alive ? (
                          <>
                            <form onSubmit={handleChatSubmit} className="flex gap-2">
                              <input
                                type="text"
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                placeholder="COや推理を入力（例：調査員CO 青→殺し屋/医者）"
                                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-emerald-700 focus:outline-none min-h-[42px]"
                              />
                              <button
                                type="submit"
                                disabled={!chatInput.trim()}
                                className="inline-flex items-center gap-1 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-45 cursor-pointer min-h-[42px]"
                              >
                                <Send className="h-4 w-4" />
                                <span>送信</span>
                              </button>
                            </form>
                            <button
                              type="button"
                              onClick={() => onSendEvent({ type: 'game:skip_discussion' })}
                              className={`w-full inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer min-h-[38px] ${
                                me.readyToSkip
                                  ? 'border-amber-400 bg-amber-100 text-amber-950'
                                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <SkipForward className="h-3.5 w-3.5" />
                              <span>
                                {me.readyToSkip
                                  ? '投票へ進む準備OK（取消可）'
                                  : '議論を切り上げて投票へ進む'}
                              </span>
                            </button>
                          </>
                        ) : (
                          <p className="text-xs text-slate-500 text-center">
                            退場しているためチャットはできません。
                          </p>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <MemoPad
                    players={roomState.players}
                    memos={memos}
                    onChangeMemo={updateMemo}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
