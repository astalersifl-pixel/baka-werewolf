import React, { useEffect, useState } from 'react';
import { BookOpen, Sparkles, X } from 'lucide-react';
import {
  FEIGN_ROLES,
  isFlexibleFactionRole,
  ROLE_FACTION_SETTING_LABELS,
} from '../shared/feignRoles';
import { Faction, RoomSettings, TrueRoleId } from '../shared/feignTypes';
import { RoleMedallion } from './RoleCard';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
  roomSettings?: RoomSettings | null;
  playerCount?: number;
}

export const RulesModal: React.FC<RulesModalProps> = ({
  open,
  onClose,
  roomSettings,
  playerCount,
}) => {
  const [activeTab, setActiveTab] = useState<'RULES' | 'ROLES'>('RULES');
  const [factionFilter, setFactionFilter] = useState<'ALL' | Faction>('ALL');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const rolesList = Object.values(FEIGN_ROLES).filter((r) =>
    factionFilter === 'ALL' ? true : r.faction === factionFilter
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] text-slate-900 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-emerald-800" />
            <h2 id="rules-modal-title" className="font-display text-xl text-slate-900">
              おバカ人狼 ルール＆役職ガイド
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-6 py-2">
          <button
            type="button"
            onClick={() => setActiveTab('RULES')}
            className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
              activeTab === 'RULES'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            基本ルール・勝利条件
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ROLES')}
            className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
              activeTab === 'ROLES'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            全{Object.keys(FEIGN_ROLES).length}役職図鑑
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 game-scroll">
          {activeTab === 'RULES' ? (
            <>
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <Sparkles className="h-4 w-4" />
                  <span>最大の特徴：「おバカ」は自分が正常だと思い込んでいる！</span>
                </div>
                <p className="text-sm leading-relaxed text-amber-950">
                  「おバカ」を引いたプレイヤーの画面には、普通の役職（調査員・監視者・追跡者・医者・警察・罠師のいずれか）が表示されます。しかし実際には能力が壊れており、夜に訪問しても<strong>デタラメな結果</strong>が返ってきます。議論の中で矛盾を見つけて「誰が本当におバカなのか」を見極めましょう！
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                  <h3 className="text-sm font-bold text-slate-900">1. 夜フェーズ（家の訪問）</h3>
                  <p className="text-xs leading-relaxed text-slate-600">
                    村マップ上の家をクリックして訪問し、能力を発動します。「監視者」は誰が家に来たか、「追跡者」は誰の家に行ったかを目撃できます。
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                  <h3 className="text-sm font-bold text-slate-900">2. 昼フェーズ（議論＆投票）</h3>
                  <p className="text-xs leading-relaxed text-slate-600">
                    朝に被害者と夜レポートを確認したら、村チャットでCOや推理を共有！右側の「推理メモ帳」で各自のCOを整理し、最多票のプレイヤーを追放（またはスキップ）します。
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">陣営別の勝利条件</h3>
                <ul className="space-y-2 text-xs leading-relaxed text-slate-700">
                  <li>
                    <strong className="text-emerald-800">無実陣営（＋おバカ）：</strong>{' '}
                    すべての人狼陣営（殺し屋・偽装屋・掃除屋）と危険な中立役職（連続殺人鬼・ボマー・シーフ）を追放・排除すると勝利。
                  </li>
                  <li>
                    <strong className="text-red-700">人狼陣営（殺し屋・偽装屋・掃除屋）：</strong>{' '}
                    中立キラーがいない状態で、人狼側の生存人数が無実側以上になると勝利。
                  </li>
                  <li>
                    <strong className="text-purple-700">連続殺人鬼・ボマー（中立）：</strong>{' '}
                    人狼や他の中立キラーが全滅し、最後まで生き残ると単独勝利。
                  </li>
                  <li>
                    <strong className="text-teal-700">サバイバー / シーフ（中立）：</strong>{' '}
                    サバイバーは終了時に生存していれば追加勝利！シーフは狙った相手の役職・陣営を奪い取ります。
                  </li>
                  <li>
                    <strong className="text-pink-700">道化師 / てるてる（中立）：</strong>{' '}
                    昼の投票で自分が追放された瞬間に単独勝利！
                  </li>
                  <li>
                    <strong className="text-slate-900">陣営人数・カスタム（6役職）：</strong>{' '}
                    ロビーで無実・人狼・中立の人数を決められます。スニッチ・警察・罠師・監視者・調査員・追跡者は「無実」「人狼」「ランダム」を切り替え可能で、<strong>殺し屋以外の人狼陣営の役職は夜に「相手を殺す」か「役職の効果を使う」かを選べます</strong>。
                  </li>
                </ul>
              </div>

              {roomSettings && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    この部屋の現在の役職プール
                    {playerCount ? `（参加 ${playerCount}人）` : ''}
                  </h3>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {(Object.keys(roomSettings.roleCounts) as TrueRoleId[])
                      .filter((id) => (roomSettings.roleCounts[id] ?? 0) > 0)
                      .map((id) => {
                        const r = FEIGN_ROLES[id];
                        const fSetting = isFlexibleFactionRole(id)
                          ? roomSettings.roleFactions?.[id] ?? 'INNOCENT'
                          : null;
                        const chipSurface =
                          fSetting === 'IMPOSTOR'
                            ? '#FEF2F2'
                            : fSetting === 'RANDOM'
                            ? '#FAF5FF'
                            : r.surfaceHex;
                        const chipBorder =
                          fSetting === 'IMPOSTOR'
                            ? '#FCA5A5'
                            : fSetting === 'RANDOM'
                            ? '#D8B4FE'
                            : r.borderHex;
                        const chipInk =
                          fSetting === 'IMPOSTOR'
                            ? '#7F1D1D'
                            : fSetting === 'RANDOM'
                            ? '#6B21A8'
                            : r.inkHex;
                        return (
                          <div
                            key={id}
                            className="inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 font-bold"
                            style={{
                              backgroundColor: chipSurface,
                              borderColor: chipBorder,
                              color: chipInk,
                            }}
                          >
                            <RoleMedallion
                              roleId={id}
                              faction={fSetting === 'IMPOSTOR' ? 'IMPOSTOR' : undefined}
                              size="sm"
                            />
                            <span>
                              {r.name} ×{roomSettings.roleCounts[id]}
                              {fSetting && fSetting !== 'INNOCENT'
                                ? `（${ROLE_FACTION_SETTING_LABELS[fSetting]}）`
                                : ''}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'ALL', label: 'すべて' },
                    { id: 'INNOCENT', label: '無実・おバカ' },
                    { id: 'IMPOSTOR', label: '人狼陣営' },
                    { id: 'NEUTRAL', label: '中立陣営' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFactionFilter(f.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      factionFilter === f.id
                        ? 'bg-emerald-800 text-white'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {rolesList.map((role) => {
                  const roomQty = roomSettings?.roleCounts[role.id];
                  const fSetting =
                    roomSettings && isFlexibleFactionRole(role.id)
                      ? roomSettings.roleFactions?.[role.id] ?? 'INNOCENT'
                      : null;
                  const cardSurface =
                    fSetting === 'IMPOSTOR'
                      ? '#FEF2F2'
                      : fSetting === 'RANDOM'
                      ? '#FAF5FF'
                      : role.surfaceHex;
                  const cardBorder =
                    fSetting === 'IMPOSTOR'
                      ? '#FCA5A5'
                      : fSetting === 'RANDOM'
                      ? '#D8B4FE'
                      : role.borderHex;
                  const cardBadge = fSetting === 'IMPOSTOR' ? '#DC2626' : role.badgeColor;
                  const cardInk =
                    fSetting === 'IMPOSTOR'
                      ? '#7F1D1D'
                      : fSetting === 'RANDOM'
                      ? '#6B21A8'
                      : role.inkHex;
                  const factionDisplay =
                    fSetting === 'IMPOSTOR'
                      ? '人狼陣営（設定）'
                      : fSetting === 'RANDOM'
                      ? '無実 / 人狼 ランダム'
                      : role.factionLabel;

                  return (
                    <div
                      key={role.id}
                      className="overflow-hidden rounded-xl border shadow-xs"
                      style={{
                        backgroundColor: cardSurface,
                        borderColor: cardBorder,
                      }}
                    >
                      <div className="h-1 w-full" style={{ backgroundColor: cardBadge }} />
                      <div className="p-4 space-y-2">
                        <div className="flex items-start gap-3">
                          <RoleMedallion
                            roleId={role.id}
                            faction={fSetting === 'IMPOSTOR' ? 'IMPOSTOR' : undefined}
                            size="md"
                          />
                          <div className="min-w-0 flex-1">
                            <div
                              className="flex items-center justify-between gap-2 text-[11px] font-bold"
                              style={{ color: cardInk }}
                            >
                              <span>{factionDisplay}</span>
                              <span className="font-mono-num">
                                {roomSettings
                                  ? `この部屋: ${roomQty ?? 0}枠`
                                  : role.canActAtNight
                                  ? '夜訪問あり'
                                  : 'パッシブ/昼'}
                              </span>
                            </div>
                            <h3 className="font-display text-lg text-slate-900 leading-snug mt-0.5">
                              {role.name}
                            </h3>
                            <p className="text-[11px] font-bold" style={{ color: role.badgeColor }}>
                              {role.motto}
                            </p>
                          </div>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-700">{role.summary}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-white px-6 py-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer min-h-[40px]"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
};
