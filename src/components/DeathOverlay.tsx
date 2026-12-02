import React from 'react';
import { Anchor, Gavel, Ghost, Skull, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FEIGN_ROLES } from '../shared/feignRoles';
import { PrivatePlayerState, PublicPlayer } from '../shared/feignTypes';
import { FeignAvatar } from './FeignAvatar';
import { RoleMedallion } from './RoleCard';

interface DeathOverlayProps {
  open: boolean;
  player: PublicPlayer;
  privateState: PrivatePlayerState | null;
  onDismiss: () => void;
}

export const DeathOverlay: React.FC<DeathOverlayProps> = ({
  open,
  player,
  privateState,
  onDismiss,
}) => {
  const reason = player.deathReason ?? 'KILLED';
  const deathDay = player.deathDay ?? 1;
  const trueRole = privateState?.trueRole ?? player.revealedRoleOnDeath ?? 'investigator';
  const apparentRole = privateState?.apparentRole ?? player.revealedRoleOnDeath ?? 'investigator';
  const isInsane = trueRole === 'insane';
  const isJesterExiled = trueRole === 'jester' && reason === 'EXILED';

  const config = (() => {
    if (isJesterExiled) {
      return {
        eyebrow: `${deathDay}日目 · 昼の処刑`,
        title: 'まんまと追放された！',
        subtitle: '道化師（てるてる）の策略がハマり、村を出し抜きました！',
        accentHex: '#DB2777',
        borderHex: '#F9A8D4',
        surfaceHex: '#FDF2F8',
        icon: <Sparkles className="h-9 w-9 text-pink-600" />,
      };
    }
    if (reason === 'BAITED') {
      return {
        eyebrow: `${deathDay}日目 · 夜の返り討ち`,
        title: 'ベイトの罠に倒れた！',
        subtitle: '襲撃した相手は「ベイト（おとり）」だった…見事に道連れにされました。',
        accentHex: '#CA8A04',
        borderHex: '#FDE047',
        surfaceHex: '#FEFCE8',
        icon: <Anchor className="h-9 w-9 text-amber-600" />,
      };
    }
    if (reason === 'EXILED') {
      return {
        eyebrow: `${deathDay}日目 · 投票結果`,
        title: '村から追放された…',
        subtitle: '昼の投票により最多票を集め、村を去ることになりました。',
        accentHex: '#EA580C',
        borderHex: '#FDBA74',
        surfaceHex: '#FFF7ED',
        icon: <Gavel className="h-9 w-9 text-orange-600" />,
      };
    }
    return {
      eyebrow: `${deathDay}日目 · 夜の惨劇`,
      title: 'あなたは無残に倒れた…',
      subtitle: '闇夜に忍び寄った何者かの襲撃を受け、命を落としました。',
      accentHex: '#DC2626',
      borderHex: '#FCA5A5',
      surfaceHex: '#FEF2F2',
      icon: <Skull className="h-9 w-9 text-red-600" />,
    };
  })();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="death-overlay-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
        >
          {/* Dramatic crimson/violet radial vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0"
            style={{
              background: isJesterExiled
                ? 'radial-gradient(circle at center, rgba(219,39,119,0.22) 0%, transparent 65%)'
                : 'radial-gradient(circle at center, rgba(220,38,38,0.28) 0%, transparent 68%)',
            }}
          />

          <motion.div
            initial={{ scale: 0.84, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, y: 12, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="relative w-full max-w-md overflow-hidden rounded-2xl border-2 bg-[#F8FAFC] text-slate-900 shadow-2xl"
            style={{ borderColor: config.accentHex }}
          >
            {/* Top dramatic banner */}
            <div
              className="flex items-center justify-between px-5 py-2.5 text-xs font-bold text-white"
              style={{ backgroundColor: config.accentHex }}
            >
              <span className="font-mono-num">{config.eyebrow}</span>
              <span className="inline-flex items-center gap-1">
                <Ghost className="h-3.5 w-3.5" />
                <span>YOU DIED</span>
              </span>
            </div>

            <div className="p-6 text-center space-y-5">
              {/* Animated icon + dead avatar */}
              <div className="flex items-center justify-center gap-4">
                <motion.div
                  initial={{ rotate: -14, scale: 0.7 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ delay: 0.12, type: 'spring', stiffness: 260, damping: 16 }}
                  className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 bg-white shadow-md"
                  style={{ borderColor: config.borderHex }}
                >
                  {config.icon}
                </motion.div>

                <motion.div
                  initial={{ x: 14, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.18, duration: 0.25 }}
                  className="rounded-2xl border border-slate-200 bg-white p-1.5 shadow-md"
                >
                  <FeignAvatar color={player.color} hat={player.hat} alive={false} size={56} />
                </motion.div>
              </div>

              <div className="space-y-1.5">
                <h2
                  id="death-overlay-title"
                  className="font-display text-2xl sm:text-3xl text-slate-900"
                >
                  {config.title}
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
                  {config.subtitle}
                </p>
              </div>

              {/* True Role Reveal Box for the eliminated player */}
              <div
                className="rounded-xl border p-3.5 text-left flex items-center gap-3"
                style={{
                  backgroundColor: config.surfaceHex,
                  borderColor: config.borderHex,
                }}
              >
                <RoleMedallion
                  roleId={trueRole}
                  faction={privateState?.myFaction}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-500">あなたの真の正体</p>
                  {isInsane ? (
                    <p className="text-sm font-bold text-amber-900">
                      実は「おバカ」だった！（自認：{FEIGN_ROLES[apparentRole].name}）
                    </p>
                  ) : (
                    <p className="text-sm font-bold text-slate-900">
                      {FEIGN_ROLES[trueRole].name} ·{' '}
                      <span className="text-xs text-slate-600">
                        {privateState?.myFaction === 'IMPOSTOR' &&
                        FEIGN_ROLES[trueRole].faction !== 'IMPOSTOR'
                          ? '人狼陣営（裏切り）'
                          : FEIGN_ROLES[trueRole].factionLabel}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <p className="text-xs text-slate-500">
                これからは幽霊として試合の行方を見守ることができます（ボイスは自動ミュート中）。
              </p>

              <button
                type="button"
                onClick={onDismiss}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer min-h-[46px]"
              >
                <Ghost className="h-4 w-4" />
                <span>幽霊として観戦する</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
