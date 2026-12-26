import React, { useState, useEffect } from 'react';
import { Play, Check, X, RotateCcw, Smartphone } from 'lucide-react';
import { QUEM_SOU_EU_WORDS } from '../data/gamesData';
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

interface RoundResult {
  word: string;
  hit: boolean;
}

export const QuemSouEuGame: React.FC = () => {
  const [duration, setDuration] = useState(60);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [deck, setDeck] = useState<string[]>(() => shuffle(QUEM_SOU_EU_WORDS));
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [flash, setFlash] = useState<'hit' | 'pass' | null>(null);

  useEffect(() => {
    if (phase !== 'playing') return;
    if (timeLeft <= 0) {
      sound.buzzer();
      setPhase('summary');
      return;
    }
    const id = window.setTimeout(() => {
      const next = timeLeft - 1;
      setTimeLeft(next);
      if (next > 0 && next <= 5) sound.tick(true);
    }, 1000);
    return () => window.clearTimeout(id);
  }, [phase, timeLeft]);

  const startGame = () => {
    sound.click();
    setDeck(shuffle(QUEM_SOU_EU_WORDS));
    setIndex(0);
    setResults([]);
    setTimeLeft(duration);
    setPhase('playing');
  };

  const handleAction = (hit: boolean) => {
    const current = deck[index];
    setResults((prev) => [...prev, { word: current, hit }]);
    setFlash(hit ? 'hit' : 'pass');
    window.setTimeout(() => setFlash(null), 280);

    if (hit) {
      sound.success();
      fireConfetti('small');
    } else {
      sound.skip();
    }

    if (index + 1 >= deck.length) {
      setDeck(shuffle(QUEM_SOU_EU_WORDS));
      setIndex(0);
    } else {
      setIndex((i) => i + 1);
    }
  };

  if (phase === 'playing') {
    const currentWord = deck[index];
    const hits = results.filter((r) => r.hit).length;

    return (
      <div
        className={`fixed inset-0 z-50 flex flex-col justify-between transition-colors duration-200 select-none ${
          flash === 'hit'
            ? 'bg-emerald-600'
            : flash === 'pass'
            ? 'bg-rose-600'
            : 'bg-[#070D19]'
        }`}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-4 bg-black/30">
          <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3.5 py-1 text-sm font-black text-emerald-200">
            ✓ {hits} acertos
          </span>
          <span
            className={`text-4xl font-black tabular-nums ${
              timeLeft <= 5 ? 'text-rose-400 animate-pulse' : 'text-amber-300'
            }`}
          >
            {timeLeft}s
          </span>
          <button
            onClick={() => {
              sound.click();
              setPhase('summary');
            }}
            className="rounded-2xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white"
          >
            Encerrar
          </button>
        </div>

        {/* Giant Word + Split Touch Zones */}
        <div className="flex-1 flex flex-col sm:flex-row items-stretch">
          {/* Pass Zone (Left / Top on mobile) */}
          <button
            onClick={() => handleAction(false)}
            className="order-2 sm:order-1 flex-1 sm:max-w-[26%] flex flex-col items-center justify-center gap-2 bg-rose-500/15 hover:bg-rose-500/25 active:bg-rose-500/40 border-t sm:border-t-0 sm:border-r border-rose-400/30 p-5 transition"
          >
            <X className="w-10 h-10 text-rose-300 stroke-[3]" />
            <span className="text-xl font-black text-rose-200 uppercase">PASSAR</span>
          </button>

          {/* Center Giant Word */}
          <div className="order-1 sm:order-2 flex-[2] flex flex-col items-center justify-center px-6 py-8 text-center">
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-amber-300/80 mb-3">
              QUEM SOU EU?
            </span>
            <h2
              key={currentWord}
              className="text-5xl sm:text-7xl md:text-8xl font-black text-white leading-tight break-words animate-pop-in"
            >
              {currentWord}
            </h2>
          </div>

          {/* Hit Zone (Right / Bottom on mobile) */}
          <button
            onClick={() => handleAction(true)}
            className="order-3 flex-1 sm:max-w-[26%] flex flex-col items-center justify-center gap-2 bg-emerald-500/20 hover:bg-emerald-500/30 active:bg-emerald-500/45 border-t sm:border-t-0 sm:border-l border-emerald-400/30 p-5 transition"
          >
            <Check className="w-10 h-10 text-emerald-300 stroke-[3]" />
            <span className="text-xl font-black text-emerald-200 uppercase">ACERTOU!</span>
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'summary') {
    const hits = results.filter((r) => r.hit).length;
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 pb-12 space-y-5">
        <div className="rounded-3xl border border-emerald-400/35 bg-slate-900/90 p-6 text-center space-y-4">
          <h2 className="text-3xl font-black text-gold-gradient">Fim da Rodada!</h2>
          <p className="text-5xl font-black text-emerald-300">
            {hits} <span className="text-lg text-slate-300 font-bold">acertos</span>
          </p>

          {results.length > 0 && (
            <div className="max-h-72 overflow-y-auto space-y-2 text-left pt-2">
              {results.map((r, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between rounded-2xl border px-4 py-2.5 text-sm font-bold ${
                    r.hit
                      ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                      : 'border-rose-400/25 bg-rose-500/10 text-rose-200'
                  }`}
                >
                  <span>{r.word}</span>
                  <span>{r.hit ? '✓ Acertou' : '✗ Passou'}</span>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={startGame}
            className="w-full inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-emerald-400 to-teal-500 py-4.5 text-lg font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition"
          >
            <RotateCcw className="w-5 h-5" />
            Jogar outra rodada
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 pb-12">
      <div className="rounded-3xl border border-emerald-400/30 bg-slate-900/85 p-6 sm:p-8 text-center space-y-6">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-500/20 text-emerald-300">
          <Smartphone className="w-10 h-10 rotate-90" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-white">Coloque o celular na testa!</h2>
          <p className="text-sm sm:text-base text-slate-300">
            Vire o celular na horizontal (ou segure na testa) para a família dar dicas. Toque no lado <strong>Verde</strong> quando acertar ou no <strong>Vermelho</strong> para passar!
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Tempo da rodada
          </p>
          <div className="flex justify-center gap-2">
            {[45, 60, 90, 120].map((sec) => (
              <button
                key={sec}
                onClick={() => {
                  sound.click();
                  setDuration(sec);
                }}
                className={`rounded-2xl px-4 py-2.5 text-sm font-extrabold transition ${
                  duration === sec
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={startGame}
          className="w-full inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-emerald-400 via-teal-400 to-amber-300 py-5 text-xl font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 transition"
        >
          <Play className="w-6 h-6 fill-current" />
          COMEÇAR EM TELA CHEIA
        </button>
      </div>
    </div>
  );
};
