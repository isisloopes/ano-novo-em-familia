import React, { useEffect, useState } from 'react';
import { Shuffle, X, Sparkles, AlertTriangle } from 'lucide-react';
import { FamilyPlayer } from '../types/player';
import { PlayerAvatar } from './PlayerAvatar';
import { fireConfetti } from '../utils/confetti';
import { sound } from '../utils/sound';

interface VictoryPreviewModalProps {
  players: FamilyPlayer[];
  initialWinnerId?: string;
  onClose: () => void;
}

export const VictoryPreviewModal: React.FC<VictoryPreviewModalProps> = ({
  players,
  initialWinnerId,
  onClose,
}) => {
  const [winnerId, setWinnerId] = useState<string>(
    () => initialWinnerId || players[0]?.id || ''
  );
  const [simulateFalseAlarm, setSimulateFalseAlarm] = useState(false);

  useEffect(() => {
    fireConfetti('big');
    sound.fanfare();
  }, []);

  if (players.length === 0) return null;

  const winner = players.find((p) => p.id === winnerId) ?? players[0];
  const others = players.filter((p) => p.id !== winner.id);

  const pickWinner = (id: string) => {
    setWinnerId(id);
    fireConfetti('small');
    sound.fanfare();
  };

  const pickRandomWinner = () => {
    if (players.length <= 1) {
      fireConfetti('big');
      sound.fanfare();
      return;
    }
    const candidates = players.filter((p) => p.id !== winner.id);
    const next = candidates[Math.floor(Math.random() * candidates.length)];
    if (next) pickWinner(next.id);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#060A14]/95 p-3 sm:p-4 backdrop-blur-lg overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Prévia da tela de vitória e chororô"
    >
      <div className="w-full max-w-2xl rounded-[2rem] border-2 border-amber-400/60 bg-gradient-to-b from-[#161D36] via-[#0F172A] to-[#1E1433] p-5 sm:p-8 text-center space-y-5 shadow-2xl shadow-amber-500/20 my-auto animate-pop-in">
        {/* Preview Controls Bar */}
        <div className="rounded-2xl border border-white/15 bg-slate-950/75 p-3 space-y-2.5 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-amber-200">
              <Sparkles className="w-3.5 h-3.5" />
              Modo Prévia — Escolha quem ganha
            </span>
            <button
              type="button"
              onClick={() => {
                sound.click();
                onClose();
              }}
              aria-label="Fechar prévia"
              className="rounded-xl bg-white/10 p-1.5 text-slate-300 hover:bg-white/20 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {players.map((p) => {
              const isSelected = p.id === winner.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => pickWinner(p.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-black transition ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'bg-white/5 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <span>{isSelected ? '👑' : '😊'}</span>
                  <span className="truncate max-w-[120px]">{p.name}</span>
                </button>
              );
            })}

            {players.length > 1 && (
              <button
                type="button"
                onClick={pickRandomWinner}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-400/10 px-2.5 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/20 transition"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Sortear
              </button>
            )}
          </div>

          {others.length > 0 && (
            <div className="flex items-center justify-between pt-1 border-t border-white/10">
              <label className="inline-flex items-center gap-2 text-[11px] font-bold text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={simulateFalseAlarm}
                  onChange={(e) => {
                    sound.click();
                    setSimulateFalseAlarm(e.target.checked);
                  }}
                  className="accent-rose-400 w-3.5 h-3.5 rounded"
                />
                <AlertTriangle className="w-3.5 h-3.5 text-rose-300" />
                <span>Simular Alarme Falso no 1º perdedor</span>
              </label>
            </div>
          )}
        </div>

        {/* Exact Bingo Finale Header */}
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-amber-400/20 px-4 py-1 text-xs font-black uppercase tracking-widest text-amber-200">
            🎆 FIM DA RODADA DE BINGO! 🥂
          </span>
          <h2 className="text-3xl sm:text-5xl font-black text-gold-gradient leading-tight">
            PARABÉNS AOS CAMPEÕES!
          </h2>
        </div>

        {/* Grand Champion Stage (Cartela Cheia) — Full Body Vertical Showcase */}
        <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300/70 bg-gradient-to-br from-amber-500/25 via-yellow-500/15 to-emerald-500/15 p-5 sm:p-6 space-y-3">
          <div className="flex flex-col items-center">
            <div className="relative inline-flex flex-col items-center pt-6">
              <PlayerAvatar
                key={`winner-${winner.id}`}
                player={winner}
                mood="celebrate"
                size="xl"
                variant="fullbody"
              />
              <span className="absolute -left-8 top-14 text-3xl animate-bounce">🎉</span>
              <span className="absolute -right-8 top-14 text-3xl animate-bounce">✨</span>
            </div>
            <p className="mt-4 text-xs font-extrabold uppercase tracking-widest text-amber-300">
              🏆 Grande Campeão — Cartela Cheia
            </p>
            <p className="text-2xl sm:text-4xl font-black text-white">
              {winner.name}
            </p>
            {winner.nickname && (
              <span className="text-xs font-bold text-amber-200/90">
                “{winner.nickname}”
              </span>
            )}
          </div>
        </div>

        {/* All Other Players Crying — Full Body with Funny Speech Bubble */}
        <div className="rounded-3xl border border-rose-400/45 bg-rose-950/35 p-4 sm:p-5 space-y-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
            {others.length === 0
              ? '😭 Prévia do Modo Chorando (cadastre mais jogadores para ver o grupo todo!)'
              : simulateFalseAlarm
              ? '😭 Chororô da Rodada — Quem deu Alarme Falso paga Prenda! 🎡'
              : '😭 Chororô da Rodada — Não foi dessa vez!'}
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            {(others.length > 0 ? others : [winner]).map((entry, idx) => {
              const isFalseAlarm = others.length > 0 && simulateFalseAlarm && idx === 0;
              return (
                <div
                  key={`cry-${entry.id}`}
                  className={`flex flex-col items-center gap-2 rounded-3xl border p-4 ${
                    isFalseAlarm
                      ? 'border-rose-400/70 bg-rose-950/60 shadow-lg shadow-rose-500/15'
                      : 'border-sky-400/30 bg-slate-950/80'
                  }`}
                >
                  <PlayerAvatar
                    player={entry}
                    mood="cry"
                    size="md"
                    variant="fullbody"
                    speechBubble={
                      isFalseAlarm ? 'ALARME FALSO! 😭' : 'NÃO FOI DESSA VEZ!'
                    }
                  />
                  <div className="text-center">
                    <p className="text-base font-black text-rose-100">{entry.name}</p>
                    {isFalseAlarm ? (
                      <p className="text-[11px] font-bold text-rose-300">
                        🎡 Alarme falso (Cartela Cheia) — Paga prenda!
                      </p>
                    ) : (
                      <p className="text-[11px] font-semibold text-sky-300/90">
                        Ficou no quase... 💧
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              fireConfetti('big');
              sound.fanfare();
            }}
            className="rounded-2xl border border-amber-400/40 bg-amber-400/15 px-4 py-3.5 text-sm font-black text-amber-200 hover:bg-amber-400/25 active:scale-95 transition"
          >
            🎆 Mais Fogos!
          </button>
          {players.length > 1 && (
            <button
              type="button"
              onClick={pickRandomWinner}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 py-3.5 px-5 text-base font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition"
            >
              <Shuffle className="w-5 h-5" />
              Testar Outro Campeão
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              sound.click();
              onClose();
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-5 py-3.5 text-sm font-bold text-slate-200 hover:bg-white/10 transition"
          >
            Fechar Prévia
          </button>
        </div>
      </div>
    </div>
  );
};
