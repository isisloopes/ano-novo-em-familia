import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Sparkles, CheckSquare, Square } from 'lucide-react';
import { STOP_CATEGORIES } from '../data/gamesData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { sound } from '../utils/sound';
import { fireConfetti } from '../utils/confetti';

const BASE_LETTERS = 'ABCDEFGHIJLMNOPQRSTUVXZ'.split('');
const HARD_LETTERS = ['K', 'W', 'Y'];
const TIMER_OPTIONS = [0, 45, 60, 90, 120];

export const StopGame: React.FC = () => {
  const [includeHard, setIncludeHard] = useLocalStorage<boolean>('anf_stop_hard', false);
  const [usedLetters, setUsedLetters] = useLocalStorage<string[]>('anf_stop_used', []);
  const [selectedCategories, setSelectedCategories] = useLocalStorage<string[]>(
    'anf_stop_cats',
    STOP_CATEGORIES
  );
  const [duration, setDuration] = useLocalStorage<number>('anf_stop_duration', 60);

  const [currentLetter, setCurrentLetter] = useState<string | null>(
    usedLetters.length > 0 ? usedLetters[usedLetters.length - 1] : null
  );
  const [spinning, setSpinning] = useState(false);
  const [displayLetter, setDisplayLetter] = useState<string | null>(currentLetter);
  const [timeLeft, setTimeLeft] = useState<number>(duration);
  const [running, setRunning] = useState(false);

  const pool = includeHard ? [...BASE_LETTERS, ...HARD_LETTERS].sort() : BASE_LETTERS;
  const remaining = pool.filter((l) => !usedLetters.includes(l));

  useEffect(() => {
    if (!running || duration === 0) return;
    if (timeLeft <= 0) {
      setRunning(false);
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
  }, [running, timeLeft, duration]);

  const drawLetter = () => {
    if (spinning || remaining.length === 0) return;
    setRunning(false);
    setSpinning(true);
    let ticks = 0;
    const interval = window.setInterval(() => {
      const rnd = pool[Math.floor(Math.random() * pool.length)];
      setDisplayLetter(rnd);
      sound.wheelTick();
      ticks++;
      if (ticks >= 14) {
        window.clearInterval(interval);
        const chosen = remaining[Math.floor(Math.random() * remaining.length)];
        setDisplayLetter(chosen);
        setCurrentLetter(chosen);
        setUsedLetters((prev) => [...prev, chosen]);
        setSpinning(false);
        setTimeLeft(duration);
        if (duration > 0) setRunning(true);
        sound.fanfare();
        fireConfetti('small');
      }
    }, 70);
  };

  const resetLetters = () => {
    sound.click();
    setUsedLetters([]);
    setCurrentLetter(null);
    setDisplayLetter(null);
    setRunning(false);
    setTimeLeft(duration);
  };

  const toggleCategory = (cat: string) => {
    sound.click();
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-5 pb-12 space-y-5">
      {/* Main Letter Stage */}
      <div className="rounded-3xl border border-sky-400/30 bg-gradient-to-b from-slate-900 to-[#0E1A30] p-6 text-center space-y-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-slate-400">
          <span>
            Sorteadas: <strong className="text-sky-300">{usedLetters.length}</strong> / {pool.length}
          </span>
          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-300">
            <input
              type="checkbox"
              checked={includeHard}
              onChange={(e) => {
                sound.click();
                setIncludeHard(e.target.checked);
              }}
              className="accent-sky-400 w-4 h-4 rounded"
            />
            <span>Incluir K, W, Y</span>
          </label>
        </div>

        {/* Big Letter Circle */}
        <div className="flex justify-center">
          <div className="relative flex h-44 w-44 sm:h-52 sm:w-52 items-center justify-center rounded-full border-4 border-sky-300/60 bg-gradient-to-br from-sky-500/30 via-cyan-600/20 to-slate-950 shadow-2xl">
            {displayLetter ? (
              <span
                key={displayLetter}
                className="text-8xl sm:text-9xl font-black text-white drop-shadow animate-pop-in"
              >
                {displayLetter}
              </span>
            ) : (
              <Sparkles className="w-12 h-12 text-sky-300/60" />
            )}
          </div>
        </div>

        {/* Timer Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {TIMER_OPTIONS.map((sec) => (
            <button
              key={sec}
              onClick={() => {
                sound.click();
                setDuration(sec);
                setTimeLeft(sec);
                setRunning(false);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                duration === sec
                  ? 'bg-sky-400 text-slate-950'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {sec === 0 ? 'Sem timer' : `${sec}s`}
            </button>
          ))}
        </div>

        {duration > 0 && currentLetter && (
          <div className="flex items-center justify-center gap-3">
            <span
              className={`text-4xl font-black tabular-nums ${
                timeLeft <= 5 && running ? 'text-rose-400 animate-pulse' : 'text-amber-300'
              }`}
            >
              {timeLeft}s
            </span>
            <button
              onClick={() => {
                sound.click();
                if (timeLeft === 0) setTimeLeft(duration);
                setRunning((r) => !r);
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-bold text-white hover:bg-white/15"
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {running ? 'Pausar' : 'Continuar'}
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
          <button
            onClick={drawLetter}
            disabled={spinning || remaining.length === 0}
            className="flex-1 rounded-3xl bg-gradient-to-r from-sky-300 via-cyan-300 to-amber-300 py-4.5 px-6 text-xl font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 disabled:opacity-40 transition"
          >
            {remaining.length === 0 ? 'TODAS SORTEADAS!' : 'SORTEAR LETRA'}
          </button>
          <button
            onClick={resetLetters}
            className="inline-flex items-center justify-center gap-2 rounded-3xl border border-white/15 bg-white/5 px-5 py-4 text-sm font-bold text-slate-200 hover:bg-white/10"
          >
            <RotateCcw className="w-4 h-4" />
            Reiniciar
          </button>
        </div>

        {/* Used Letters History */}
        {usedLetters.length > 0 && (
          <div className="pt-3 border-t border-white/10">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Letras já sorteadas
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {usedLetters.map((l) => (
                <span
                  key={l}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black ${
                    l === currentLetter
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 border border-white/10'
                  }`}
                >
                  {l}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Categories List */}
      <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 space-y-3">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-amber-200">
          Categorias Sugeridas ({selectedCategories.length} ativas)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {STOP_CATEGORIES.map((cat) => {
            const active = selectedCategories.includes(cat);
            return (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-bold transition ${
                  active
                    ? 'border-sky-400/40 bg-sky-500/15 text-white'
                    : 'border-white/5 bg-slate-950/40 text-slate-500 line-through'
                }`}
              >
                {active ? (
                  <CheckSquare className="w-5 h-5 text-sky-300 shrink-0" />
                ) : (
                  <Square className="w-5 h-5 text-slate-600 shrink-0" />
                )}
                <span>{cat}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
