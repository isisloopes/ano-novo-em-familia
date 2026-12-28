import React, { useState, useEffect } from 'react';
import {
  Plus,
  Minus,
  Play,
  Trophy,
  RotateCcw,
  ArrowRight,
  Users,
  Trash2,
  Flame,
  Disc3,
  CheckCircle2,
  XCircle,
  Shuffle,
} from 'lucide-react';
import { DUVIDO_CHALLENGES, DuvidoChallenge } from '../data/duvidoChallenges';
import { loadFamilyPlayers } from '../types/player';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { sound } from '../utils/sound';
import { fireConfetti } from '../utils/confetti';

interface DuvidoPlayer {
  id: string;
  name: string;
  score: number;
}

interface DuvidoGameProps {
  onOpenRoleta?: () => void;
}

type Phase = 'bidding' | 'challenge' | 'result';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const DuvidoGame: React.FC<DuvidoGameProps> = ({ onOpenRoleta }) => {
  const [players, setPlayers] = useLocalStorage<DuvidoPlayer[]>('anf_duvido_players', []);
  const [newPlayerText, setNewPlayerText] = useState('');
  const [showPlayers, setShowPlayers] = useState(false);

  const [deck, setDeck] = useState<DuvidoChallenge[]>(() => shuffle(DUVIDO_CHALLENGES));
  const [deckIdx, setDeckIdx] = useState(0);

  const currentChallenge = deck[deckIdx] ?? DUVIDO_CHALLENGES[0];

  const [phase, setPhase] = useState<Phase>('bidding');
  const [bid, setBid] = useState<number>(currentChallenge.minBid);
  const [duration, setDuration] = useState<number>(currentChallenge.seconds);
  const [bidderId, setBidderId] = useState<string | null>(null);
  const [doubterId, setDoubterId] = useState<string | null>(null);

  // Active challenge state
  const [timeLeft, setTimeLeft] = useState<number>(currentChallenge.seconds);
  const [count, setCount] = useState<number>(0);
  const [wonChallenge, setWonChallenge] = useState<boolean>(false);

  // Timer countdown during challenge
  useEffect(() => {
    if (phase !== 'challenge') return;
    if (timeLeft <= 0) {
      // Time ran out before reaching bid -> failed!
      sound.buzzer();
      setWonChallenge(false);
      setPhase('result');
      if (doubterId) {
        setPlayers((prev) =>
          prev.map((p) => (p.id === doubterId ? { ...p, score: p.score + 1 } : p))
        );
      }
      return;
    }
    const id = window.setTimeout(() => {
      const next = timeLeft - 1;
      setTimeLeft(next);
      if (next > 0 && next <= 3) {
        sound.tick(true);
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [phase, timeLeft, doubterId, setPlayers]);

  const loadChallenge = (nextIdx: number, nextDeck?: DuvidoChallenge[]) => {
    const activeDeck = nextDeck ?? deck;
    const ch = activeDeck[nextIdx] ?? DUVIDO_CHALLENGES[0];
    setDeckIdx(nextIdx);
    setBid(ch.minBid);
    setDuration(ch.seconds);
    setTimeLeft(ch.seconds);
    setCount(0);
    setPhase('bidding');
  };

  const nextChallenge = () => {
    sound.click();
    if (deckIdx + 1 >= deck.length) {
      const fresh = shuffle(DUVIDO_CHALLENGES);
      setDeck(fresh);
      loadChallenge(0, fresh);
    } else {
      loadChallenge(deckIdx + 1);
    }
  };

  const startChallenge = () => {
    sound.flip();
    setCount(0);
    setTimeLeft(duration);
    setPhase('challenge');
  };

  const incrementCount = () => {
    const next = count + 1;
    setCount(next);
    if (next >= bid) {
      // Reached the promised bid in time!
      sound.fanfare();
      fireConfetti('big');
      setWonChallenge(true);
      setPhase('result');
      if (bidderId) {
        setPlayers((prev) =>
          prev.map((p) => (p.id === bidderId ? { ...p, score: p.score + 1 } : p))
        );
      }
    } else {
      sound.success();
    }
  };

  const giveUpEarly = () => {
    sound.buzzer();
    setWonChallenge(false);
    setPhase('result');
    if (doubterId) {
      setPlayers((prev) =>
        prev.map((p) => (p.id === doubterId ? { ...p, score: p.score + 1 } : p))
      );
    }
  };

  const addPlayers = () => {
    const raw = newPlayerText.trim();
    if (!raw) return;
    const names = raw
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length === 0) return;
    sound.success();
    setPlayers((prev) => {
      const existing = new Set(prev.map((p) => p.name.toLowerCase()));
      const next = [...prev];
      for (const n of names) {
        if (!existing.has(n.toLowerCase())) {
          next.push({ id: `dp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: n, score: 0 });
          existing.add(n.toLowerCase());
        }
      }
      return next;
    });
    setNewPlayerText('');
  };

  const removePlayer = (id: string) => {
    sound.click();
    setPlayers((prev) => prev.filter((p) => p.id !== id));
    if (bidderId === id) setBidderId(null);
    if (doubterId === id) setDoubterId(null);
  };

  const resetScores = () => {
    sound.click();
    setPlayers((prev) => prev.map((p) => ({ ...p, score: 0 })));
  };

  const bidder = players.find((p) => p.id === bidderId) ?? null;
  const doubter = players.find((p) => p.id === doubterId) ?? null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 pb-12 space-y-4">
      {/* Top Scoreboard / Players Bar */}
      <div className="rounded-3xl border border-white/10 bg-slate-900/85 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => {
              sound.click();
              setShowPlayers((s) => !s);
            }}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-amber-200 hover:text-amber-100"
          >
            <Users className="w-4 h-4" />
            <span>
              Jogadores & Placar {players.length > 0 ? `(${players.length})` : '(Opcional)'}
            </span>
          </button>

          <div className="flex items-center gap-2">
            {players.length > 0 && (
              <button
                onClick={resetScores}
                className="inline-flex items-center gap-1 rounded-xl bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-slate-300 hover:bg-white/10"
              >
                <RotateCcw className="w-3 h-3" />
                Zerar
              </button>
            )}
            <button
              onClick={() => {
                sound.click();
                setShowPlayers((s) => !s);
              }}
              className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs font-extrabold text-amber-200"
            >
              {showPlayers ? 'Fechar' : '+ Jogadores'}
            </button>
          </div>
        </div>

        {/* Compact Score Chips */}
        {players.length > 0 && !showPlayers && (
          <div className="flex flex-wrap gap-1.5">
            {[...players]
              .sort((a, b) => b.score - a.score)
              .map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-950/75 px-3 py-1 text-xs font-bold text-slate-200"
                >
                  <span>{p.name}</span>
                  <strong className="text-amber-300 tabular-nums">{p.score}</strong>
                </span>
              ))}
          </div>
        )}

        {/* Expanded Players Editor */}
        {showPlayers && (
          <div className="space-y-3 pt-2 border-t border-white/10 animate-pop-in">
            {loadFamilyPlayers().length > 0 && (
              <button
                onClick={() => {
                  sound.success();
                  const fam = loadFamilyPlayers();
                  setPlayers((prev) => {
                    const existing = new Set(prev.map((p) => p.name.toLowerCase()));
                    const next = [...prev];
                    for (const fp of fam) {
                      if (!existing.has(fp.name.toLowerCase())) {
                        next.push({ id: fp.id, name: fp.name, score: 0 });
                        existing.add(fp.name.toLowerCase());
                      }
                    }
                    return next;
                  });
                }}
                className="w-full rounded-2xl border border-emerald-400/35 bg-emerald-500/15 py-2 text-xs font-black text-emerald-200 hover:bg-emerald-500/25 transition"
              >
                👥 Importar Jogadores da Família ({loadFamilyPlayers().length})
              </button>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                value={newPlayerText}
                onChange={(e) => setNewPlayerText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addPlayers()}
                placeholder="Ex: Isis, Tia Maria, Primo Lucas..."
                className="flex-1 rounded-2xl border border-amber-400/30 bg-slate-950/85 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <button
                onClick={addPlayers}
                disabled={!newPlayerText.trim()}
                className="rounded-2xl bg-amber-400 px-4 py-2.5 text-xs font-black text-slate-950 disabled:opacity-40"
              >
                + Add
              </button>
            </div>
            {players.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {players.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/60 px-3.5 py-2 text-sm"
                  >
                    <span className="font-bold text-white truncate">
                      {p.name} — <strong className="text-amber-300">{p.score} pts</strong>
                    </span>
                    <button
                      onClick={() => removePlayer(p.id)}
                      aria-label={`Remover ${p.name}`}
                      className="p-1.5 text-slate-500 hover:text-rose-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================================================================ */}
      {/* PHASE 1: BIDDING / AUCTION                                       */}
      {/* ================================================================ */}
      {phase === 'bidding' && (
        <div className="rounded-3xl border border-fuchsia-400/35 bg-gradient-to-b from-slate-900 to-[#1D1029] p-5 sm:p-7 text-center space-y-5 shadow-xl">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400">
            <span className="rounded-full border border-fuchsia-400/35 bg-fuchsia-500/15 px-3 py-1 text-fuchsia-200">
              {currentChallenge.category}
            </span>
            <span>
              Desafio {deckIdx + 1} / {deck.length}
            </span>
          </div>

          {/* Challenge Prompt */}
          <div className="min-h-[115px] flex flex-col items-center justify-center rounded-3xl border border-amber-400/25 bg-slate-950/75 px-5 py-5">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-amber-300/80 mb-1.5">
              Leilão de Apostas
            </p>
            <h2
              key={currentChallenge.id}
              className="text-2xl sm:text-3xl font-black text-white leading-snug animate-pop-in"
            >
              {currentChallenge.prompt}
            </h2>
          </div>

          {/* Bid Counter */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Lance Atual (vai aumentando até alguém duvidar!)
            </p>
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => {
                  sound.click();
                  setBid((b) => Math.max(1, b - 1));
                }}
                aria-label="Diminuir lance"
                className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-white hover:bg-white/10 active:scale-95 transition"
              >
                <Minus className="w-6 h-6" />
              </button>

              <div className="min-w-[120px] rounded-3xl border border-amber-400/40 bg-amber-400/15 px-5 py-3">
                <div className="text-5xl font-black tabular-nums text-amber-300 leading-none">
                  {bid}
                </div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-200/80 mt-1">
                  {currentChallenge.unit}
                </div>
              </div>

              <button
                onClick={() => {
                  sound.click();
                  setBid((b) => b + 1);
                }}
                aria-label="Aumentar lance"
                className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 hover:bg-amber-300 active:scale-95 transition"
              >
                <Plus className="w-6 h-6 stroke-[3]" />
              </button>
            </div>
          </div>

          {/* Time Selector */}
          <div className="flex items-center justify-center gap-1.5">
            <span className="text-xs font-bold text-slate-400 mr-1">Tempo:</span>
            {[10, 15, 20, 30].map((sec) => (
              <button
                key={sec}
                onClick={() => {
                  sound.click();
                  setDuration(sec);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                  duration === sec
                    ? 'bg-fuchsia-400 text-slate-950'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>

          {/* Optional Bidder & Doubter Selector (when players are registered) */}
          {players.length >= 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left rounded-2xl border border-white/10 bg-slate-950/60 p-3.5">
              <div className="space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase text-emerald-300">
                  Quem deu o lance?
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {players.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        sound.click();
                        setBidderId(bidderId === p.id ? null : p.id);
                        if (doubterId === p.id) setDoubterId(null);
                      }}
                      className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                        bidderId === p.id
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase text-rose-300">
                  Quem gritou DUVIDO?
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {players.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        sound.click();
                        setDoubterId(doubterId === p.id ? null : p.id);
                        if (bidderId === p.id) setBidderId(null);
                      }}
                      className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                        doubterId === p.id
                          ? 'bg-rose-400 text-slate-950'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Main CTA */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              onClick={startChallenge}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-amber-300 via-yellow-400 to-fuchsia-400 py-5 px-6 text-lg sm:text-xl font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 transition"
            >
              <Play className="w-6 h-6 fill-current" />
              DUVIDO! VALENDO {bid} EM {duration}s
            </button>
            <button
              onClick={nextChallenge}
              className="inline-flex items-center justify-center gap-1.5 rounded-3xl border border-white/15 bg-white/5 px-5 py-4 text-sm font-bold text-slate-300 hover:bg-white/10"
            >
              <Shuffle className="w-4 h-4" />
              Trocar
            </button>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* PHASE 2: ACTIVE CHALLENGE (TIMER + LIVE TAP COUNTER)             */}
      {/* ================================================================ */}
      {phase === 'challenge' && (
        <div className="rounded-3xl border-2 border-amber-400/50 bg-gradient-to-b from-slate-900 to-[#24130B] p-6 sm:p-8 text-center space-y-6 shadow-2xl animate-pop-in">
          <div className="space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
              {bidder ? `${bidder.name} precisa fazer:` : 'Hora da Verdade!'}
            </p>
            <h2 className="text-xl sm:text-2xl font-black text-white leading-snug">
              {currentChallenge.prompt}
            </h2>
          </div>

          {/* Big Timer */}
          <div
            className={`text-7xl sm:text-8xl font-black tabular-nums leading-none ${
              timeLeft <= 3 ? 'text-rose-400 animate-pulse' : 'text-amber-300'
            }`}
          >
            {timeLeft}s
          </div>

          {/* Progress toward Bid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm font-black">
              <span className="text-emerald-300">
                Feitos: {count} / {bid} {currentChallenge.unit}
              </span>
              <span className="text-slate-400">
                Faltam {Math.max(0, bid - count)}
              </span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all duration-150"
                style={{ width: `${Math.min(100, (count / Math.max(bid, 1)) * 100)}%` }}
              />
            </div>
          </div>

          {/* Giant +1 Tap Button */}
          <button
            onClick={incrementCount}
            className="w-full rounded-3xl bg-gradient-to-r from-emerald-400 to-teal-400 py-7 text-2xl sm:text-3xl font-black text-slate-950 shadow-xl shadow-emerald-500/25 hover:brightness-105 active:scale-95 transition"
          >
            +1 CONTOU! ({count}/{bid})
          </button>

          <button
            onClick={giveUpEarly}
            className="rounded-2xl border border-rose-400/35 bg-rose-500/15 px-5 py-2.5 text-xs font-extrabold text-rose-200 hover:bg-rose-500/25"
          >
            Travou / Desistiu
          </button>
        </div>
      )}

      {/* ================================================================ */}
      {/* PHASE 3: RESULT                                                  */}
      {/* ================================================================ */}
      {phase === 'result' && (
        <div
          className={`rounded-3xl border-2 p-6 sm:p-8 text-center space-y-5 shadow-2xl animate-pop-in ${
            wonChallenge
              ? 'border-emerald-400/60 bg-gradient-to-b from-emerald-950/60 to-slate-900'
              : 'border-rose-500/60 bg-gradient-to-b from-rose-950/60 to-slate-900'
          }`}
        >
          {wonChallenge ? (
            <>
              <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto" />
              <div className="space-y-1">
                <h2 className="text-3xl sm:text-4xl font-black text-emerald-300">
                  CUMPRIU O LANCE! 🎉
                </h2>
                <p className="text-base text-slate-200">
                  {bidder ? (
                    <>
                      <strong>{bidder.name}</strong> bateu a meta de{' '}
                      <strong>
                        {bid} {currentChallenge.unit}
                      </strong>{' '}
                      e ganhou +1 ponto!
                    </>
                  ) : (
                    <>
                      Bateu a meta de{' '}
                      <strong>
                        {bid} {currentChallenge.unit}
                      </strong>{' '}
                      com {timeLeft}s sobrando!
                    </>
                  )}
                </p>
                {doubter && (
                  <p className="text-sm font-bold text-amber-200 pt-1">
                    😂 {doubter.name} duvidou e se deu mal!
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <XCircle className="w-16 h-16 text-rose-400 mx-auto" />
              <div className="space-y-1">
                <h2 className="text-3xl sm:text-4xl font-black text-rose-300">
                  NÃO CUMPRIU! 💥
                </h2>
                <p className="text-base text-slate-200">
                  Chegou em{' '}
                  <strong>
                    {count} de {bid} {currentChallenge.unit}
                  </strong>
                  !
                  {doubter ? (
                    <>
                      {' '}
                      Ponto para <strong>{doubter.name}</strong> que duvidou! 🏆
                    </>
                  ) : (
                    ' Quem duvidou venceu a rodada!'
                  )}
                </p>
                <p className="text-sm font-bold text-rose-200/90 pt-1 flex items-center justify-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-400" />
                  {bidder
                    ? `${bidder.name} blefou demais — merece uma prenda na Roleta! 🎡`
                    : 'Blefou demais — merece uma prenda na Roleta! 🎡'}
                </p>
              </div>
            </>
          )}

          <div className="flex flex-col gap-2.5 pt-2">
            <button
              onClick={nextChallenge}
              className="w-full inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-amber-400 to-yellow-500 py-4.5 text-lg font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 transition"
            >
              <Trophy className="w-5 h-5" />
              PRÓXIMO DESAFIO
              <ArrowRight className="w-5 h-5" />
            </button>

            {!wonChallenge && onOpenRoleta && (
              <button
                onClick={() => {
                  sound.click();
                  onOpenRoleta();
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-pink-400/50 bg-pink-500/20 py-3.5 text-sm font-black text-pink-200 hover:bg-pink-500/30 active:scale-95 transition"
              >
                <Disc3 className="w-4 h-4" />
                Ir para a Roleta de Prendas! 🎡
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
