import React from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { sound } from '../utils/sound';

interface GameHeaderProps {
  title: string;
  emoji: string;
  onBack: () => void;
  backLabel?: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  rightSlot?: React.ReactNode;
}

export const GameHeader: React.FC<GameHeaderProps> = ({
  title,
  emoji,
  onBack,
  backLabel = 'Menu',
  soundEnabled,
  onToggleSound,
  rightSlot,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-white/10 bg-[#0B1120]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-3 sm:px-5">
        <button
          onClick={() => {
            sound.click();
            onBack();
          }}
          className="inline-flex items-center gap-1.5 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2.5 text-sm font-bold text-amber-200 hover:bg-amber-400/20 active:scale-95 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{backLabel}</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xl sm:text-2xl shrink-0">{emoji}</span>
          <h1 className="truncate text-base sm:text-xl font-extrabold text-white">
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {rightSlot}
          <button
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Desligar som' : 'Ligar som'}
            className={`p-2.5 rounded-2xl border transition active:scale-95 ${
              soundEnabled
                ? 'border-amber-400/30 bg-amber-400/10 text-amber-200'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </header>
  );
};
