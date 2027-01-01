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
  const [cinquinaId, setCinquinaId] = useState<string | null>(() => {
    const firstId = initialWinnerId || players[0]?.id || '';
    const other = players.find((p) => p.id !== firstId);
    return players.length >= 3 && other ? other.id : null;
  });
  const [simulateFalseAlarm, setSimulateFalseAlarm] = useState(false);

  useEffect(() => {
    fireConfetti('big');
    sound.fanfare();
  }, []);

  if (players.length === 0) return null;

  const winner = players.find((p) => p.id === winnerId) ?? players[0];
  const cinquinaWinner =
    cinquinaId && cinquinaId !== winner.id
      ? players.find((p) => p.id === cinquinaId) ?? null
      : null;

  const others = players.filter(
    (p) => p.id !== winner.id && p.id !== cinquinaWinner?.id
  );

  const pickWinner = (id: string) => {
    setWinnerId(id);
    if (cinquinaId === id) {
      const nextCinquina = players.find((p) => p.id !== id);
      setCinquinaId(players.length >= 3 && nextCinquina ? nextCinquina.id : null);
    }
    fireConfetti('small');
    sound.fanfare();
  };

  const pickRandomWinners = () => {
    if (players.length <= 1) {
      fireConfetti('big');
      sound.fanfare();
      return;
    }
    const candidates = players.filter((p) => p.id !== winner.id);
    const nextMain = candidates[Math.floor(Math.random() * candidates.length)];
    if (!nextMain) return;
    setWinnerId(nextMain.id);

    if (players.length >= 3) {
      const cinquinaCandidates = players.filter((p) => p.id !== nextMain.id);
      const nextCinquina =
        cinquinaCandidates[Math.floor(Math.random() * cinquinaCandidates.length)];
      setCinquinaId(nextCinquina?.id ?? null);
    } else {
      setCinquinaId(null);
    }
    fireConfetti('small');
    sound.fanfare();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#060A14]/95 p-3 sm:p-4 backdrop-blur-lg overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Prévia da tela de vitória e chororô"
    >
      <div className="w-full max-w-6xl rounded-[2rem] border-2 border-amber-400/60 bg-gradient-to-b from-[#161D36] via-[#0F172A] to-[#1E1433] p-4 sm:p-6 text-center space-y-4 shadow-2xl shadow-amber-500/20 my-auto animate-pop-in">
        {/* Preview Controls Bar */}
        <div className="rounded-2xl border border-white/15 bg-slate-950/75 p-3 space-y-2 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-amber-200">
              <Sparkles className="w-3.5 h-3.5" />
              Modo Prévia — Escolha os ganhadores
            </span>
            <div className="flex items-center gap-2">
              {players.length > 1 && (
                <button
                  type="button"
                  onClick={pickRandomWinners}
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-xs font-bold text-amber-200 hover:bg-amber-400/20 transition"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Sortear
                </button>
              )}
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
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-extrabold uppercase text-amber-300 mr-1">
              👑 Grande Campeão:
            </span>
            {players.map((p) => {
              const isSelected = p.id === winner.id;
              return (
                <button
                  key={`main-${p.id}`}
                  type="button"
                  onClick={() => pickWinner(p.id)}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-black transition ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'bg-white/5 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <span className="truncate max-w-[110px]">{p.name}</span>
                </button>
              );
            })}
          </div>

          {players.length >= 2 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/10">
              <span className="text-[10px] font-extrabold uppercase text-emerald-300 mr-1">
                🏅 Cinquina:
              </span>
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  setCinquinaId(null);
                }}
                className={`rounded-xl px-2.5 py-1 text-xs font-bold transition ${
                  !cinquinaWinner
                    ? 'bg-slate-600 text-white'
                    : 'bg-white/5 text-slate-400 hover:bg-white/15'
                }`}
              >
                Nenhum
              </button>
              {players
                .filter((p) => p.id !== winner.id)
                .map((p) => {
                  const isSelected = cinquinaWinner?.id === p.id;
                  return (
                    <button
                      key={`cinq-${p.id}`}
                      type="button"
                      onClick={() => {
                        sound.click();
                        setCinquinaId(p.id);
                      }}
                      className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-black transition ${
                        isSelected
                          ? 'bg-emerald-400 text-slate-950 shadow'
                          : 'bg-white/5 text-slate-200 hover:bg-white/15'
                      }`}
                    >
                      <span className="truncate max-w-[110px]">{p.name}</span>
                    </button>
                  );
                })}

              {others.length > 0 && (
                <label className="ml-auto inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-300 cursor-pointer">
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
                  <span>Alarme Falso</span>
                </label>
              )}
            </div>
          )}
        </div>

        {/* Exact Bingo Finale Header */}
        <div className="space-y-0.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-amber-400/20 px-4 py-0.5 text-[11px] font-black uppercase tracking-widest text-amber-200">
            🎆 FIM DA RODADA DE BINGO! 🥂
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-gold-gradient leading-tight">
            PARABÉNS AOS CAMPEÕES!
          </h2>
        </div>

        {/* Winners Row: Grand Champion (Larger) + Cinquina Winner (Slightly Smaller) side by side */}
        <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300/70 bg-gradient-to-br from-amber-500/25 via-yellow-500/15 to-emerald-500/15 px-4 py-5 sm:px-6 sm:py-6">
          <div className="flex flex-wrap items-end justify-center gap-6 sm:gap-10">
            {/* Grand Champion (Cartela Cheia) */}
            <div className="flex flex-col items-center">
              <div className="relative inline-flex flex-col items-center pt-5">
                <PlayerAvatar
                  key={`winner-${winner.id}`}
                  player={winner}
                  mood="celebrate"
                  size="lg"
                  variant="fullbody"
                />
                <span className="absolute -left-7 top-12 text-2xl sm:text-3xl animate-bounce">
                  🎉
                </span>
                <span className="absolute -right-7 top-12 text-2xl sm:text-3xl animate-bounce">
                  ✨
                </span>
              </div>
              <p className="mt-3 text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                🏆 Grande Campeão — Cartela Cheia
              </p>
              <p className="text-2xl sm:text-3xl font-black text-white leading-tight">
                {winner.name}
              </p>
              {winner.nickname && (
                <span className="text-xs font-bold text-amber-200/90">
                  “{winner.nickname}”
                </span>
              )}
            </div>

            {/* Cinquina Winner — Slightly Smaller beside Grand Champion */}
            {cinquinaWinner && (
              <div className="flex flex-col items-center rounded-3xl border border-emerald-400/45 bg-emerald-950/40 px-4 py-3.5 shadow-lg">
                <div className="pt-2">
                  <PlayerAvatar
                    key={`cinquina-${cinquinaWinner.id}`}
                    player={cinquinaWinner}
                    mood="celebrate"
                    size="md"
                    variant="fullbody"
                  />
                </div>
                <p className="mt-2.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                  🏅 Campeão da Cinquina
                </p>
                <p className="text-lg sm:text-xl font-black text-white leading-tight">
                  {cinquinaWinner.name}
                </p>
                <span className="text-[11px] font-semibold text-emerald-200/80">
                  1ª Cinquina
                </span>
              </div>
            )}
          </div>
        </div>

        {/* All Other Players Crying — Side by Side Underneath the Winners */}
        <div className="rounded-3xl border border-rose-400/45 bg-rose-950/35 p-3.5 sm:p-4 space-y-3">
          <p className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
            {others.length === 0
              ? '😭 Prévia do Modo Chorando (cadastre mais jogadores para ver o grupo todo!)'
              : simulateFalseAlarm
              ? '😭 Chororô da Rodada — Quem deu Alarme Falso paga Prenda! 🎡'
              : '😭 Chororô da Rodada — Não foi dessa vez!'}
          </p>

          <div className="flex flex-nowrap items-end justify-start sm:justify-center gap-2.5 sm:gap-3 overflow-x-auto pb-1">
            {(others.length > 0 ? others : [winner]).map((entry, idx) => {
              const isFalseAlarm = others.length > 0 && simulateFalseAlarm && idx === 0;
              return (
                <div
                  key={`cry-${entry.id}`}
                  className={`shrink-0 w-[124px] sm:w-[138px] flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 ${
                    isFalseAlarm
                      ? 'border-rose-400/70 bg-rose-950/60 shadow-lg shadow-rose-500/15'
                      : 'border-sky-400/30 bg-slate-950/80'
                  }`}
                >
                  <PlayerAvatar
                    player={entry}
                    mood="cry"
                    size="sm"
                    variant="fullbody"
                    speechBubble={
                      isFalseAlarm ? 'ALARME FALSO! 😭' : 'NÃO FOI DESSA VEZ!'
                    }
                  />
                  <div className="text-center w-full">
                    <p className="text-xs sm:text-sm font-black text-rose-100 truncate">
                      {entry.name}
                    </p>
                    {isFalseAlarm ? (
                      <p className="text-[10px] font-bold text-rose-300 leading-tight">
                        🎡 Paga prenda!
                      </p>
                    ) : (
                      <p className="text-[10px] font-semibold text-sky-300/90 leading-tight">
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
        <div className="flex flex-col sm:flex-row gap-2.5 pt-0.5">
          <button
            type="button"
            onClick={() => {
              fireConfetti('big');
              sound.fanfare();
            }}
            className="rounded-2xl border border-amber-400/40 bg-amber-400/15 px-4 py-3 text-sm font-black text-amber-200 hover:bg-amber-400/25 active:scale-95 transition"
          >
            🎆 Mais Fogos!
          </button>
          {players.length > 1 && (
            <button
              type="button"
              onClick={pickRandomWinners}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 py-3 px-5 text-sm sm:text-base font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition"
            >
              <Shuffle className="w-5 h-5" />
              Testar Outros Ganhadores
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              sound.click();
              onClose();
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-slate-200 hover:bg-white/10 transition"
          >
            Fechar Prévia
          </button>
        </div>
      </div>
    </div>
  );
};
