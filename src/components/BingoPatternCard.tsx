import React from 'react';

export type BingoPatternType =
  | 'horizontal'
  | 'vertical'
  | 'diagonal'
  | 'four-corners'
  | 'full-card';

interface BingoPatternCardProps {
  pattern: BingoPatternType;
  selected?: boolean;
  onClick?: () => void;
  compact?: boolean;
  badgeText?: string;
}

const PATTERN_META: Record<
  BingoPatternType,
  {
    title: string;
    subtitle: string;
    headerBg: string;
    borderColor: string;
    dotColor: string;
    cells: number[]; // indices 0..24
  }
> = {
  horizontal: {
    title: 'Horizontal',
    subtitle: 'Uma linha inteira deitada (5 casas)',
    headerBg: 'bg-sky-500',
    borderColor: 'border-sky-400/60',
    dotColor: 'bg-sky-400 text-slate-950',
    cells: [5, 6, 7, 8, 9],
  },
  vertical: {
    title: 'Vertical',
    subtitle: 'Uma coluna inteira em pé (5 casas)',
    headerBg: 'bg-violet-500',
    borderColor: 'border-violet-400/60',
    dotColor: 'bg-violet-400 text-slate-950',
    cells: [1, 6, 11, 16, 21],
  },
  diagonal: {
    title: 'Diagonal',
    subtitle: 'De ponta a ponta cruzando o centro',
    headerBg: 'bg-emerald-500',
    borderColor: 'border-emerald-400/60',
    dotColor: 'bg-emerald-400 text-slate-950',
    cells: [0, 6, 12, 18, 24],
  },
  'four-corners': {
    title: '4 Pontas',
    subtitle: 'Apenas os 4 cantos da cartela',
    headerBg: 'bg-pink-500',
    borderColor: 'border-pink-400/60',
    dotColor: 'bg-pink-400 text-slate-950',
    cells: [0, 4, 20, 24],
  },
  'full-card': {
    title: 'Cartela Cheia',
    subtitle: 'Todos os números da cartela marcados',
    headerBg: 'bg-amber-500',
    borderColor: 'border-amber-400/70',
    dotColor: 'bg-amber-400 text-slate-950',
    cells: Array.from({ length: 25 }, (_, i) => i),
  },
};

const SAMPLE_NUMS = [
  3, 19, 34, 52, 68,
  8, 22, 41, 56, 71,
  11, 25, 0, 49, 63,
  14, 28, 39, 58, 74,
  5, 27, 44, 54, 66,
];

export const BingoPatternCard: React.FC<BingoPatternCardProps> = ({
  pattern,
  selected = true,
  onClick,
  compact = false,
  badgeText,
}) => {
  const meta = PATTERN_META[pattern];
  const highlighted = new Set(meta.cells);
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left rounded-3xl border-2 transition-all overflow-hidden flex flex-col ${
        compact ? 'p-2.5 gap-2' : 'p-3.5 gap-3'
      } ${
        selected
          ? `${meta.borderColor} bg-slate-900/95 shadow-lg shadow-black/30`
          : 'border-white/10 bg-slate-900/45 opacity-55 hover:opacity-80'
      } ${onClick ? 'cursor-pointer active:scale-[0.98]' : ''}`}
    >
      {/* Mini B-I-N-G-O Card Illustration */}
      <div className="w-full rounded-2xl overflow-hidden border border-white/15 bg-slate-950/90 shadow-inner">
        <div
          className={`grid grid-cols-5 text-center font-black text-white ${meta.headerBg} ${
            compact ? 'text-[9px] py-0.5' : 'text-xs py-1'
          }`}
        >
          {['B', 'I', 'N', 'G', 'O'].map((l) => (
            <span key={l}>{l}</span>
          ))}
        </div>
        <div className="grid grid-cols-5 gap-[2px] p-1 bg-slate-800/70">
          {SAMPLE_NUMS.map((num, idx) => {
            const isFree = idx === 12;
            const isHit = highlighted.has(idx);
            return (
              <div
                key={idx}
                className={`aspect-square flex items-center justify-center rounded-md font-extrabold leading-none ${
                  compact ? 'text-[8px]' : 'text-[10px]'
                } ${
                  isHit
                    ? `${meta.dotColor} shadow-sm scale-[1.03]`
                    : 'bg-slate-950/90 text-slate-500'
                }`}
              >
                {isFree ? '★' : num}
              </div>
            );
          })}
        </div>
      </div>

      {/* Label */}
      <div className="space-y-0.5">
        <div className="flex items-center justify-between gap-1.5">
          <span className={`font-black text-white ${compact ? 'text-xs' : 'text-sm sm:text-base'}`}>
            {meta.title}
          </span>
          {badgeText && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                selected ? 'bg-emerald-400 text-slate-950' : 'bg-white/10 text-slate-400'
              }`}
            >
              {badgeText}
            </span>
          )}
        </div>
        {!compact && (
          <p className="text-[11px] sm:text-xs text-slate-400 leading-snug">{meta.subtitle}</p>
        )}
      </div>
    </Wrapper>
  );
};
