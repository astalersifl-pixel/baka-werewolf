import React from 'react';
import { FEIGN_ROLES, PLAYER_COLORS } from '../shared/feignRoles';
import {
  GamePhase,
  NightActionMode,
  PrivatePlayerState,
  PublicPlayer,
} from '../shared/feignTypes';
import { FeignAvatar } from './FeignAvatar';

interface VillageMapProps {
  players: PublicPlayer[];
  myId: string;
  phase: GamePhase;
  privateState: PrivatePlayerState | null;
  selectedVoteId: string | 'SKIP' | null;
  speakingIds?: Set<string>;
  onSelectNightTarget: (targetId: string | null, mode?: NightActionMode) => void;
  onVoteTarget: (targetId: string | 'SKIP' | null) => void;
}

export const VillageMap: React.FC<VillageMapProps> = ({
  players,
  myId,
  phase,
  privateState,
  selectedVoteId,
  speakingIds,
  onSelectNightTarget,
  onVoteTarget,
}) => {
  const isNight = phase === 'NIGHT_PHASE';
  const isVoting = phase === 'DAY_VOTING';
  const me = players.find((p) => p.id === myId);
  const myApparentRole = privateState ? FEIGN_ROLES[privateState.apparentRole] : null;
  const usesExhausted =
    privateState?.abilityUsesLeft !== undefined && privateState.abilityUsesLeft <= 0;
  const canSwitchKillMode = Boolean(
    me?.alive &&
      privateState &&
      privateState.myFaction === 'IMPOSTOR' &&
      privateState.trueRole !== 'killer'
  );
  const activeNightMode: NightActionMode =
    privateState?.nightActionMode ??
    (privateState?.trueRole === 'killer' ? 'KILL' : 'ABILITY');
  const isKillMode = activeNightMode === 'KILL';
  const canActNight =
    isNight &&
    Boolean(me?.alive) &&
    (canSwitchKillMode || (Boolean(myApparentRole?.canActAtNight) && !usesExhausted));

  const teammateIds = new Set(
    (privateState?.impostorTeammates ?? []).map((t) => t.id)
  );
  const bombedIds = new Set(privateState?.bombedTargetIds ?? []);

  // Arrange houses neatly around an oval village clearing (SVG coordinates 0..760 x 0..500)
  const cx = 380;
  const cy = 250;
  const rx = 275;
  const ry = 172;

  const positions = players.map((_, idx) => {
    const angle = (idx / players.length) * Math.PI * 2 - Math.PI / 2;
    return {
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
    };
  });

  const myIndex = players.findIndex((p) => p.id === myId);
  const targetIndex =
    privateState?.nightTargetId
      ? players.findIndex((p) => p.id === privateState.nightTargetId)
      : -1;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border shadow-xl transition-colors duration-500 ${
        isNight
          ? 'border-indigo-400/25 bg-[#0A1328]'
          : 'border-emerald-950/20 bg-[#1B4D36]'
      }`}
    >
      <svg
        viewBox="0 0 760 500"
        className="w-full h-auto block select-none"
        role="img"
        aria-label="おバカ村のマップ"
      >
        {/* Background grass / night terrain */}
        <rect
          width="760"
          height="500"
          fill={isNight ? '#0B142B' : '#1E563B'}
        />

        {/* Decorative stars at night or meadow patches during day */}
        {isNight ? (
          <g fill="#E2E8F0" opacity="0.5">
            <circle cx="80" cy="48" r="1.5" />
            <circle cx="195" cy="30" r="2" />
            <circle cx="620" cy="40" r="1.8" />
            <circle cx="705" cy="88" r="1.5" />
            <circle cx="55" cy="435" r="1.5" />
            <circle cx="690" cy="440" r="2" />
            {/* Crescent moon */}
            <path d="M685 40 A16 16 0 1 0 704 62 A13 13 0 1 1 685 40 Z" fill="#FDE68A" opacity="0.9" />
          </g>
        ) : (
          <g fill="#256747" opacity="0.7">
            <ellipse cx="140" cy="110" rx="50" ry="26" />
            <ellipse cx="625" cy="130" rx="45" ry="22" />
            <ellipse cx="160" cy="400" rx="52" ry="25" />
            <ellipse cx="610" cy="390" rx="48" ry="24" />
          </g>
        )}

        {/* Cobblestone village ring road */}
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx - 32}
          ry={ry - 24}
          fill="none"
          stroke={isNight ? '#1E293B' : '#336E52'}
          strokeWidth="26"
        />

        {/* Central Town Square Plaza */}
        <circle
          cx={cx}
          cy={cy}
          r="76"
          fill={isNight ? '#16223E' : '#D6C7A9'}
          stroke={isNight ? '#334155' : '#9C8A6B'}
          strokeWidth="4"
        />

        {/* Campfire / Town Clock */}
        <circle cx={cx} cy={cy} r="22" fill={isNight ? '#451A03' : '#78350F'} />
        <path
          d={`M${cx - 10} ${cy + 6} Q${cx} ${cy - 22} ${cx + 10} ${cy + 6} Z`}
          fill="#F97316"
        />
        <path
          d={`M${cx - 5} ${cy + 6} Q${cx} ${cy - 12} ${cx + 5} ${cy + 6} Z`}
          fill="#FACC15"
        />

        {/* Night visit path line from my house to target house */}
        {isNight && myIndex !== -1 && targetIndex !== -1 && (
          <line
            x1={positions[myIndex].x}
            y1={positions[myIndex].y}
            x2={positions[targetIndex].x}
            y2={positions[targetIndex].y}
            stroke={isKillMode ? '#EF4444' : '#FBBF24'}
            strokeWidth="4"
            strokeDasharray="8 6"
            strokeLinecap="round"
          />
        )}

        {/* Player Houses */}
        {players.map((p, idx) => {
          const pos = positions[idx];
          const colorMeta = PLAYER_COLORS[p.color];
          const isMe = p.id === myId;
          const isSpeaking = Boolean(speakingIds?.has(p.id) && !p.voiceMuted);
          const isTeammate = teammateIds.has(p.id);
          const isSelectedNight = isNight && privateState?.nightTargetId === p.id;
          const isSelectedVote = isVoting && selectedVoteId === p.id;

          const canClickNight =
            canActNight &&
            p.alive &&
            (isKillMode
              ? p.id !== myId
              : myApparentRole?.selfOnly
              ? p.id === myId
              : myApparentRole?.canSelfTarget
              ? true
              : p.id !== myId);
          const canClickVote = isVoting && Boolean(me?.alive) && p.alive && p.id !== myId;
          const clickable = canClickNight || canClickVote;

          const handleClick = () => {
            if (canClickNight) {
              onSelectNightTarget(isSelectedNight ? null : p.id, activeNightMode);
            } else if (canClickVote) {
              onVoteTarget(isSelectedVote ? null : p.id);
            }
          };

          return (
            <g
              key={p.id}
              transform={`translate(${pos.x}, ${pos.y})`}
              onClick={clickable ? handleClick : undefined}
              className={clickable ? 'cursor-pointer' : ''}
            >
              {/* Selection / Hover Ring */}
              {(isSelectedNight || isSelectedVote || clickable) && (
                <circle
                  cx="0"
                  cy="2"
                  r="48"
                  fill="none"
                  stroke={
                    isSelectedNight
                      ? isKillMode
                        ? '#EF4444'
                        : '#FBBF24'
                      : isSelectedVote
                      ? '#EF4444'
                      : isNight
                      ? isKillMode
                        ? 'rgba(239, 68, 68, 0.38)'
                        : 'rgba(251, 191, 36, 0.35)'
                      : 'rgba(255, 255, 255, 0.35)'
                  }
                  strokeWidth={isSelectedNight || isSelectedVote ? '4' : '2'}
                  strokeDasharray={isSelectedNight || isSelectedVote ? undefined : '4 4'}
                />
              )}

              {/* Cottage Base */}
              <rect
                x="-28"
                y="-12"
                width="56"
                height="38"
                rx="4"
                fill={p.alive ? '#F8FAFC' : '#64748B'}
                stroke="#0F172A"
                strokeWidth="3"
              />

              {/* Cottage Roof (Colored to player!) */}
              <polygon
                points="-34,-10 0,-36 34,-10"
                fill={p.alive ? colorMeta.fill : '#475569'}
                stroke="#0F172A"
                strokeWidth="3"
                strokeLinejoin="round"
              />

              {/* Door */}
              <rect
                x="-8"
                y="6"
                width="16"
                height="20"
                rx="2"
                fill={p.alive ? colorMeta.roof : '#334155'}
                stroke="#0F172A"
                strokeWidth="2"
              />

              {/* Window */}
              <rect
                x="12"
                y="-2"
                width="10"
                height="10"
                rx="1.5"
                fill={isNight && p.alive ? '#FDE047' : '#CBD5E1'}
                stroke="#0F172A"
                strokeWidth="2"
              />

              {/* Dead Marker */}
              {!p.alive && (
                <g>
                  <line x1="-22" y1="-26" x2="22" y2="20" stroke="#DC2626" strokeWidth="5" strokeLinecap="round" />
                  <line x1="22" y1="-26" x2="-22" y2="20" stroke="#DC2626" strokeWidth="5" strokeLinecap="round" />
                </g>
              )}

              {/* Impostor teammate mark */}
              {isTeammate && (
                <g transform="translate(24, -28)">
                  <circle r="10" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
                  <text
                    y="4"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="bold"
                    fill="#FFFFFF"
                  >
                    狼
                  </text>
                </g>
              )}

              {/* Bomber planted bomb badge */}
              {bombedIds.has(p.id) && p.alive && (
                <g transform="translate(24, -28)">
                  <circle r="10" fill="#D97706" stroke="#FFFFFF" strokeWidth="2" />
                  <text
                    y="4"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="bold"
                    fill="#FFFFFF"
                  >
                    爆
                  </text>
                </g>
              )}

              {/* Acted / Voted checkmark */}
              {((isNight && p.hasActedNight) || (isVoting && p.hasVotedDay)) && p.alive && (
                <g transform="translate(-26, -26)">
                  <circle r="9" fill="#10B981" stroke="#0F172A" strokeWidth="2" />
                  <path
                    d="M-3.5 0 L-1 3 L4 -3"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              )}

              {/* Nameplate */}
              <rect
                x="-38"
                y="30"
                width="76"
                height="20"
                rx="5"
                fill={isMe ? '#FACC15' : '#0F172A'}
                stroke={isSpeaking ? '#34D399' : '#FFFFFF'}
                strokeWidth={isSpeaking ? '2.5' : '1.5'}
              />
              <text
                x="0"
                y="43.5"
                textAnchor="middle"
                fontSize="11"
                fontWeight="bold"
                fill={isMe ? '#0F172A' : '#FFFFFF'}
              >
                {p.name.slice(0, 6)}
                {isMe ? '★' : ''}
              </text>

              {/* Revealed role on death */}
              {!p.alive && p.roleCleanedOnDeath && (
                <text
                  x="0"
                  y="62"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="bold"
                  fill="#94A3B8"
                >
                  正体不明
                </text>
              )}
              {!p.alive && !p.roleCleanedOnDeath && p.revealedRoleOnDeath && (
                <text
                  x="0"
                  y="62"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="bold"
                  fill="#FCA5A5"
                >
                  {FEIGN_ROLES[p.revealedRoleOnDeath].shortLabel}
                  {p.revealedFactionOnDeath === 'IMPOSTOR' &&
                  FEIGN_ROLES[p.revealedRoleOnDeath].faction !== 'IMPOSTOR'
                    ? '(狼)'
                    : ''}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Center Overlay Prompt for Day Voting Skip or Night Instruction */}
      {isVoting && me?.alive && (
        <div className="border-t border-white/15 bg-black/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-white">
          <p className="text-xs sm:text-sm font-medium">
            マップ上の「追放したい人の家」をクリック（同じ相手をもう一度押すと取消）。
          </p>
          <button
            type="button"
            onClick={() => onVoteTarget(selectedVoteId === 'SKIP' ? null : 'SKIP')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer min-h-[40px] ${
              selectedVoteId === 'SKIP'
                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {selectedVoteId === 'SKIP' ? 'スキップ選択中（押して取消）' : '投票をスキップする'}
          </button>
        </div>
      )}

      {isNight && (
        <div className="border-t border-white/15 bg-black/40 px-4 py-3 space-y-2.5 text-white">
          {canSwitchKillMode && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-red-200">
                今夜の行動タイプを選択：
              </span>
              <div className="inline-flex rounded-xl border border-white/20 bg-black/40 p-1 gap-1">
                <button
                  type="button"
                  disabled={usesExhausted}
                  onClick={() =>
                    onSelectNightTarget(privateState?.nightTargetId ?? null, 'ABILITY')
                  }
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 ${
                    activeNightMode === 'ABILITY'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-white/80 hover:bg-white/10'
                  }`}
                >
                  役職の効果（{myApparentRole?.shortLabel}）
                  {usesExhausted ? '・残0' : ''}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSelectNightTarget(
                      privateState?.nightTargetId === myId
                        ? null
                        : privateState?.nightTargetId ?? null,
                      'KILL'
                    )
                  }
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    activeNightMode === 'KILL'
                      ? 'bg-red-600 text-white'
                      : 'text-white/80 hover:bg-white/10'
                  }`}
                >
                  相手を殺す（襲撃）
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm">
              {!me?.alive ? (
                <span className="text-slate-300">あなたは幽霊として村の夜を見守っています…</span>
              ) : usesExhausted && !canSwitchKillMode ? (
                <span className="text-slate-300">
                  {myApparentRole?.name}：今夜の残り使用回数はありません（朝まで待機中）。
                </span>
              ) : isKillMode ? (
                <span className="font-medium text-red-200">
                  {myApparentRole?.name}（襲撃モード）：今夜殺害したいプレイヤーの家をクリック（もう一度押すと取消）
                </span>
              ) : myApparentRole?.canActAtNight ? (
                <span className="font-medium text-amber-200">
                  {myApparentRole.name}：{myApparentRole.nightInstruction}（もう一度押すと取消）
                </span>
              ) : (
                <span className="text-slate-300">
                  {myApparentRole?.name}：{myApparentRole?.nightInstruction}
                </span>
              )}
            </div>
            {privateState?.nightTargetId && (
              <button
                type="button"
                onClick={() => onSelectNightTarget(null, activeNightMode)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  isKillMode
                    ? 'border-red-400/50 bg-red-500/20 text-red-200 hover:bg-red-500/30'
                    : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                }`}
              >
                {isKillMode ? '襲撃先：' : '訪問先：'}
                {players.find((p) => p.id === privateState.nightTargetId)?.name ?? ''}の家（取消）
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mini avatar bar along bottom during day for quick visual reference */}
      {!isNight && (
        <div className="border-t border-white/10 bg-black/25 px-4 py-2 flex items-center gap-3 overflow-x-auto">
          {players.map((p) => {
            const isSpeaking = Boolean(speakingIds?.has(p.id) && !p.voiceMuted);
            return (
              <div
                key={p.id}
                className={`flex items-center gap-1.5 shrink-0 text-xs rounded-lg px-1.5 py-0.5 border transition-colors ${
                  isSpeaking
                    ? 'border-emerald-400 bg-emerald-500/20 text-white'
                    : 'border-transparent text-white/90'
                }`}
              >
                <FeignAvatar color={p.color} hat={p.hat} alive={p.alive} size={28} />
                <span className={p.alive ? 'font-medium' : 'line-through text-white/45'}>
                  {p.name}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
