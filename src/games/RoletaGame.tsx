import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Plus, Trash2, RotateCcw, Sparkles, Users, PartyPopper, ArrowLeft } from 'lucide-react';
import { DEFAULT_ROLETA_ITEMS } from '../data/gamesData';
import { loadFamilyPlayers } from '../types/player';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { sound } from '../utils/sound';
import { fireConfetti } from '../utils/confetti';

const SLICE_COLORS = [
  '#EAB308',
  '#EC4899',
  '#8B5CF6',
  '#0EA5E9',
  '#10B981',
  '#F97316',
  '#EF4444',
  '#6366F1',
  '#14B8A6',
  '#F59E0B',
];

const FAMILY_PRESET = [
  'Mãe',
  'Pai',
  'Vovó',
  'Vovô',
  'Tia',
  'Tio',
  'Primo(a)',
  'Anfitrião da Festa',
];

interface RoletaGameProps {
  returnLabel?: string;
  onReturn?: () => void;
}

export const RoletaGame: React.FC<RoletaGameProps> = ({ returnLabel, onReturn }) => {
  const [items, setItems] = useLocalStorage<string[]>('anf_roleta_items', DEFAULT_ROLETA_ITEMS);
  const [newItem, setNewItem] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const angleRef = useRef<number>(0);
  const animRef = useRef<number | null>(null);

  const drawWheel = useCallback(
    (currentAngle: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const size = 340;
      if (canvas.width !== size * dpr) {
        canvas.width = size * dpr;
        canvas.height = size * dpr;
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const radius = size / 2 - 10;
      const count = Math.max(items.length, 1);
      const sliceAngle = (2 * Math.PI) / count;

      // Outer golden ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 6, 0, 2 * Math.PI);
      ctx.fillStyle = '#FACC15';
      ctx.fill();

      for (let i = 0; i < count; i++) {
        const start = currentAngle + i * sliceAngle;
        const end = start + sliceAngle;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, start, end);
        ctx.closePath();
        ctx.fillStyle = SLICE_COLORS[i % SLICE_COLORS.length];
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#0B1120';
        ctx.stroke();

        // Text
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(start + sliceAngle / 2);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 4;

        const label = items[i] ?? '';
        const truncated = label.length > 20 ? `${label.slice(0, 18)}…` : label;
        ctx.fillText(truncated, radius - 14, 4);
        ctx.restore();
      }

      // Center hub
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, 2 * Math.PI);
      ctx.fillStyle = '#0B1120';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FEF08A';
      ctx.stroke();

      ctx.restore();
    },
    [items]
  );

  useEffect(() => {
    drawWheel(angleRef.current);
  }, [drawWheel]);

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  const spin = () => {
    if (spinning || items.length < 2) return;
    setSpinning(true);
    setWinner(null);

    const startAngle = angleRef.current;
    const extraSpins = (5 + Math.random() * 4) * 2 * Math.PI;
    const totalDelta = extraSpins + Math.random() * 2 * Math.PI;
    const duration = 4200;
    const startTime = performance.now();

    const sliceAngle = (2 * Math.PI) / items.length;
    let lastSliceIdx = -1;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out deceleration
      const eased = 1 - Math.pow(1 - t, 3);
      const current = startAngle + totalDelta * eased;
      angleRef.current = current;
      drawWheel(current);

      // Pointer is at top (-PI/2)
      const normalized = (((-Math.PI / 2 - current) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const currentSlice = Math.floor(normalized / sliceAngle) % items.length;
      if (currentSlice !== lastSliceIdx) {
        lastSliceIdx = currentSlice;
        sound.wheelTick();
      }

      if (t < 1) {
        animRef.current = requestAnimationFrame(step);
      } else {
        setSpinning(false);
        const chosen = items[currentSlice];
        setWinner(chosen);
        sound.fanfare();
        fireConfetti('medium');
      }
    };

    animRef.current = requestAnimationFrame(step);
  };

  const addItem = () => {
    const val = newItem.trim();
    if (!val) return;
    sound.click();
    setItems((prev) => [...prev, val]);
    setNewItem('');
  };

  const removeItem = (idx: number) => {
    if (items.length <= 2) return;
    sound.click();
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-5 pb-12 space-y-5">
      {/* Wheel Stage */}
      <div className="rounded-3xl border border-pink-400/30 bg-gradient-to-b from-slate-900 to-[#1E102B] p-5 sm:p-7 flex flex-col items-center gap-5 shadow-xl">
        {/* Pointer + Canvas */}
        <div className="relative flex items-center justify-center">
          {/* Top Pointer Triangle */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[26px] border-t-amber-300 drop-shadow-[0_3px_6px_rgba(0,0,0,0.7)]" />
          <canvas
            ref={canvasRef}
            onClick={spin}
            className="w-[310px] h-[310px] sm:w-[340px] sm:h-[340px] cursor-pointer select-none"
          />
        </div>

        {winner && (
          <div className="w-full max-w-md rounded-2xl border border-amber-400/50 bg-amber-400/15 p-4 text-center space-y-3 animate-pop-in">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-1">
                🎉 Resultado da Roleta
              </p>
              <p className="text-xl sm:text-2xl font-black text-white">{winner}</p>
            </div>
            {onReturn && returnLabel && (
              <button
                onClick={() => {
                  sound.click();
                  onReturn();
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-emerald-400/50 bg-emerald-500/20 py-3 px-4 text-sm font-black text-emerald-200 hover:bg-emerald-500/30 active:scale-95 transition"
              >
                <ArrowLeft className="w-4 h-4" />
                Prenda paga! Voltar para {returnLabel}
              </button>
            )}
          </div>
        )}

        <button
          onClick={spin}
          disabled={spinning || items.length < 2}
          className="w-full max-w-md inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-amber-300 via-yellow-400 to-pink-300 py-5 text-xl font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 disabled:opacity-45 transition"
        >
          <Sparkles className="w-6 h-6" />
          {spinning ? 'GIRANDO...' : 'GIRAR ROLETA!'}
        </button>
      </div>

      {/* Edit Items */}
      <div className="rounded-3xl border border-white/10 bg-slate-900/85 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-amber-200">
            Itens na Roleta ({items.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                sound.click();
                setItems(DEFAULT_ROLETA_ITEMS);
                setWinner(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/20"
            >
              <PartyPopper className="w-3.5 h-3.5" />
              Prendas Ano Novo
            </button>
            <button
              onClick={() => {
                sound.click();
                const fam = loadFamilyPlayers().map((p) => p.name);
                setItems(fam.length >= 2 ? fam : FAMILY_PRESET);
                setWinner(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-pink-400/30 bg-pink-500/10 px-3 py-1.5 text-xs font-bold text-pink-200 hover:bg-pink-500/20"
            >
              <Users className="w-3.5 h-3.5" />
              Nomes da Família
            </button>
          </div>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addItem()}
            placeholder="Adicionar prenda ou nome..."
            className="flex-1 rounded-2xl border border-white/15 bg-slate-950/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-pink-400"
          />
          <button
            onClick={addItem}
            disabled={!newItem.trim()}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-pink-500 px-4 py-3 text-sm font-black text-white hover:bg-pink-400 disabled:opacity-40"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {items.map((item, idx) => (
            <div
              key={`${item}-${idx}`}
              className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-slate-950/50 px-3.5 py-2.5 text-sm"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-3 w-3 rounded-full shrink-0"
                  style={{ backgroundColor: SLICE_COLORS[idx % SLICE_COLORS.length] }}
                />
                <span className="truncate font-semibold text-slate-200">{item}</span>
              </div>
              <button
                onClick={() => removeItem(idx)}
                disabled={items.length <= 2}
                aria-label="Remover item"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-25"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            onClick={() => {
              sound.click();
              setItems(DEFAULT_ROLETA_ITEMS);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-amber-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar padrão
          </button>
        </div>
      </div>
    </div>
  );
};
