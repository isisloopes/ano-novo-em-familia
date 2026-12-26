import React, { useState, useEffect } from 'react';
import { Play, Check, ArrowRight, RotateCcw } from 'lucide-react';
import { CINCO_SEGUNDOS_QUESTIONS } from '../data/gamesData';
import { sound } from '../utils/sound';
import { fireConfetti } from '../utils/confetti';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const CincoSegundosGame: React.FC = () => {
  const [deck, setDeck] = useState<string[]>(() => shuffle(CINCO_SEGUNDOS_QUESTIONS));
  const [idx, setIdx] = useState(0);
  const [msLeft, setMsLeft] = useState(5000);
  const [status, setStatus] = useState<'ready' | 'running' | 'timesup' | 'won'>('ready');
  const [score, setScore] = useState(0);

  useEffect(() => {
    if (status !== 'running') return;
    if (msLeft <= 0) {
      setStatus('timesup');
      sound.buzzer();
      return;
    }
    const id = window.setTimeout(() => {
      const next = Math.max(0, msLeft - 100);
      setMsLeft(next);
      if (next > 0 && next % 1000 === 0) {
        sound.tick(next <= 2000);
      }
    }, 100);
    return () => window.clearTimeout(id);
  }, [status, msLeft]);

  const startTimer = () => {
    sound.tick(false);
    setMsLeft(5000);
    setStatus('running');
  };

  const markWon = () => {
    sound.success();
    fireConfetti('small');
    setScore((s) => s + 1);
    setStatus('won');
  };

  const nextQuestion = () => {
    sound.click();
    if (idx + 1 >= deck.length) {
      setDeck(shuffle(CINCO_SEGUNDOS_QUESTIONS));
      setIdx(0);
    } else {
      setIdx((i) => i + 1);
    }
    setMsLeft(5000);
    setStatus('ready');
  };

  const secondsDisplay = (msLeft / 1000).toFixed(1);
  const progressPct = (msLeft / 5000) * 100;

  return (
    <div className="mx-auto max-w-2xl px-4 py-5 pb-12 space-y-5">
      <div className="rounded-3xl border border-orange-400/35 bg-gradient-to-b from-slate-900 to-[#22140B] p-6 sm:p-8 text-center space-y-6 shadow-xl">
        <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-slate-400">
          <span>
            Carta {idx + 1} / {deck.length}
          </span>
          <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-emerald-200">
            Acertos na roda: {score}
          </span>
        </div>

        {/* Question */}
        <div className="min-h-[130px] flex items-center justify-center rounded-3xl border border-amber-400/25 bg-slate-950/75 p-6">
          <h2
            key={deck[idx]}
            className="text-2xl sm:text-4xl font-black text-white leading-snug animate-pop-in"
          >
            {deck[idx]}
          </h2>
        </div>

        {/* Giant 5s Timer */}
        <div className="space-y-3">
          <div
            className={`text-7xl sm:text-8xl font-black tabular-nums leading-none transition-colors ${
              status === 'timesup'
                ? 'text-rose-500 animate-bounce'
                : status === 'won'
                ? 'text-emerald-400'
                : msLeft <= 2000 && status === 'running'
                ? 'text-rose-400'
                : 'text-amber-300'
            }`}
          >
            {status === 'timesup' ? 'BZZZT!' : status === 'won' ? 'MANDOU BEM!' : `${secondsDisplay}s`}
          </div>

          <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full transition-all duration-100 ${
                msLeft <= 2000 ? 'bg-rose-500' : 'bg-gradient-to-r from-amber-400 to-orange-500'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Controls */}
        {status === 'ready' && (
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={startTimer}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-orange-400 via-amber-400 to-yellow-400 py-5 text-xl font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 transition"
            >
              <Play className="w-6 h-6 fill-current" />
              VALENDO 5 SEGUNDOS!
            </button>
            <button
              onClick={nextQuestion}
              className="rounded-3xl border border-white/15 bg-white/5 px-5 py-4 text-sm font-bold text-slate-300 hover:bg-white/10"
            >
              Trocar carta
            </button>
          </div>
        )}

        {status === 'running' && (
          <button
            onClick={markWon}
            className="w-full inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-emerald-400 to-teal-500 py-5 text-xl font-black text-slate-950 shadow-xl active:scale-95 transition"
          >
            <Check className="w-7 h-7 stroke-[3]" />
            CONSEGUIU FALAR OS 3!
          </button>
        )}

        {(status === 'timesup' || status === 'won') && (
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={nextQuestion}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-amber-400 to-orange-400 py-5 text-xl font-black text-slate-950 shadow-xl active:scale-95 transition"
            >
              PRÓXIMA PERGUNTA
              <ArrowRight className="w-6 h-6" />
            </button>
            <button
              onClick={startTimer}
              className="inline-flex items-center justify-center gap-2 rounded-3xl border border-white/15 bg-white/5 px-5 py-4 text-sm font-bold text-slate-200 hover:bg-white/10"
            >
              <RotateCcw className="w-4 h-4" />
              Repetir 5s
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
