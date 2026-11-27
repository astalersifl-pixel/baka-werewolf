import React from 'react';
import { MEMO_TAG_OPTIONS, PLAYER_COLORS } from '../shared/feignRoles';
import { PublicPlayer } from '../shared/feignTypes';

export interface PlayerMemo {
  tagId: string;
  note: string;
}

interface MemoPadProps {
  players: PublicPlayer[];
  memos: Record<string, PlayerMemo>;
  onChangeMemo: (playerId: string, patch: Partial<PlayerMemo>) => void;
}

export const MemoPad: React.FC<MemoPadProps> = ({ players, memos, onChangeMemo }) => {
  return (
    <div className="space-y-2.5 overflow-y-auto max-h-[430px] pr-1 game-scroll">
      <p className="text-xs text-slate-500">
        誰が何の役職をCOしたか、おバカ疑惑があるかを整理しよう（このメモは自分だけに見えます）。
      </p>

      {players.map((p) => {
        const memo = memos[p.id] ?? { tagId: 'none', note: '' };
        const colorMeta = PLAYER_COLORS[p.color];
        const tagMeta =
          MEMO_TAG_OPTIONS.find((t) => t.id === memo.tagId) ?? MEMO_TAG_OPTIONS[0];

        return (
          <div
            key={p.id}
            className={`rounded-xl border p-2.5 transition-opacity ${
              p.alive
                ? 'border-slate-200 bg-white'
                : 'border-slate-200 bg-slate-100 opacity-65'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-3.5 w-3.5 rounded-sm border border-slate-900/20 shrink-0"
                  style={{ backgroundColor: colorMeta.fill }}
                  aria-hidden="true"
                />
                <span className="text-xs font-bold text-slate-900 truncate">
                  {p.name}
                  {!p.alive && ' (退場)'}
                </span>
              </div>

              <select
                value={memo.tagId}
                onChange={(e) => onChangeMemo(p.id, { tagId: e.target.value })}
                aria-label={`${p.name}の役職メモタグ`}
                style={{ backgroundColor: tagMeta.color }}
                className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-bold text-slate-900 focus:outline-none cursor-pointer"
              >
                {MEMO_TAG_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} style={{ backgroundColor: '#FFFFFF' }}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              value={memo.note}
              onChange={(e) => onChangeMemo(p.id, { note: e.target.value })}
              placeholder="メモ（例：初日に青を調査→人狼or医者）"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
          </div>
        );
      })}
    </div>
  );
};
