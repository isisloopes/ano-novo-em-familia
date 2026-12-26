import React, { useState, useRef } from 'react';
import { ArrowRight, Shuffle, Sparkles } from 'lucide-react';
import {
  EU_NUNCA_CARDS,
  VERDADE_CARDS,
  DESAFIO_CARDS,
} from '../data/gamesData';
import { sound } from '../utils/sound';
import { fireConfetti } from '../utils/confetti';

type Mode = 'eu-nunca' | 'verdade-desafio';
type VDType = 'verdade' | 'desafio';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const EuNuncaGame: React.FC = () => {
  const [mode, setMode] = useState<Mode>('eu-nunca');
  const [euNuncaDeck, setEuNuncaDeck] = useState(() => shuffle(EU_NUNCA_CARDS));
  const [euNuncaIdx, setEuNuncaIdx] = useState(0);

  const [verdadeDeck, setVerdadeDeck] = useState(() => shuffle(VERDADE_CARDS));
  const [verdadeIdx, setVerdadeIdx] = useState(0);
  const [desafioDeck, setDesafioDeck] = useState(() => shuffle(DESAFIO_CARDS));
  const [desafioIdx, setDesafioIdx] = useState(0);
  const [vdType, setVdType] = useState<VDType>('verdade');

  const touchStartX = useRef<number | null>(null);

  const nextEuNunca = () => {
    sound.flip();
    if (euNuncaIdx + 1 >= euNuncaDeck.length) {
      setEuNuncaDeck(shuffle(EU_NUNCA_CARDS));
      setEuNuncaIdx(0);
    } else {
      setEuNuncaIdx((i) => i + 1);
    }
  };

  const drawVD = (chosen: VDType) => {
    sound.flip();
    setVdType(chosen);
    if (chosen === 'verdade') {
      if (verdadeIdx + 1 >= verdadeDeck.length) {
        setVerdadeDeck(shuffle(VERDADE_CARDS));
        setVerdadeIdx(0);
      } else {
        setVerdadeIdx((i) => i + 1);
      }
    } else {
      fireConfetti('small');
      if (desafioIdx + 1 >= desafioDeck.length) {
        setDesafioDeck(shuffle(DESAFIO_CARDS));
        setDesafioIdx(0);
      } else {
        setDesafioIdx((i) => i + 1);
      }
    }
  };

  const handleNextAny = () => {
    if (mode === 'eu-nunca') {
      nextEuNunca();
    } else {
      drawVD(Math.random() < 0.5 ? 'verdade' : 'desafio');
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 45) {
      handleNextAny();
    }
  };

  const currentText =
    mode === 'eu-nunca'
      ? euNuncaDeck[euNuncaIdx]
      : vdType === 'verdade'
      ? verdadeDeck[verdadeIdx]
      : desafioDeck[desafioIdx];

  return (
    <div className="mx-auto max-w-2xl px-4 py-5 pb-12 space-y-5">
      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-2 rounded-3xl border border-white/10 bg-slate-900/90 p-1.5">
        <button
          onClick={() => {
            sound.click();
            setMode('eu-nunca');
          }}
          className={`rounded-2xl py-3 px-4 text-sm font-black transition ${
            mode === 'eu-nunca'
              ? 'bg-gradient-to-r from-indigo-400 to-sky-400 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          🙋 Eu Nunca (Família)
        </button>
        <button
          onClick={() => {
            sound.click();
            setMode('verdade-desafio');
          }}
          className={`rounded-2xl py-3 px-4 text-sm font-black transition ${
            mode === 'verdade-desafio'
              ? 'bg-gradient-to-r from-amber-400 to-rose-400 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          🎯 Verdade ou Desafio
        </button>
      </div>

      {/* Interactive Card */}
      <div
        onClick={handleNextAny}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`cursor-pointer select-none relative overflow-hidden rounded-[2rem] border-2 p-7 sm:p-10 min-h-[300px] sm:min-h-[330px] flex flex-col items-center justify-between text-center shadow-2xl transition active:scale-[0.99] ${
          mode === 'eu-nunca'
            ? 'border-indigo-400/50 bg-gradient-to-br from-indigo-950 via-slate-900 to-sky-950'
            : vdType === 'verdade'
            ? 'border-sky-400/50 bg-gradient-to-br from-sky-950 via-slate-900 to-indigo-950'
            : 'border-amber-400/60 bg-gradient-to-br from-amber-950 via-slate-900 to-rose-950'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest text-amber-200">
          <Sparkles className="w-3.5 h-3.5" />
          {mode === 'eu-nunca'
            ? `Eu Nunca • ${euNuncaIdx + 1}/${euNuncaDeck.length}`
            : vdType === 'verdade'
            ? '💬 VERDADE'
            : '🔥 DESAFIO'}
        </span>

        <h2
          key={currentText}
          className="my-6 text-2xl sm:text-4xl font-black text-white leading-snug animate-pop-in"
        >
          {currentText}
        </h2>

        <p className="text-xs font-semibold text-slate-400">
          👆 Toque na carta ou deslize para trocar
        </p>
      </div>

      {/* Bottom Action Buttons */}
      {mode === 'eu-nunca' ? (
        <div className="flex gap-3">
          <button
            onClick={nextEuNunca}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-indigo-400 to-sky-400 py-5 text-lg font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 transition"
          >
            Próxima Carta
            <ArrowRight className="w-5 h-5" />
          </button>
          <button
            onClick={() => {
              sound.click();
              setEuNuncaDeck(shuffle(EU_NUNCA_CARDS));
              setEuNuncaIdx(0);
            }}
            aria-label="Embaralhar cartas"
            className="rounded-3xl border border-white/15 bg-white/5 px-5 py-4 text-slate-200 hover:bg-white/10"
          >
            <Shuffle className="w-5 h-5" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => drawVD('verdade')}
            className="rounded-3xl bg-gradient-to-r from-sky-400 to-indigo-400 py-5 text-lg sm:text-xl font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition"
          >
            💬 VERDADE
          </button>
          <button
            onClick={() => drawVD('desafio')}
            className="rounded-3xl bg-gradient-to-r from-amber-400 to-rose-400 py-5 text-lg sm:text-xl font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition"
          >
            🔥 DESAFIO
          </button>
        </div>
      )}
    </div>
  );
};
