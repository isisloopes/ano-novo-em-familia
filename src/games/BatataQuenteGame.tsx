import React, { useState, useEffect, useRef } from 'react';
import { Flame, Play, RotateCcw } from 'lucide-react';
import { BATATA_QUENTE_TOPICS } from '../data/gamesData';
import { sound } from '../utils/sound';

function pickRandomTopic(exclude?: string): string {
  const candidates = BATATA_QUENTE_TOPICS.filter((t) => t !== exclude);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export const BatataQuenteGame: React.FC = () => {
  const [topic, setTopic] = useState<string>(() => pickRandomTopic());
  const [phase, setPhase] = useState<'ready' | 'active' | 'boom'>('ready');
  const [pulseSpeed, setPulseSpeed] = useState<'slow' | 'medium' | 'fast'>('slow');

  const endTimeRef = useRef<number>(0);
  const totalDurationRef = useRef<number>(20000);
  const timeoutRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const scheduleNextBeep = () => {
    const now = Date.now();
    const remaining = endTimeRef.current - now;

    if (remaining <= 0) {
      setPhase('boom');
      sound.boom();
      return;
    }

    const ratio = remaining / totalDurationRef.current; // 1.0 -> 0.0
    const isUrgent = ratio < 0.28;
    sound.tick(isUrgent);

    if (ratio < 0.28) {
      setPulseSpeed('fast');
    } else if (ratio < 0.6) {
      setPulseSpeed('medium');
    } else {
      setPulseSpeed('slow');
    }

    // Accelerating beep interval: 900ms down to 160ms
    const nextDelay = Math.max(160, Math.floor(160 + ratio * 740));
    timeoutRef.current = window.setTimeout(scheduleNextBeep, Math.min(nextDelay, remaining));
  };

  const startRound = (newTopic = false) => {
    clearTimers();
    if (newTopic) {
      setTopic((prev) => pickRandomTopic(prev));
    }
    // Secret random timer between 10 and 35 seconds
    const secretMs = (10 + Math.floor(Math.random() * 26)) * 1000;
    totalDurationRef.current = secretMs;
    endTimeRef.current = Date.now() + secretMs;
    setPulseSpeed('slow');
    setPhase('active');
    scheduleNextBeep();
  };

  const stopRound = () => {
    clearTimers();
    setPhase('ready');
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-5 pb-12">
      <div
        className={`rounded-3xl border p-6 sm:p-8 text-center space-y-6 shadow-xl transition-colors duration-300 ${
          phase === 'boom'
            ? 'border-red-500 bg-gradient-to-b from-red-950 via-rose-950 to-slate-950'
            : phase === 'active'
            ? 'border-amber-400/50 bg-gradient-to-b from-slate-900 to-[#2A1608]'
            : 'border-yellow-400/30 bg-slate-900/85'
        }`}
      >
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
            Tema da Rodada
          </p>
          <h2 className="text-3xl sm:text-5xl font-black text-white leading-tight">
            {topic}
          </h2>
        </div>

        {/* Bomb Visual */}
        <div className="relative flex items-center justify-center py-6">
          {phase === 'active' && (
            <div
              className={`absolute rounded-full border-4 border-amber-400/40 w-48 h-48 animate-pulse-ring`}
            />
          )}
          <div
            className={`relative flex h-44 w-44 sm:h-52 sm:w-52 items-center justify-center rounded-full border-4 shadow-2xl transition-transform ${
              phase === 'boom'
                ? 'border-red-400 bg-red-600 scale-110'
                : phase === 'active'
                ? pulseSpeed === 'fast'
                  ? 'border-rose-400 bg-gradient-to-br from-rose-600 to-orange-600 animate-bounce'
                  : pulseSpeed === 'medium'
                  ? 'border-orange-400 bg-gradient-to-br from-orange-500 to-amber-600 animate-pulse'
                  : 'border-amber-300 bg-gradient-to-br from-amber-500 to-yellow-600'
                : 'border-white/15 bg-slate-800'
            }`}
          >
            {phase === 'boom' ? (
              <div className="space-y-1">
                <span className="text-6xl block">💥</span>
                <span className="text-3xl font-black text-white">BUM!</span>
              </div>
            ) : (
              <div className="space-y-1">
                <span className="text-6xl block">{phase === 'active' ? '💣' : '🔥'}</span>
                <span className="text-xs font-black uppercase tracking-wider text-white/90">
                  {phase === 'active' ? 'PASSE RÁPIDO!' : 'PRONTO'}
                </span>
              </div>
            )}
          </div>
        </div>

        {phase === 'ready' && (
          <div className="space-y-3">
            <p className="text-sm text-slate-300">
              Fale uma palavra do tema e passe o celular! O alarme vai tocar em um tempo secreto entre <strong>10 e 35 segundos</strong>.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => startRound(false)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-yellow-400 via-orange-400 to-red-500 py-5 text-xl font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 transition"
              >
                <Play className="w-6 h-6 fill-current" />
                ACENDER PAVIO!
              </button>
              <button
                onClick={() => {
                  sound.click();
                  setTopic((prev) => pickRandomTopic(prev));
                }}
                className="rounded-3xl border border-white/15 bg-white/5 px-5 py-4 text-sm font-bold text-slate-200 hover:bg-white/10"
              >
                Outro tema
              </button>
            </div>
          </div>
        )}

        {phase === 'active' && (
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-400/40 bg-orange-500/15 px-4 py-2 text-sm font-bold text-orange-200">
              <Flame className="w-4 h-4 text-orange-400 animate-pulse" />
              <span>Fale algo de “{topic}” e passe o celular!</span>
            </div>
            <div>
              <button
                onClick={stopRound}
                className="rounded-2xl border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-bold text-slate-300 hover:bg-white/10"
              >
                Cancelar rodada
              </button>
            </div>
          </div>
        )}

        {phase === 'boom' && (
          <div className="space-y-4 animate-pop-in">
            <p className="text-lg font-extrabold text-rose-200">
              Quem ficou com o celular na mão paga uma prenda ou sai da rodada! 😂
            </p>
            <button
              onClick={() => startRound(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-amber-400 to-yellow-500 py-5 text-xl font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 transition"
            >
              <RotateCcw className="w-6 h-6" />
              NOVA RODADA COM OUTRO TEMA
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
