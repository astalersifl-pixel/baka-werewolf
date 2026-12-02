import React from 'react';
import {
  AlertCircle,
  Headphones,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { VoiceChatController } from '../hooks/useVoiceChat';
import { PLAYER_COLORS } from '../shared/feignRoles';
import { PublicPlayer } from '../shared/feignTypes';

interface VoiceChatBarProps {
  players: PublicPlayer[];
  myId: string;
  voice: VoiceChatController;
  variant?: 'lobby' | 'game';
}

export const VoiceChatBar: React.FC<VoiceChatBarProps> = ({
  players,
  myId,
  voice,
  variant = 'game',
}) => {
  const humanPlayers = players.filter((p) => !p.isBot && p.connected);
  const voiceParticipants = humanPlayers.filter((p) => p.voiceJoined);
  const isDark = variant === 'game';

  return (
    <section
      aria-label="ボイスチャット"
      className={`overflow-hidden rounded-2xl border px-4 py-3 shadow-md transition-colors ${
        isDark
          ? 'border-white/15 bg-[#08241B]/95 text-white'
          : 'border-slate-200 bg-white text-slate-900'
      }`}
    >
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
        {/* Left: Status + Participant chips */}
        <div className="flex flex-wrap items-center gap-3 min-w-0 flex-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                voice.voiceJoined
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                  : isDark
                  ? 'border-white/15 bg-white/10 text-amber-300'
                  : 'border-slate-200 bg-slate-100 text-emerald-800'
              }`}
            >
              <Headphones className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold leading-tight">
                村ボイスチャット（通話中{' '}
                <span className="font-mono-num">{voiceParticipants.length}</span>/
                <span className="font-mono-num">{humanPlayers.length}</span>人）
              </p>
              <p
                className={`text-[11px] leading-tight mt-0.5 ${
                  voice.autoMutedReason
                    ? 'text-amber-400 font-bold'
                    : isDark
                    ? 'text-emerald-100/70'
                    : 'text-slate-500'
                }`}
              >
                {voice.autoMutedReason
                  ? voice.autoMutedReason
                  : voice.voiceJoined
                  ? voice.effectiveMuted
                    ? 'あなたのマイクはミュート中です'
                    : '通話に接続済み · マイクON'
                  : '参加すると部屋内のプレイヤーと会話できます（殺害・追放時は自動ミュート）'}
              </p>
            </div>
          </div>

          {voiceParticipants.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {voiceParticipants.map((p) => {
                const isMe = p.id === myId;
                const isSpeaking = voice.speakingIds.has(p.id);
                const isMuted = isMe ? voice.effectiveMuted : Boolean(p.voiceMuted);
                const colorMeta = PLAYER_COLORS[p.color];

                return (
                  <div
                    key={p.id}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                      isSpeaking && !isMuted
                        ? isDark
                          ? 'border-emerald-400 bg-emerald-500/25 text-white'
                          : 'border-emerald-600 bg-emerald-50 text-emerald-950'
                        : isDark
                        ? 'border-white/15 bg-white/10 text-emerald-50'
                        : 'border-slate-200 bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: colorMeta.fill }}
                      aria-hidden="true"
                    />
                    <span className="max-w-[78px] truncate">
                      {p.name}
                      {isMe ? '（自分）' : ''}
                    </span>
                    {isMuted ? (
                      <MicOff
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isDark ? 'text-red-300' : 'text-red-600'
                        }`}
                      />
                    ) : (
                      <Mic
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isSpeaking
                            ? isDark
                              ? 'text-emerald-300'
                              : 'text-emerald-600'
                            : isDark
                            ? 'text-emerald-100/60'
                            : 'text-slate-400'
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Controls */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {voice.voiceJoined && (
            <>
              <button
                type="button"
                onClick={voice.toggleMute}
                disabled={Boolean(voice.autoMutedReason)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer min-h-[38px] whitespace-nowrap disabled:opacity-55 ${
                  voice.effectiveMuted
                    ? 'border-red-400/50 bg-red-600 text-white hover:bg-red-500'
                    : isDark
                    ? 'border-emerald-400/40 bg-emerald-600 text-white hover:bg-emerald-500'
                    : 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-600'
                }`}
              >
                {voice.effectiveMuted ? (
                  <MicOff className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Mic className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{voice.effectiveMuted ? 'ミュート中' : 'マイクON'}</span>
              </button>

              <button
                type="button"
                onClick={voice.toggleSpeakerMute}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer min-h-[38px] whitespace-nowrap ${
                  voice.speakerMuted
                    ? isDark
                      ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                      : 'border-amber-300 bg-amber-50 text-amber-900'
                    : isDark
                    ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                    : 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
                }`}
              >
                {voice.speakerMuted ? (
                  <VolumeX className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{voice.speakerMuted ? '相手音声OFF' : '相手音声ON'}</span>
              </button>
            </>
          )}

          {!voice.voiceJoined ? (
            <button
              type="button"
              disabled={voice.isJoining}
              onClick={voice.joinVoice}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-55 transition-colors cursor-pointer min-h-[38px] whitespace-nowrap"
            >
              <PhoneCall className="h-3.5 w-3.5 shrink-0" />
              <span>{voice.isJoining ? 'マイク接続中…' : 'ボイス参加'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={voice.leaveVoice}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer min-h-[38px] whitespace-nowrap ${
                isDark
                  ? 'border-white/20 bg-white/10 text-white hover:bg-red-600/80 hover:border-red-400'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-300'
              }`}
            >
              <PhoneOff className="h-3.5 w-3.5 shrink-0" />
              <span>通話終了</span>
            </button>
          )}
        </div>
      </div>

      {voice.voiceError && (
        <div
          role="alert"
          className="mt-2.5 flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-900"
        >
          <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
          <span>{voice.voiceError}</span>
        </div>
      )}
    </section>
  );
};
