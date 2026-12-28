import React, { useState } from 'react';
import {
  Gift,
  Lock,
  Unlock,
  Eye,
  Printer,
  Copy,
  Check,
  Plus,
  Trash2,
  Users,
  Sparkles,
  RotateCcw,
  Edit3,
  Star,
} from 'lucide-react';
import {
  AmigoSecretoPair,
  DEFAULT_AMIGO_SECRETO_PAIRS,
} from '../data/amigoSecretoPairs';
import { loadFamilyPlayers } from '../types/player';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { sound } from '../utils/sound';
import { fireConfetti } from '../utils/confetti';

interface DrawAssignment {
  id: string;
  participantName: string;
  ownIdentity: string;      // "Sua identidade secreta (o que você É)"
  targetMatch: string;      // "Quem você tirou (frase complementar)"
  targetName: string;       // Nome real do sorteado (visível apenas no modo organizador)
  viewed: boolean;
}

type ViewTab = 'setup' | 'pass' | 'organizer' | 'pairs';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const AmigoSecretoGame: React.FC = () => {
  const [pairs, setPairs] = useLocalStorage<AmigoSecretoPair[]>(
    'anf_amigo_pairs_v2',
    DEFAULT_AMIGO_SECRETO_PAIRS
  );
  const [count, setCount] = useLocalStorage<number>('anf_amigo_count', 8);
  const [useCustomNames, setUseCustomNames] = useLocalStorage<boolean>(
    'anf_amigo_use_names',
    false
  );
  const [customNamesText, setCustomNamesText] = useLocalStorage<string>(
    'anf_amigo_names_text',
    ''
  );
  const [assignments, setAssignments] = useLocalStorage<DrawAssignment[]>(
    'anf_amigo_assignments',
    []
  );

  const [tab, setTab] = useState<ViewTab>(() => (assignments.length > 0 ? 'pass' : 'setup'));
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showOrganizerNames, setShowOrganizerNames] = useState(false);

  // Pair editor state
  const [newIdentity, setNewIdentity] = useState('');
  const [newMatch, setNewMatch] = useState('');
  const [newIsPriority, setNewIsPriority] = useState(true);
  const [showOnlyPriority, setShowOnlyPriority] = useState(false);

  const priorityCount = pairs.filter((p) => p.priority).length;

  const generateDraw = () => {
    let names: string[] = [];
    if (useCustomNames && customNamesText.trim()) {
      names = customNamesText
        .split(/[\n,;]+/)
        .map((n) => n.trim())
        .filter(Boolean)
        .slice(0, 40);
    }
    if (names.length < 3) {
      const clamped = Math.max(3, Math.min(40, count));
      names = Array.from({ length: clamped }, (_, i) => `Participante ${i + 1}`);
    }

    const total = names.length;
    // Closed Hamiltonian cycle: shuffled[i] gives to shuffled[(i + 1) % total]
    // Guarantees: zero self-draws, single closed cycle so everyone participates!
    const cyclePeople = shuffle(names);

    // Prioritize starred pairs first (shuffled within priority group), then fill with remaining pairs (shuffled)
    const priorityPool = shuffle(pairs.filter((p) => p.priority));
    const regularPool = shuffle(pairs.filter((p) => !p.priority));
    const orderedPool = [...priorityPool, ...regularPool];

    // Pick `total` pairs prioritizing starred ones, then shuffle their assignment across the cycle
    const selectedPairs: AmigoSecretoPair[] = Array.from({ length: total }, (_, idx) => {
      return orderedPool[idx % orderedPool.length];
    });
    const assignedPairs = shuffle(selectedPairs);

    const cycleAssignments: DrawAssignment[] = cyclePeople.map((person, idx) => {
      const nextIdx = (idx + 1) % total;
      return {
        id: `card-${idx}-${Date.now()}`,
        participantName: person,
        ownIdentity: assignedPairs[idx].identity,
        targetMatch: assignedPairs[nextIdx].match,
        targetName: cyclePeople[nextIdx],
        viewed: false,
      };
    });

    // Present deck ordered nicely by original participant list (or numeric order)
    const ordered = names
      .map((name) => cycleAssignments.find((a) => a.participantName === name)!)
      .filter(Boolean);

    setAssignments(ordered);
    setActiveCardId(null);
    setIsFlipped(false);
    setTab('pass');
    sound.fanfare();
    fireConfetti('medium');
  };

  const openEnvelope = (card: DrawAssignment) => {
    if (card.viewed) return;
    sound.click();
    setActiveCardId(card.id);
    setIsFlipped(false);
  };

  const flipActiveCard = () => {
    if (isFlipped) return;
    setIsFlipped(true);
    sound.flip();
    fireConfetti('medium');
  };

  const lockAndHideActiveCard = () => {
    if (!activeCardId) return;
    sound.click();
    setAssignments((prev) =>
      prev.map((a) => (a.id === activeCardId ? { ...a, viewed: true } : a))
    );
    setIsFlipped(false);
    setActiveCardId(null);
  };

  const unlockCard = (id: string) => {
    sound.click();
    setAssignments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, viewed: false } : a))
    );
  };

  const copyWhatsAppText = async (card: DrawAssignment) => {
    const text = `🎁 *Amigo Secreto de Ano Novo!* ✨\n\nOlá, *${card.participantName}*!\n\n🎭 *Sua identidade secreta (o que você É):*\n"${card.ownIdentity}"\n\n🎯 *Quem você tirou (frase do seu Amigo Secreto):*\n"${card.targetMatch}"\n\n🤫 Guarde em segredo até a hora da revelação!`;
    try {
      await navigator.clipboard.writeText(text);
      sound.success();
      setCopiedId(card.id);
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      sound.success();
      setCopiedId(card.id);
      window.setTimeout(() => setCopiedId(null), 2200);
    }
  };

  const addCustomPair = () => {
    const idTrim = newIdentity.trim();
    const matchTrim = newMatch.trim();
    if (!idTrim || !matchTrim) return;
    sound.success();
    setPairs((prev) => [
      { id: `custom-${Date.now()}`, identity: idTrim, match: matchTrim, priority: newIsPriority },
      ...prev,
    ]);
    setNewIdentity('');
    setNewMatch('');
  };

  const togglePairPriority = (id: string) => {
    sound.click();
    setPairs((prev) =>
      prev.map((p) => (p.id === id ? { ...p, priority: !p.priority } : p))
    );
  };

  const clearAllPriorities = () => {
    sound.click();
    setPairs((prev) => prev.map((p) => ({ ...p, priority: false })));
  };

  const removePair = (id: string) => {
    if (pairs.length <= 3) return;
    sound.click();
    setPairs((prev) => prev.filter((p) => p.id !== id));
  };

  const activeCard = assignments.find((a) => a.id === activeCardId) ?? null;
  const viewedCount = assignments.filter((a) => a.viewed).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-5 pb-12 space-y-5">
      {/* Sub-navigation Tabs */}
      <div className="no-print flex flex-wrap gap-2 rounded-3xl border border-white/10 bg-slate-900/90 p-1.5">
        {[
          { id: 'setup', label: 'Configurar', icon: Users },
          { id: 'pass', label: `Passa o Celular (${viewedCount}/${assignments.length})`, icon: Gift },
          { id: 'organizer', label: 'Organizador / PDF', icon: Eye },
          { id: 'pairs', label: `Pares (${pairs.length})`, icon: Edit3 },
        ].map((item) => {
          const Icon = item.icon;
          const disabled = (item.id === 'pass' || item.id === 'organizer') && assignments.length === 0;
          return (
            <button
              key={item.id}
              disabled={disabled}
              onClick={() => {
                sound.click();
                setTab(item.id as ViewTab);
              }}
              className={`flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs sm:text-sm font-bold transition disabled:opacity-35 ${
                tab === item.id
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SETUP */}
      {tab === 'setup' && (
        <div className="no-print rounded-3xl border border-amber-400/25 bg-slate-900/85 p-5 sm:p-7 space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-black text-gold-gradient">
              Amigo Secreto "Eu sou... / Eu sou o... disso"
            </h2>
            <p className="text-sm text-slate-300">
              Gera um ciclo fechado sem ninguém tirar a si mesmo! Cada pessoa recebe sua identidade secreta engraçada e a frase complementar de quem ela tirou.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  sound.click();
                  setUseCustomNames(false);
                }}
                className={`rounded-2xl border px-4 py-2.5 text-sm font-bold transition ${
                  !useCustomNames
                    ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                    : 'border-white/10 bg-slate-950/60 text-slate-400'
                }`}
              >
                Usar Participante 1, 2, 3...
              </button>
              <button
                onClick={() => {
                  sound.click();
                  setUseCustomNames(true);
                }}
                className={`rounded-2xl border px-4 py-2.5 text-sm font-bold transition ${
                  useCustomNames
                    ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                    : 'border-white/10 bg-slate-950/60 text-slate-400'
                }`}
              >
                Digitar nomes da família
              </button>
              {loadFamilyPlayers().length >= 3 && (
                <button
                  onClick={() => {
                    sound.success();
                    const fam = loadFamilyPlayers().map((p) => p.name);
                    setUseCustomNames(true);
                    setCustomNamesText(fam.join('\n'));
                  }}
                  className="rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-bold text-emerald-200 hover:bg-emerald-500/25 transition"
                >
                  👥 Importar Família ({loadFamilyPlayers().length})
                </button>
              )}
            </div>

            {!useCustomNames ? (
              <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-200">
                    Número de participantes (3 a 40)
                  </span>
                  <span className="text-3xl font-black text-amber-300 tabular-nums">{count}</span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={40}
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="w-full accent-amber-400 h-2.5 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-xs text-slate-500 font-semibold">
                  <span>3 pessoas</span>
                  <span>20 pessoas</span>
                  <span>40 pessoas</span>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="block text-sm font-bold text-slate-200">
                  Digite um nome por linha (ou separados por vírgula):
                </label>
                <textarea
                  rows={5}
                  value={customNamesText}
                  onChange={(e) => setCustomNamesText(e.target.value)}
                  placeholder={'Ex:\nTia Maria\nVovô João\nIsis\nPrimo Lucas\nTio Carlos'}
                  className="w-full rounded-2xl border border-amber-400/30 bg-slate-950/80 p-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <p className="text-xs text-slate-400">
                  Nomes detectados:{' '}
                  <strong className="text-amber-300">
                    {
                      customNamesText
                        .split(/[\n,;]+/)
                        .map((s) => s.trim())
                        .filter(Boolean).length
                    }
                  </strong>{' '}
                  (mínimo 3, máximo 40)
                </p>
              </div>
            )}
          </div>

          {priorityCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/35 bg-amber-400/10 px-4 py-3 text-xs sm:text-sm">
              <span className="inline-flex items-center gap-2 font-bold text-amber-200">
                <Star className="w-4 h-4 fill-amber-300 text-amber-300 shrink-0" />
                <span>
                  <strong>{priorityCount}</strong> par{priorityCount > 1 ? 'es' : ''} marcado
                  {priorityCount > 1 ? 's' : ''} como prioridade para entrar primeiro no sorteio!
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  setTab('pairs');
                }}
                className="font-extrabold text-amber-300 underline hover:text-amber-100"
              >
                Ajustar ⭐
              </button>
            </div>
          )}

          <button
            onClick={generateDraw}
            className="w-full inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-amber-400 via-yellow-400 to-rose-400 py-5 px-6 text-lg sm:text-xl font-black text-slate-950 shadow-xl shadow-amber-500/20 hover:brightness-105 active:scale-[0.98] transition"
          >
            <Sparkles className="w-6 h-6" />
            {assignments.length > 0 ? 'GERAR NOVO SORTEIO' : 'GERAR CARTÕES DO AMIGO SECRETO'}
          </button>
        </div>
      )}

      {/* TAB 2: PASS THE PHONE (SECRET ENVELOPES) */}
      {tab === 'pass' && (
        <div className="no-print space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/20 bg-amber-400/5 px-4 py-3">
            <p className="text-xs sm:text-sm text-amber-100">
              Passe o celular! Cada pessoa toca no <strong>seu envelope dourado</strong>, vê o segredo e tranca com o cadeado.
            </p>
            <span className="rounded-full bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-200">
              {viewedCount} de {assignments.length} vistos
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
            {assignments.map((card, idx) => (
              <button
                key={card.id}
                onClick={() => openEnvelope(card)}
                disabled={card.viewed}
                className={`group relative overflow-hidden rounded-3xl border p-5 text-center transition-all ${
                  card.viewed
                    ? 'border-slate-700/80 bg-slate-900/60 opacity-65 cursor-not-allowed'
                    : 'shimmer-overlay border-amber-300/60 bg-gradient-to-br from-amber-500/30 via-yellow-600/20 to-amber-900/40 hover:-translate-y-1 hover:shadow-xl hover:shadow-amber-500/20 active:scale-95'
                }`}
              >
                <div
                  className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border ${
                    card.viewed
                      ? 'border-slate-700 bg-slate-800 text-slate-400'
                      : 'border-amber-300/50 bg-amber-400/20 text-amber-200'
                  }`}
                >
                  {card.viewed ? <Lock className="w-7 h-7" /> : <Gift className="w-7 h-7" />}
                </div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-200/70">
                  Envelope #{idx + 1}
                </p>
                <p className="mt-0.5 text-base sm:text-lg font-black text-white truncate">
                  {card.participantName}
                </p>
                <p className="mt-2 text-xs font-semibold text-slate-300">
                  {card.viewed ? '🔒 Já visto' : '✨ Toque para abrir'}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 3D FLIP MODAL FOR ACTIVE ENVELOPE */}
      {activeCard && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-md space-y-4">
            <div className="perspective-1000 w-full h-[430px] sm:h-[460px]">
              <div
                onClick={flipActiveCard}
                className={`relative w-full h-full transition-transform duration-700 transform-style-3d cursor-pointer ${
                  isFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* FRONT: SEALED GOLDEN ENVELOPE */}
                <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-[2rem] border-2 border-amber-300/70 bg-gradient-to-br from-amber-500 via-yellow-600 to-amber-800 p-7 text-center shadow-2xl shadow-amber-500/30 overflow-hidden shimmer-overlay">
                  <div className="absolute inset-3 rounded-[1.5rem] border border-amber-100/40 pointer-events-none" />
                  <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-slate-950/30 border-2 border-amber-100/60 shadow-inner">
                    <Gift className="w-10 h-10 text-amber-100" />
                  </div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-100/90">
                    Envelope Secreto de
                  </p>
                  <h3 className="mt-1 text-3xl sm:text-4xl font-black text-white drop-shadow">
                    {activeCard.participantName}
                  </h3>
                  <div className="mt-8 rounded-2xl bg-slate-950/45 px-5 py-3 text-sm font-bold text-amber-100 border border-amber-200/40 animate-pulse">
                    👆 Toque no cartão para virar e revelar!
                  </div>
                  <p className="mt-3 text-xs text-amber-100/80">
                    Confira se ninguém está espiando a tela 👀
                  </p>
                </div>

                {/* BACK: REVEALED SECRET */}
                <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-[2rem] border-2 border-amber-400/80 bg-gradient-to-b from-[#131C31] via-[#0F172A] to-[#1E1B4B] p-6 sm:p-7 shadow-2xl">
                  <div className="text-center border-b border-white/10 pb-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-300">
                      <Sparkles className="w-3.5 h-3.5" />
                      {activeCard.participantName}
                    </span>
                  </div>

                  <div className="space-y-4 my-auto py-2">
                    <div className="rounded-2xl border border-sky-400/30 bg-sky-500/10 p-4 text-center">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-300 mb-1">
                        🎭 Sua identidade secreta (o que você É)
                      </p>
                      <p className="text-lg sm:text-xl font-black text-white leading-snug">
                        “{activeCard.ownIdentity}”
                      </p>
                    </div>

                    <div className="rounded-2xl border border-amber-400/40 bg-amber-500/15 p-4 text-center">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300 mb-1">
                        🎯 Quem você tirou (sua frase na revelação)
                      </p>
                      <p className="text-lg sm:text-xl font-black text-amber-100 leading-snug">
                        “{activeCard.targetMatch}”
                      </p>
                    </div>
                  </div>

                  <p className="text-[11px] text-center text-slate-400">
                    Memorize as duas frases antes de esconder!
                  </p>
                </div>
              </div>
            </div>

            {isFlipped ? (
              <button
                onClick={lockAndHideActiveCard}
                className="w-full inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-amber-400 to-yellow-500 py-4 px-6 text-lg font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 transition"
              >
                <Lock className="w-5 h-5" />
                Esconder e marcar como visto
              </button>
            ) : (
              <button
                onClick={() => setActiveCardId(null)}
                className="w-full rounded-2xl border border-white/15 bg-white/5 py-3 text-sm font-bold text-slate-300 hover:bg-white/10"
              >
                Voltar para o baralho
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ORGANIZER / PRINT PDF / WHATSAPP */}
      {tab === 'organizer' && (
        <div className="space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-2.5 rounded-3xl border border-white/10 bg-slate-900/85 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  sound.click();
                  window.print();
                }}
                className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-4 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-300 transition"
              >
                <Printer className="w-4 h-4" />
                Imprimir / Salvar PDF
              </button>
              <button
                onClick={() => {
                  sound.click();
                  setShowOrganizerNames((s) => !s);
                }}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-bold text-slate-200 hover:bg-white/10"
              >
                <Eye className="w-4 h-4" />
                {showOrganizerNames ? 'Ocultar quem tirou quem' : 'Revelar quem tirou quem'}
              </button>
            </div>
            <button
              onClick={() => {
                sound.click();
                setAssignments((prev) => prev.map((a) => ({ ...a, viewed: false })));
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-bold text-slate-300 hover:bg-white/10"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Destravar todos os envelopes
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {assignments.map((card, idx) => (
              <div
                key={card.id}
                className="print-card rounded-3xl border border-amber-400/30 bg-slate-900/90 p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-amber-300">
                      Cartão #{idx + 1}
                    </span>
                    <h3 className="text-lg font-black text-white">{card.participantName}</h3>
                  </div>
                  <div className="no-print flex items-center gap-1.5">
                    {card.viewed && (
                      <button
                        onClick={() => unlockCard(card.id)}
                        title="Destravar envelope"
                        className="p-2 rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:text-amber-300"
                      >
                        <Unlock className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => copyWhatsAppText(card)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      {copiedId === card.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copiado!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copiar Zap
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <p>
                    <span className="font-bold text-sky-300">🎭 Você É: </span>
                    <span className="font-semibold">“{card.ownIdentity}”</span>
                  </p>
                  <p>
                    <span className="font-bold text-amber-300">🎯 Você tirou: </span>
                    <span className="font-semibold">“{card.targetMatch}”</span>
                  </p>
                  {showOrganizerNames && (
                    <p className="no-print pt-1 text-xs font-bold text-rose-300">
                      🤫 Gabarito: tirou <u>{card.targetName}</u>
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: MANAGE PAIRS */}
      {tab === 'pairs' && (
        <div className="no-print space-y-4">
          <div className="rounded-3xl border border-amber-400/25 bg-slate-900/85 p-5 space-y-3">
            <h3 className="text-base font-extrabold text-amber-200">
              Adicionar par personalizado
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={newIdentity}
                onChange={(e) => setNewIdentity(e.target.value)}
                placeholder='Ex: Eu sou o pão de queijo'
                className="rounded-2xl border border-white/15 bg-slate-950/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <input
                type="text"
                value={newMatch}
                onChange={(e) => setNewMatch(e.target.value)}
                placeholder='Ex: Eu sou o cafezinho passado na hora'
                className="rounded-2xl border border-white/15 bg-slate-950/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={addCustomPair}
                  disabled={!newIdentity.trim() || !newMatch.trim()}
                  className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-5 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-300 disabled:opacity-40"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar par
                </button>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newIsPriority}
                    onChange={(e) => setNewIsPriority(e.target.checked)}
                    className="accent-amber-400 w-4 h-4 rounded"
                  />
                  <span>Já marcar como prioridade ⭐</span>
                </label>
              </div>
              <button
                onClick={() => {
                  sound.click();
                  setPairs(DEFAULT_AMIGO_SECRETO_PAIRS);
                }}
                className="text-xs font-bold text-slate-400 hover:text-amber-300"
              >
                Restaurar pares padrão ({DEFAULT_AMIGO_SECRETO_PAIRS.length})
              </button>
            </div>
          </div>

          {/* Priority Filter & Info Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/25 bg-slate-900/80 px-4 py-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <Star className="w-4 h-4 fill-amber-300 text-amber-300 shrink-0" />
              <span className="text-slate-200 font-semibold">
                Prioridades: <strong className="text-amber-300">{priorityCount}</strong> de {pairs.length}
                <span className="hidden sm:inline text-slate-400">
                  {' '}— toque na estrela para priorizar no sorteio
                </span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  setShowOnlyPriority((s) => !s);
                }}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  showOnlyPriority
                    ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {showOnlyPriority ? 'Mostrar todos' : 'Ver só ⭐'}
              </button>
              {priorityCount > 0 && (
                <button
                  type="button"
                  onClick={clearAllPriorities}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-400 hover:text-rose-300"
                >
                  Limpar ⭐
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(showOnlyPriority ? pairs.filter((p) => p.priority) : pairs).map((p) => (
              <div
                key={p.id}
                className={`flex items-start justify-between gap-3 rounded-2xl border p-4 transition ${
                  p.priority
                    ? 'border-amber-400/60 bg-amber-500/10 shadow-md shadow-amber-500/10'
                    : 'border-white/10 bg-slate-900/75'
                }`}
              >
                <button
                  type="button"
                  onClick={() => togglePairPriority(p.id)}
                  aria-label={p.priority ? 'Remover prioridade' : 'Marcar como prioridade'}
                  title={p.priority ? 'Par prioritário no sorteio' : 'Marcar como prioridade no sorteio'}
                  className={`mt-0.5 p-2 rounded-xl border transition active:scale-90 shrink-0 ${
                    p.priority
                      ? 'border-amber-300/60 bg-amber-400/20 text-amber-300'
                      : 'border-white/10 bg-white/5 text-slate-500 hover:text-amber-200'
                  }`}
                >
                  <Star className={`w-4 h-4 ${p.priority ? 'fill-amber-300' : ''}`} />
                </button>

                <div className="flex-1 space-y-1 text-sm min-w-0">
                  <p className="font-bold text-white">{p.identity}</p>
                  <p className="text-amber-200/90">{p.match}</p>
                </div>

                <button
                  onClick={() => removePair(p.id)}
                  aria-label="Remover par"
                  className="p-2 rounded-xl text-slate-500 hover:bg-rose-500/15 hover:text-rose-300 transition shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
