import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Check, SkipForward, Trophy, Shuffle } from 'lucide-react';
import {
  MIMICA_CATEGORIES,
  MimicaCategory,
  getWordsForCategory,
} from '../data/mimicaWords';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { sound } from '../utils/sound';
import { fireConfetti } from '../utils/confetti';

interface MimicaScore {
  teamAName: string;
  teamBName: string;
  teamAScore: number;
  teamBScore: number;
  activeTeam: 'A' | 'B';
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const TIMER_OPTIONS = [30, 45, 60, 90];

export const MimicaGame: React.FC = () => {
  const [scores, setScores] = useLocalStorage<MimicaScore>('anf_mimica_scores', {
    teamAName: 'Time A',
    teamBName: 'Time B',
    teamAScore: 0,
    teamBScore: 0,
    activeTeam: 'A',
  });
  const [category, setCategory] = useLocalStorage<MimicaCategory>('anf_mimica_cat', 'misturado');
  const [duration, setDuration] = useLocalStorage<number>('anf_mimica_duration', 60);

  const [deck, setDeck] = useState<string[]>(() => shuffle(getWordsForCategory(category)));
  const [deckIndex, setDeckIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(duration);
  const [running, setRunning] = useState(false);
  const [roundHits, setRoundHits] = useState(0);
  const [roundEnded, setRoundEnded] = useState(false);

  const prevCatRef = useRef(category);

  useEffect(() => {
    if (prevCatRef.current !== category) {
      prevCatRef.current = category;
      setDeck(shuffle(getWordsForCategory(category)));
      setDeckIndex(0);
    }
  }, [category]);

  useEffect(() => {
    if (!running) return;
    if (timeLeft <= 0) {
      setRunning(false);
      setRoundEnded(true);
      sound.buzzer();
      return;
    }
    const id = window.setTimeout(() => {
      const next = timeLeft - 1;
      setTimeLeft(next);
      if (next > 0 && next <= 5) {
        sound.tick(true);
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [running, timeLeft]);

  const currentWord = deck[deckIndex] ?? 'Fim das palavras!';

  const nextWord = () => {
    if (deckIndex + 1 >= deck.length) {
      setDeck(shuffle(getWordsForCategory(category)));
      setDeckIndex(0);
    } else {
      setDeckIndex((i) => i + 1);
    }
  };

  const handleStartRound = () => {
    sound.click();
    if (roundEnded || timeLeft === 0) {
      setTimeLeft(duration);
      setRoundHits(0);
      setRoundEnded(false);
      nextWord();
    }
    setRunning(true);
  };

  const handleHit = () => {
    sound.success();
    fireConfetti('small');
    setRoundHits((h) => h + 1);
    setScores((prev) => ({
      ...prev,
      teamAScore: prev.activeTeam === 'A' ? prev.teamAScore + 1 : prev.teamAScore,
      teamBScore: prev.activeTeam === 'B' ? prev.teamBScore + 1 : prev.teamBScore,
    }));
    nextWord();
  };

  const handleSkip = () => {
    sound.skip();
    nextWord();
  };

  const switchTeamAndPrepare = () => {
    sound.click();
    setScores((prev) => ({
      ...prev,
      activeTeam: prev.activeTeam === 'A' ? 'B' : 'A',
    }));
    setRunning(false);
    setRoundEnded(false);
    setRoundHits(0);
    setTimeLeft(duration);
    nextWord();
  };

  const resetScores = () => {
    sound.click();
    setScores((prev) => ({ ...prev, teamAScore: 0, teamBScore: 0 }));
    setRoundHits(0);
    setRunning(false);
    setRoundEnded(false);
    setTimeLeft(duration);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-5 pb-12 space-y-5">
      {/* Scoreboard */}
      <div className="grid grid-cols-2 gap-3">
        {(['A', 'B'] as const).map((team) => {
          const isActive = scores.activeTeam === team;
          const name = team === 'A' ? scores.teamAName : scores.teamBName;
          const pts = team === 'A' ? scores.teamAScore : scores.teamBScore;
          return (
            <div
              key={team}
              onClick={() => {
                if (!running) {
                  sound.click();
                  setScores((p) => ({ ...p, activeTeam: team }));
                }
              }}
              className={`cursor-pointer rounded-3xl border p-3.5 sm:p-4 transition ${
                isActive
                  ? 'border-violet-400 bg-violet-500/20 shadow-lg shadow-violet-500/15'
                  : 'border-white/10 bg-slate-900/75 opacity-80 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <input
                  type="text"
                  value={name}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    setScores((p) =>
                      team === 'A'
                        ? { ...p, teamAName: e.target.value }
                        : { ...p, teamBName: e.target.value }
                    )
                  }
                  aria-label={`Nome do Time ${team}`}
                  className="w-full bg-transparent text-sm sm:text-base font-extrabold text-white focus:outline-none focus:underline"
                />
                {isActive && (
                  <span className="shrink-0 rounded-full bg-violet-400 px-2 py-0.5 text-[10px] font-black uppercase text-slate-950">
                    Vez
                  </span>
                )}
              </div>
              <div className="text-3xl sm:text-4xl font-black tabular-nums text-amber-300">
                {pts} <span className="text-xs font-semibold text-slate-400">pts</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Category & Timer Settings */}
      <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-4 space-y-3.5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
            Categoria
          </p>
          <div className="flex flex-wrap gap-2">
            {MIMICA_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                disabled={running}
                onClick={() => {
                  sound.click();
                  setCategory(cat.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-2xl border px-3 py-2 text-xs sm:text-sm font-bold transition disabled:opacity-50 ${
                  category === cat.id
                    ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                    : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25'
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mr-1">
              Tempo:
            </span>
            {TIMER_OPTIONS.map((sec) => (
              <button
                key={sec}
                disabled={running}
                onClick={() => {
                  sound.click();
                  setDuration(sec);
                  setTimeLeft(sec);
                  setRoundEnded(false);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition disabled:opacity-50 ${
                  duration === sec
                    ? 'bg-violet-400 text-slate-950'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>

          <button
            onClick={resetScores}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Zerar placar
          </button>
        </div>
      </div>

      {/* Play Card */}
      <div className="rounded-3xl border border-violet-400/35 bg-gradient-to-b from-slate-900 to-[#17122D] p-6 sm:p-8 text-center space-y-6 shadow-xl">
        {/* Timer Display */}
        <div className="flex items-center justify-between">
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold text-slate-300">
            Palavra {deckIndex + 1} de {deck.length}
          </span>
          <div
            className={`text-4xl sm:text-5xl font-black tabular-nums transition-colors ${
              timeLeft <= 5 && running
                ? 'text-rose-400 animate-pulse'
                : 'text-amber-300'
            }`}
          >
            {timeLeft}s
          </div>
          <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200">
            Rodada: +{roundHits}
          </span>
        </div>

        {/* Word Box */}
        <div className="min-h-[150px] sm:min-h-[180px] flex flex-col items-center justify-center rounded-3xl border border-amber-400/25 bg-slate-950/75 px-5 py-6">
          {!running && !roundEnded ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-violet-300">
                Vez de: <strong>{scores.activeTeam === 'A' ? scores.teamAName : scores.teamBName}</strong>
              </p>
              <p className="text-xl sm:text-2xl font-bold text-slate-300">
                Toque em Iniciar para revelar a palavra!
              </p>
            </div>
          ) : roundEnded ? (
            <div className="space-y-2 animate-pop-in">
              <Trophy className="w-10 h-10 text-amber-300 mx-auto" />
              <p className="text-2xl sm:text-3xl font-black text-amber-300">Tempo Esgotado!</p>
              <p className="text-base text-slate-200">
                {scores.activeTeam === 'A' ? scores.teamAName : scores.teamBName} fez{' '}
                <strong className="text-emerald-300">{roundHits} ponto(s)</strong> nesta rodada!
              </p>
            </div>
          ) : (
            <div key={currentWord} className="animate-pop-in">
              <p className="text-xs font-bold uppercase tracking-widest text-amber-300/80 mb-2">
                Faça a mímica de:
              </p>
              <p className="text-3xl sm:text-5xl font-black text-white leading-tight break-words">
                {currentWord}
              </p>
            </div>
          )}
        </div>

        {/* Controls */}
        {running ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleSkip}
                className="flex items-center justify-center gap-2 rounded-3xl border border-rose-400/40 bg-rose-500/20 py-5 text-lg sm:text-xl font-black text-rose-200 hover:bg-rose-500/30 active:scale-95 transition"
              >
                <SkipForward className="w-6 h-6" />
                PULAR
              </button>
              <button
                onClick={handleHit}
                className="flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-emerald-400 to-teal-500 py-5 text-lg sm:text-xl font-black text-slate-950 shadow-lg shadow-emerald-500/25 hover:brightness-105 active:scale-95 transition"
              >
                <Check className="w-6 h-6 stroke-[3]" />
                ACERTOU (+1)
              </button>
            </div>
            <button
              onClick={() => {
                sound.click();
                setRunning(false);
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-bold text-slate-300 hover:bg-white/10"
            >
              <Pause className="w-4 h-4" />
              Pausar tempo
            </button>
          </div>
        ) : roundEnded ? (
          <button
            onClick={switchTeamAndPrepare}
            className="w-full rounded-3xl bg-gradient-to-r from-amber-400 to-yellow-500 py-5 text-xl font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition"
          >
            Passar a vez para {scores.activeTeam === 'A' ? scores.teamBName : scores.teamAName} →
          </button>
        ) : (
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleStartRound}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-violet-400 via-fuchsia-400 to-amber-300 py-5 text-xl font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition"
            >
              <Play className="w-6 h-6 fill-current" />
              INICIAR RODADA
            </button>
            <button
              onClick={() => {
                sound.click();
                setDeck(shuffle(getWordsForCategory(category)));
                setDeckIndex(0);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-3xl border border-white/15 bg-white/5 px-5 py-4 text-sm font-bold text-slate-200 hover:bg-white/10"
            >
              <Shuffle className="w-4 h-4" />
              Embaralhar
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
