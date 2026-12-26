import React, { useEffect, useState } from 'react';
import { Clock, Eye, EyeOff, Pencil, Sparkles, Check, X } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { fireConfetti } from '../utils/confetti';
import { sound } from '../utils/sound';

function getNextNewYearISO(): string {
  const now = new Date();
  const nextYear = now.getFullYear() + 1;
  return `${nextYear}-01-01T00:00`;
}

export const CountdownBanner: React.FC = () => {
  const [visible, setVisible] = useLocalStorage<boolean>('anf_countdown_visible', true);
  const [targetIso, setTargetIso] = useLocalStorage<string>('anf_countdown_target', getNextNewYearISO());
  const [editing, setEditing] = useState(false);
  const [draftIso, setDraftIso] = useState(targetIso);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [celebrated, setCelebrated] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const targetDate = new Date(targetIso);
  const diffMs = Math.max(0, targetDate.getTime() - nowMs);
  const isFinished = diffMs === 0 && !isNaN(targetDate.getTime());

  useEffect(() => {
    if (isFinished && !celebrated) {
      setCelebrated(true);
      fireConfetti('big');
      sound.fanfare();
    } else if (!isFinished && celebrated) {
      setCelebrated(false);
    }
  }, [isFinished, celebrated]);

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');

  const handleSave = () => {
    if (draftIso && !isNaN(new Date(draftIso).getTime())) {
      setTargetIso(draftIso);
    }
    setEditing(false);
    sound.click();
  };

  if (!visible) {
    return (
      <div className="flex justify-center">
        <button
          onClick={() => {
            sound.click();
            setVisible(true);
          }}
          className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-slate-900/70 px-4 py-2 text-xs font-medium text-amber-200/80 hover:border-amber-400/50 hover:text-amber-200 transition"
        >
          <Eye className="w-3.5 h-3.5" />
          Mostrar contagem para a meia-noite
        </button>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-amber-400/30 bg-gradient-to-br from-slate-900/90 via-[#131C31]/90 to-amber-950/30 p-4 sm:p-5 shadow-lg shadow-amber-500/5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-amber-300">
          <Clock className="w-4 h-4 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold tracking-wide uppercase">
            {isFinished ? 'Chegou a Virada!' : 'Contagem para a Meia-Noite'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              sound.click();
              setDraftIso(targetIso);
              setEditing((e) => !e);
            }}
            aria-label="Editar horário da contagem"
            title="Editar data/hora"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-amber-200 transition"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              sound.click();
              setVisible(false);
            }}
            aria-label="Ocultar contagem"
            title="Ocultar contagem"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-amber-200 transition"
          >
            <EyeOff className="w-4 h-4" />
          </button>
        </div>
      </div>

      {editing ? (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="datetime-local"
            value={draftIso}
            onChange={(e) => setDraftIso(e.target.value)}
            className="flex-1 rounded-2xl border border-amber-400/40 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-2xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 transition"
            >
              <Check className="w-4 h-4" />
              Salvar
            </button>
            <button
              onClick={() => setEditing(false)}
              className="inline-flex items-center justify-center rounded-2xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-slate-300 hover:bg-white/10 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : isFinished ? (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-1">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-7 h-7 text-amber-300 animate-pulse" />
            <span className="text-2xl sm:text-3xl font-black text-gold-gradient">
              FELIZ ANO NOVO! 🥂✨
            </span>
          </div>
          <button
            onClick={() => {
              fireConfetti('big');
              sound.fanfare();
            }}
            className="rounded-2xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300 active:scale-95 transition"
          >
            Soltar Fogos 🎆
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2 sm:gap-3 text-center">
          {[
            { value: pad(days), label: 'Dias' },
            { value: pad(hours), label: 'Horas' },
            { value: pad(minutes), label: 'Min' },
            { value: pad(seconds), label: 'Seg' },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-amber-400/20 bg-slate-950/60 py-2.5 px-1 sm:py-3"
            >
              <div className="text-2xl sm:text-4xl font-black tabular-nums text-amber-200 leading-none">
                {item.value}
              </div>
              <div className="mt-1 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
