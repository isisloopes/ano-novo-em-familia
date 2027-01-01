import React from 'react';
import { Sparkles, Volume2, VolumeX, WifiOff, Users, ChevronRight, Clapperboard } from 'lucide-react';
import { GAMES, GameId } from '../types/game';
import { CountdownBanner } from './CountdownBanner';
import { PlayerAvatar } from './PlayerAvatar';
import { loadFamilyPlayers } from '../types/player';
import { sound } from '../utils/sound';

interface HubProps {
  onSelectGame: (game: Exclude<GameId, 'hub'>) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export const Hub: React.FC<HubProps> = ({ onSelectGame, soundEnabled, onToggleSound }) => {
  const familyPlayers = loadFamilyPlayers();
  return (
    <div className="min-h-screen pb-10">
      <div className="mx-auto max-w-5xl px-4 pt-5 sm:px-6 sm:pt-8 space-y-6">
        {/* Top Festive Header */}
        <header className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Hub Festivo Offline</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-gold-gradient leading-tight">
              Ano Novo em Família
            </h1>
            <p className="text-sm sm:text-base text-slate-300/90 max-w-xl">
              {GAMES.length} jogos prontos para animar a virada na sala, na varanda ou espelhado na TV.
            </p>
          </div>

          <button
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Desligar efeitos sonoros' : 'Ligar efeitos sonoros'}
            className={`shrink-0 flex items-center gap-2 rounded-2xl border px-3.5 py-3 text-sm font-semibold transition active:scale-95 ${
              soundEnabled
                ? 'border-amber-400/40 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
                : 'border-slate-700 bg-slate-900/80 text-slate-400 hover:text-slate-200'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Som Ligado' : 'Sem Som'}</span>
          </button>
        </header>

        {/* Midnight Countdown */}
        <CountdownBanner />

        {/* Global Family Players & Avatar Video Studio Banners */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <button
            onClick={() => {
              sound.click();
              onSelectGame('jogadores');
            }}
            className="w-full group flex items-center justify-between gap-3 rounded-3xl border border-amber-400/35 bg-gradient-to-r from-amber-500/15 via-slate-900/90 to-fuchsia-500/15 p-4 sm:p-5 text-left hover:border-amber-300/70 active:scale-[0.99] transition shadow-lg"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
                <Users className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-lg font-black text-white group-hover:text-amber-200 transition">
                    Jogadores da Família
                  </h2>
                  <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200">
                    {familyPlayers.length} cadastrado{familyPlayers.length === 1 ? '' : 's'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 truncate">
                  {familyPlayers.length === 0
                    ? 'Cadastre fotos ou bonequinhos uma vez para os jogos!'
                    : 'Adicionar fotos, editar avatares ou gerenciar participantes'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {familyPlayers.length > 0 && (
                <div className="hidden sm:flex -space-x-2">
                  {familyPlayers.slice(0, 4).map((p) => (
                    <PlayerAvatar key={p.id} player={p} size="xs" mood="normal" />
                  ))}
                </div>
              )}
              <ChevronRight className="w-5 h-5 text-amber-300 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          <button
            onClick={() => {
              sound.click();
              onSelectGame('estudio-avatares');
            }}
            className="w-full group flex items-center justify-between gap-3 rounded-3xl border border-fuchsia-400/35 bg-gradient-to-r from-fuchsia-500/15 via-slate-900/90 to-sky-500/15 p-4 sm:p-5 text-left hover:border-fuchsia-300/75 active:scale-[0.99] transition shadow-lg"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-fuchsia-400/20 text-fuchsia-300">
                <Clapperboard className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-lg font-black text-white group-hover:text-fuchsia-200 transition">
                    Estúdio de Avatares IA
                  </h2>
                  <span className="rounded-full bg-fuchsia-400/20 px-2.5 py-0.5 text-[11px] font-extrabold text-fuchsia-200">
                    Grátis • MP4
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 truncate">
                  Envie a foto fixa e gere os vídeos Comemorando 👑 e Chorando 😭
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-fuchsia-300 shrink-0 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        {/* Games Grid */}
        <section aria-label="Escolha um jogo">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <span>Escolha a brincadeira</span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
                {GAMES.length} jogos
              </span>
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <WifiOff className="w-3.5 h-3.5 text-emerald-400" />
              100% Offline
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {GAMES.map((game) => (
              <button
                key={game.id}
                onClick={() => {
                  sound.click();
                  onSelectGame(game.id);
                }}
                className={`group relative overflow-hidden rounded-3xl border bg-gradient-to-br ${game.accentFrom} ${game.accentTo} bg-slate-900/80 ${game.borderGlow} p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/30 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-amber-400`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl shadow-inner ${game.iconBg} group-hover:scale-105 transition-transform`}
                  >
                    {game.emoji}
                  </div>
                  <span className="rounded-full border border-white/15 bg-slate-950/60 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-200/90">
                    {game.badge}
                  </span>
                </div>

                <div className="mt-4 space-y-1">
                  <h3 className="text-xl font-extrabold text-white group-hover:text-amber-200 transition-colors">
                    {game.title}
                  </h3>
                  <p className="text-sm text-slate-300/85 leading-snug">
                    {game.subtitle}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        <footer className="pt-4 text-center text-xs text-slate-500">
          Dica: adicione à tela inicial do celular para jogar em tela cheia sem internet ✨
        </footer>
      </div>
    </div>
  );
};
