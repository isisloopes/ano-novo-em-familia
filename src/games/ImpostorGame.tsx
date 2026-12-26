import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, ShieldAlert, Play, Pause, RotateCcw, Users } from 'lucide-react';
import { IMPOSTOR_WORDS, ImpostorWord } from '../data/gamesData';
import { sound } from '../utils/sound';
import { fireConfetti } from '../utils/confetti';

type Phase = 'setup' | 'reveal' | 'discuss' | 'result';

interface PlayerRole {
  playerNumber: number;
  isImpostor: boolean;
}

export const ImpostorGame: React.FC = () => {
  const [playerCount, setPlayerCount] = useState(6);
  const [impostorCount, setImpostorCount] = useState<1 | 2>(1);
  const [phase, setPhase] = useState<Phase>('setup');
  const [secret, setSecret] = useState<ImpostorWord>(IMPOSTOR_WORDS[0]);
  const [roles, setRoles] = useState<PlayerRole[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [holdingReveal, setHoldingReveal] = useState(false);

  const [timeLeft, setTimeLeft] = useState(180);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (phase !== 'discuss' || !running) return;
    if (timeLeft <= 0) {
      setRunning(false);
      sound.buzzer();
      return;
    }
    const id = window.setTimeout(() => {
      const next = timeLeft - 1;
      setTimeLeft(next);
      if (next > 0 && next <= 5) sound.tick(true);
    }, 1000);
    return () => window.clearTimeout(id);
  }, [phase, running, timeLeft]);

  const startRound = () => {
    sound.click();
    const chosenWord = IMPOSTOR_WORDS[Math.floor(Math.random() * IMPOSTOR_WORDS.length)];
    const actualImpostors = playerCount <= 4 ? 1 : impostorCount;

    const indices = Array.from({ length: playerCount }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const impostorSet = new Set(indices.slice(0, actualImpostors));

    const generated: PlayerRole[] = Array.from({ length: playerCount }, (_, i) => ({
      playerNumber: i + 1,
      isImpostor: impostorSet.has(i),
    }));

    setSecret(chosenWord);
    setRoles(generated);
    setCurrentIdx(0);
    setHoldingReveal(false);
    setTimeLeft(180);
    setRunning(false);
    setPhase('reveal');
  };

  const handleNextPlayer = () => {
    sound.click();
    setHoldingReveal(false);
    if (currentIdx + 1 >= roles.length) {
      setPhase('discuss');
      setRunning(true);
    } else {
      setCurrentIdx((i) => i + 1);
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-5 pb-12">
      {phase === 'setup' && (
        <div className="rounded-3xl border border-red-400/30 bg-slate-900/85 p-6 sm:p-7 space-y-6">
          <div className="space-y-1">
            <h2 className="text-2xl font-black text-white">Jogo do Impostor (Espião)</h2>
            <p className="text-sm text-slate-300">
              Todos recebem a mesma palavra secreta, menos o Impostor! Façam perguntas sutis na roda para descobrir quem está blefando.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-200">
                <Users className="w-4 h-4 text-red-300" />
                Número de jogadores
              </span>
              <span className="text-3xl font-black text-amber-300 tabular-nums">{playerCount}</span>
            </div>
            <input
              type="range"
              min={3}
              max={15}
              value={playerCount}
              onChange={(e) => {
                const v = Number(e.target.value);
                setPlayerCount(v);
                if (v <= 4) setImpostorCount(1);
              }}
              className="w-full accent-red-400 h-2.5 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Quantidade de Impostores
            </p>
            <div className="grid grid-cols-2 gap-3">
              {([1, 2] as const).map((n) => (
                <button
                  key={n}
                  disabled={n === 2 && playerCount <= 4}
                  onClick={() => {
                    sound.click();
                    setImpostorCount(n);
                  }}
                  className={`rounded-2xl border py-3.5 text-sm font-extrabold transition disabled:opacity-35 ${
                    impostorCount === n
                      ? 'border-red-400 bg-red-500/20 text-red-200'
                      : 'border-white/10 bg-slate-950/60 text-slate-400'
                  }`}
                >
                  {n} Impostor{n > 1 ? 'es' : ''}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={startRound}
            className="w-full rounded-3xl bg-gradient-to-r from-red-500 via-orange-500 to-amber-400 py-5 text-xl font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 transition"
          >
            DISTRIBUIR FUNÇÕES
          </button>
        </div>
      )}

      {phase === 'reveal' && roles[currentIdx] && (
        <div className="rounded-3xl border border-amber-400/30 bg-slate-900/90 p-6 sm:p-8 text-center space-y-6">
          <span className="inline-block rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-200">
            Jogador {roles[currentIdx].playerNumber} de {roles.length}
          </span>

          <h2 className="text-2xl sm:text-3xl font-black text-white">
            Passe o celular para o Jogador {roles[currentIdx].playerNumber}
          </h2>

          <div className="min-h-[200px] flex flex-col items-center justify-center rounded-3xl border border-white/15 bg-slate-950/80 p-6">
            {!holdingReveal ? (
              <div className="space-y-3">
                <EyeOff className="w-12 h-12 text-slate-500 mx-auto" />
                <p className="text-sm text-slate-400">
                  Toque no botão abaixo para ver sua função secreta sem ninguém olhar!
                </p>
              </div>
            ) : roles[currentIdx].isImpostor ? (
              <div className="space-y-2 animate-pop-in">
                <ShieldAlert className="w-14 h-14 text-red-400 mx-auto" />
                <p className="text-3xl sm:text-4xl font-black text-red-400">
                  VOCÊ É O IMPOSTOR!
                </p>
                <p className="text-sm text-slate-300">
                  Finja que sabe a palavra secreta e tente descobrir qual é!
                </p>
              </div>
            ) : (
              <div className="space-y-2 animate-pop-in">
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">
                  A palavra secreta é:
                </p>
                <p className="text-4xl sm:text-5xl font-black text-white">
                  {secret.word}
                </p>
                <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-200">
                  Tema: {secret.hint}
                </span>
              </div>
            )}
          </div>

          {!holdingReveal ? (
            <button
              onClick={() => {
                sound.flip();
                setHoldingReveal(true);
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-3xl bg-amber-400 py-5 text-lg font-black text-slate-950 hover:bg-amber-300 active:scale-95 transition"
            >
              <Eye className="w-6 h-6" />
              VER MINHA FUNÇÃO
            </button>
          ) : (
            <button
              onClick={handleNextPlayer}
              className="w-full rounded-3xl bg-gradient-to-r from-emerald-400 to-teal-500 py-5 text-lg font-black text-slate-950 hover:brightness-105 active:scale-95 transition"
            >
              {currentIdx + 1 >= roles.length
                ? 'Esconder e Iniciar Debate →'
                : `Esconder e passar para Jogador ${currentIdx + 2} →`}
            </button>
          )}
        </div>
      )}

      {phase === 'discuss' && (
        <div className="rounded-3xl border border-amber-400/30 bg-slate-900/90 p-6 sm:p-8 text-center space-y-6">
          <h2 className="text-2xl sm:text-3xl font-black text-gold-gradient">
            Hora das Perguntas! 🕵️
          </h2>
          <p className="text-sm text-slate-300">
            Cada pessoa faz uma pergunta sobre o lugar/tema sem entregar a palavra. Quem será o Impostor?
          </p>

          <div
            className={`text-6xl sm:text-7xl font-black tabular-nums ${
              timeLeft <= 10 ? 'text-rose-400 animate-pulse' : 'text-amber-300'
            }`}
          >
            {formatTime(timeLeft)}
          </div>

          <div className="flex justify-center gap-3">
            <button
              onClick={() => {
                sound.click();
                setRunning((r) => !r);
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-bold text-white"
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {running ? 'Pausar' : 'Continuar'}
            </button>
            <button
              onClick={() => {
                sound.click();
                setTimeLeft((t) => t + 60);
              }}
              className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-bold text-slate-200"
            >
              +1 min
            </button>
          </div>

          <button
            onClick={() => {
              sound.fanfare();
              fireConfetti('medium');
              setRunning(false);
              setPhase('result');
            }}
            className="w-full rounded-3xl bg-gradient-to-r from-red-500 to-amber-400 py-5 text-lg font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 transition"
          >
            REVELAR IMPOSTOR E PALAVRA!
          </button>
        </div>
      )}

      {phase === 'result' && (
        <div className="rounded-3xl border border-red-400/40 bg-slate-900/90 p-6 sm:p-8 text-center space-y-5 animate-pop-in">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
            Revelação Final
          </p>
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/15 p-4">
            <p className="text-xs uppercase font-bold text-emerald-300">A palavra secreta era:</p>
            <p className="text-3xl font-black text-white mt-1">{secret.word}</p>
          </div>

          <div className="rounded-2xl border border-red-400/40 bg-red-500/15 p-4">
            <p className="text-xs uppercase font-bold text-red-300">
              {roles.filter((r) => r.isImpostor).length > 1 ? 'Os Impostores eram:' : 'O Impostor era:'}
            </p>
            <p className="text-3xl font-black text-red-200 mt-1">
              {roles
                .filter((r) => r.isImpostor)
                .map((r) => `Jogador ${r.playerNumber}`)
                .join(' e ')}
            </p>
          </div>

          <button
            onClick={() => setPhase('setup')}
            className="w-full inline-flex items-center justify-center gap-2 rounded-3xl bg-amber-400 py-4.5 text-lg font-black text-slate-950 hover:bg-amber-300 active:scale-95 transition"
          >
            <RotateCcw className="w-5 h-5" />
            Nova Rodada
          </button>
        </div>
      )}
    </div>
  );
};
