import React from 'react';
import {
  AlertTriangle,
  Anchor,
  Drama,
  Eye,
  Flame,
  Footprints,
  HeartPulse,
  HelpCircle,
  Search,
  ShieldAlert,
  Skull,
  Sparkles,
} from 'lucide-react';
import { FEIGN_ROLES, PLAYER_COLORS, RoleIconId } from '../shared/feignRoles';
import { PublicPlayer, TrueRoleId } from '../shared/feignTypes';
import { FeignAvatar } from './FeignAvatar';

export const RoleIcon: React.FC<{
  iconId: RoleIconId;
  className?: string;
  color?: string;
}> = ({ iconId, className = 'h-5 w-5', color }) => {
  const props = { className, style: color ? { color } : undefined, 'aria-hidden': true as const };
  switch (iconId) {
    case 'dizzy':
      return <HelpCircle {...props} />;
    case 'search':
      return <Search {...props} />;
    case 'eye':
      return <Eye {...props} />;
    case 'footprints':
      return <Footprints {...props} />;
    case 'heart-pulse':
      return <HeartPulse {...props} />;
    case 'shield-alert':
      return <ShieldAlert {...props} />;
    case 'triangle-alert':
      return <AlertTriangle {...props} />;
    case 'anchor':
      return <Anchor {...props} />;
    case 'skull':
      return <Skull {...props} />;
    case 'theater':
      return <Drama {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
  }
};

export const RoleMedallion: React.FC<{
  roleId: TrueRoleId;
  size?: 'sm' | 'md' | 'lg';
}> = ({ roleId, size = 'md' }) => {
  const role = FEIGN_ROLES[roleId];
  const dims =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
      ? 'h-16 w-16 rounded-2xl'
      : 'h-11 w-11 rounded-xl';
  const iconDims =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-5 w-5';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center border shadow-xs ${dims}`}
      style={{
        backgroundColor: role.surfaceHex,
        borderColor: role.borderHex,
      }}
    >
      <RoleIcon iconId={role.iconId} className={iconDims} color={role.badgeColor} />
    </div>
  );
};

interface PlayerRoleDetailCardProps {
  roleId: TrueRoleId;
  player?: PublicPlayer | null;
  impostorTeammates?: Array<{ id: string; name: string }>;
  variant?: 'panel' | 'reveal';
  readyToContinue?: boolean;
  readyHumanCount?: number;
  totalHumanCount?: number;
  isHost?: boolean;
  onConfirmReady?: () => void;
  onHostForceNext?: () => void;
}

export const PlayerRoleDetailCard: React.FC<PlayerRoleDetailCardProps> = ({
  roleId,
  player,
  impostorTeammates = [],
  variant = 'panel',
  readyToContinue = false,
  readyHumanCount = 0,
  totalHumanCount = 1,
  isHost = false,
  onConfirmReady,
  onHostForceNext,
}) => {
  const role = FEIGN_ROLES[roleId];
  const colorMeta = player ? PLAYER_COLORS[player.color] : null;

  if (variant === 'reveal') {
    return (
      <div
        className="mx-auto max-w-md overflow-hidden rounded-2xl border-2 shadow-2xl"
        style={{
          backgroundColor: role.surfaceHex,
          borderColor: role.badgeColor,
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-2.5 text-xs font-bold text-white"
          style={{ backgroundColor: role.badgeColor }}
        >
          <span>{role.factionLabel}</span>
          <span>{role.canActAtNight ? '夜訪問あり' : 'パッシブ / 昼専用'}</span>
        </div>

        <div className="p-6 text-center space-y-4">
          <div className="flex justify-center">
            <div
              className="relative flex h-24 w-24 items-center justify-center rounded-2xl border-2 bg-white shadow-md"
              style={{ borderColor: role.borderHex }}
            >
              <RoleIcon iconId={role.iconId} className="h-12 w-12" color={role.badgeColor} />
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-bold" style={{ color: role.badgeColor }}>
              {role.motto}
            </p>
            <h2 className="font-display text-3xl text-slate-900">{role.name}</h2>
          </div>

          <div
            className="rounded-xl border bg-white/90 p-4 text-left text-sm leading-relaxed text-slate-700"
            style={{ borderColor: role.borderHex }}
          >
            <p>{role.summary}</p>
            <p className="mt-2 text-xs font-bold" style={{ color: role.inkHex }}>
              夜行動：{role.nightInstruction}
            </p>
          </div>

          {impostorTeammates.length > 0 && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-900">
              人狼の仲間：{impostorTeammates.map((t) => t.name).join('、')}
            </div>
          )}

          <div className="space-y-2 pt-1">
            <p className="text-xs font-medium text-slate-600 font-mono-num">
              時間無制限 · 確認済み {readyHumanCount}/{totalHumanCount}人
            </p>
            {onConfirmReady && (
              <button
                type="button"
                onClick={onConfirmReady}
                className={`w-full rounded-xl px-5 py-3 text-sm font-bold transition-colors cursor-pointer min-h-[46px] ${
                  readyToContinue
                    ? 'border border-emerald-600 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                    : 'bg-emerald-800 text-white hover:bg-emerald-700'
                }`}
              >
                {readyToContinue
                  ? '確認完了！（もう一度押すとキャンセル）'
                  : '役職を確認した · 1日目の夜へ'}
              </button>
            )}
            {isHost && totalHumanCount > 1 && onHostForceNext && (
              <button
                type="button"
                onClick={onHostForceNext}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer min-h-[38px]"
              >
                全員を待たずに1日目の夜を始める（ホスト）
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="overflow-hidden rounded-2xl border shadow-lg transition-colors"
      style={{
        backgroundColor: role.surfaceHex,
        borderColor: role.borderHex,
      }}
    >
      {/* Top color bar accent */}
      <div className="h-1.5 w-full" style={{ backgroundColor: role.badgeColor }} />

      <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Player identity + Rich Role Emblem */}
        <div className="flex items-start sm:items-center gap-4">
          <div className="relative shrink-0">
            <RoleMedallion roleId={roleId} size="lg" />
            {player && (
              <div className="absolute -bottom-2 -right-2 rounded-xl border border-slate-200 bg-white p-0.5 shadow-sm">
                <FeignAvatar color={player.color} hat={player.hat} alive={player.alive} size={30} />
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold" style={{ color: role.inkHex }}>
              <span>{role.factionLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{role.canActAtNight ? '夜訪問あり' : 'パッシブ'}</span>
              {player && colorMeta && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-700">
                    {player.name}（{colorMeta.label}の家 · {player.alive ? '生存' : '退場'}）
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2 className="font-display text-xl sm:text-2xl text-slate-900">{role.name}</h2>
              <span className="text-xs font-bold" style={{ color: role.badgeColor }}>
                — {role.motto}
              </span>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-slate-700 max-w-2xl">
              {role.summary}
            </p>
          </div>
        </div>

        {/* Right: Night Action Box & Impostor Teammates */}
        <div className="flex flex-col gap-2 md:max-w-xs shrink-0">
          <div
            className="rounded-xl border bg-white/90 px-3.5 py-2.5 text-xs leading-relaxed"
            style={{ borderColor: role.borderHex, color: role.inkHex }}
          >
            <span className="font-bold block mb-0.5">夜の行動</span>
            <span className="text-slate-700">{role.nightInstruction}</span>
          </div>

          {impostorTeammates.length > 0 && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-900">
              人狼の仲間：{impostorTeammates.map((t) => t.name).join('、')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
