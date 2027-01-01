import React, { useState, useCallback, useEffect } from 'react';
import {
  Undo2,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Sparkles,
  AlertTriangle,
  Play,
  Pause,
  Trophy,
  CheckCircle2,
  XCircle,
  Plus,
  X,
  BookOpen,
  Users,
  Trash2,
  Flame,
  ArrowRight,
  Disc3,
  Swords,
  Crown,
  Home,
} from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { sound } from '../utils/sound';
import { fireConfetti } from '../utils/confetti';
import { BingoPatternCard, BingoPatternType } from '../components/BingoPatternCard';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { FamilyPlayer, loadFamilyPlayers } from '../types/player';

type BingoMode = 75 | 90;
type AutoInterval = 5 | 7 | 10;
type CinquinaRule = 'horizontal' | 'vertical' | 'diagonal' | 'four-corners';
type CinquinaQuota = 0 | 1 | 2;
type BingoTab = 'intro' | 'players' | 'caller';
type CheckViewMode = 'input' | 'tap-grid' | 'by-column' | 'not-drawn';
type VoiceGender = 'male' | 'female' | 'auto';

interface WinnerRecord {
  id: string;
  stageLabel: string;
  pattern: BingoPatternType;
  numbers: number[];
  playerName: string;
  tiebreakerBall?: number;
}

interface FalseAlarmRecord {
  id: string;
  playerName: string;
  pattern: BingoPatternType;
  missingNumbers: number[];
  paid: boolean;
}

interface PlayerNightStats {
  name: string;
  cinquinas: number;
  fullCards: number;
  falseAlarms: number;
}

interface BingoState {
  mode: BingoMode;
  drawn: number[];
  voiceEnabled: boolean;
  voiceGender: VoiceGender;
  voiceURI: string; // '' = auto-pick based on voiceGender
  autoInterval: AutoInterval;
  cinquinaQuota: CinquinaQuota;
  cinquinaRules: CinquinaRule[];
  cinquinasWon: number;
  fullCardWon: boolean;
  players: string[];
  playerAvatars: Record<string, string>;
  winners: WinnerRecord[];
  falseAlarms: FalseAlarmRecord[];
}

interface BingoGameProps {
  onOpenRoleta?: () => void;
  onOpenFamilyPlayers?: () => void;
  onBackToMenu?: () => void;
}

const AVATAR_OPTIONS = [
  '🥳', '👸', '🤴', '🤠', '🦸', '🧙', '💃', '🕺', '🕶️', '👑',
  '🦊', '🐱', '🐶', '🐼', '🦁', '🐸', '🦄', '🐻', '🤖', '👽',
];

function getDefaultAvatarForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_OPTIONS.length;
  }
  return AVATAR_OPTIONS[Math.abs(hash) % AVATAR_OPTIONS.length];
}

const DEFAULT_BINGO_STATE: BingoState = {
  mode: 75,
  drawn: [],
  voiceEnabled: true,
  voiceGender: 'male',
  voiceURI: '',
  autoInterval: 7,
  cinquinaQuota: 1,
  cinquinaRules: ['horizontal', 'vertical', 'diagonal', 'four-corners'],
  cinquinasWon: 0,
  fullCardWon: false,
  players: [],
  playerAvatars: {},
  winners: [],
  falseAlarms: [],
};

const BINGO_LETTERS: Record<string, { label: string; speech: string; color: string; bg: string }> = {
  B: { label: 'B', speech: 'Bê', color: 'text-sky-300', bg: 'from-sky-500 to-blue-700' },
  I: { label: 'I', speech: 'Í', color: 'text-rose-300', bg: 'from-rose-500 to-pink-700' },
  N: { label: 'N', speech: 'Êne', color: 'text-amber-300', bg: 'from-amber-400 to-orange-600' },
  G: { label: 'G', speech: 'Gê', color: 'text-emerald-300', bg: 'from-emerald-500 to-teal-700' },
  O: { label: 'O', speech: 'Ó', color: 'text-violet-300', bg: 'from-violet-500 to-purple-700' },
};

const PATTERN_LABELS: Record<BingoPatternType, string> = {
  horizontal: 'Horizontal',
  vertical: 'Vertical',
  diagonal: 'Diagonal',
  'four-corners': '4 Pontas',
  'full-card': 'Cartela Cheia',
};

const ALL_CINQUINA_RULES: CinquinaRule[] = ['horizontal', 'vertical', 'diagonal', 'four-corners'];

function getLetterForNumber(num: number, mode: BingoMode): string | null {
  if (mode === 90) return null;
  if (num <= 15) return 'B';
  if (num <= 30) return 'I';
  if (num <= 45) return 'N';
  if (num <= 60) return 'G';
  return 'O';
}

const MALE_VOICE_HINTS = [
  'daniel',
  'antonio',
  'antônio',
  'felipe',
  'fabio',
  'fábio',
  'julio',
  'júlio',
  'nicolau',
  'humberto',
  'donato',
  'ricardo',
  'thiago',
  'male',
  'homem',
  'masculin',
  'pt-br-x-pte',
  'pt-br-x-ptd',
  'pt-br-x-afb',
  'pt-br-x-ptc',
];

const FEMALE_VOICE_HINTS = [
  'francisca',
  'maria',
  'luciana',
  'thalita',
  'yara',
  'vitoria',
  'vitória',
  'camila',
  'brenda',
  'elza',
  'giovanna',
  'leila',
  'leticia',
  'manuela',
  'female',
  'mulher',
  'feminin',
  'pt-br-x-afs',
  'pt-br-x-ptf',
];

function getPortugueseVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const all = window.speechSynthesis.getVoices();
  const ptBR = all.filter((v) => v.lang.toLowerCase().startsWith('pt-br'));
  if (ptBR.length > 0) return ptBR;
  return all.filter((v) => v.lang.toLowerCase().startsWith('pt'));
}

function pickVoice(gender: VoiceGender, preferredURI: string): {
  voice: SpeechSynthesisVoice | null;
  matchedGender: boolean;
} {
  const voices = getPortugueseVoices();
  if (voices.length === 0) return { voice: null, matchedGender: false };

  if (preferredURI) {
    const exact = voices.find((v) => v.voiceURI === preferredURI);
    if (exact) return { voice: exact, matchedGender: true };
  }

  if (gender === 'auto') {
    return { voice: voices[0], matchedGender: true };
  }

  const hints = gender === 'male' ? MALE_VOICE_HINTS : FEMALE_VOICE_HINTS;
  const found = voices.find((v) => {
    const haystack = `${v.name} ${v.voiceURI}`.toLowerCase();
    return hints.some((h) => haystack.includes(h));
  });

  if (found) return { voice: found, matchedGender: true };

  // Fallback: pick a distinct voice index if multiple exist
  if (voices.length > 1) {
    return { voice: gender === 'male' ? voices[1] : voices[0], matchedGender: false };
  }
  return { voice: voices[0], matchedGender: false };
}

function speakBall(
  num: number,
  mode: BingoMode,
  gender: VoiceGender = 'male',
  preferredURI: string = ''
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const letter = getLetterForNumber(num, mode);
    const text = letter ? `${BINGO_LETTERS[letter].speech}, ${num}!` : `Número ${num}!`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'pt-BR';
    utter.rate = 1.0;

    const { voice, matchedGender } = pickVoice(gender, preferredURI);
    if (voice) {
      utter.voice = voice;
    }

    // Keep natural pitch (1.0) when an actual voice matches; gently shift only if device has 1 voice
    if (!matchedGender && gender === 'male') {
      utter.pitch = 0.85;
    } else if (!matchedGender && gender === 'female') {
      utter.pitch = 1.12;
    } else {
      utter.pitch = 1.0;
    }

    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors
  }
}

export const BingoGame: React.FC<BingoGameProps> = ({
  onOpenRoleta,
  onOpenFamilyPlayers,
  onBackToMenu,
}) => {
  const [rawState, setState] = useLocalStorage<BingoState>('anf_bingo_state', DEFAULT_BINGO_STATE);
  const [nightRanking, setNightRanking] = useLocalStorage<Record<string, PlayerNightStats>>(
    'anf_bingo_ranking_v1',
    {}
  );
  const [confirmClearRanking, setConfirmClearRanking] = useState(false);
  const [familyPlayers] = useState<FamilyPlayer[]>(() => loadFamilyPlayers());

  // Automatically include globally registered Family Players in the Bingo roster
  useEffect(() => {
    if (familyPlayers.length === 0) return;
    setState((prev) => {
      const base = { ...DEFAULT_BINGO_STATE, ...prev };
      const existing = new Set((base.players ?? []).map((p) => p.toLowerCase()));
      const additions = familyPlayers
        .map((fp) => fp.name)
        .filter((n) => !existing.has(n.toLowerCase()));
      if (additions.length === 0) return prev;
      return { ...base, players: [...(base.players ?? []), ...additions] };
    });
  }, [familyPlayers, setState]);

  const findFamilyPlayer = (name: string): FamilyPlayer | null =>
    familyPlayers.find((fp) => fp.name.toLowerCase() === name.toLowerCase()) ?? null;
  const state: BingoState = {
    ...DEFAULT_BINGO_STATE,
    ...rawState,
    cinquinaRules: rawState.cinquinaRules ?? DEFAULT_BINGO_STATE.cinquinaRules,
    players: rawState.players ?? [],
    playerAvatars: rawState.playerAvatars ?? {},
    winners: rawState.winners ?? [],
    falseAlarms: rawState.falseAlarms ?? [],
  };

  // Start on "intro" tab when no balls have been drawn yet; otherwise go straight to "caller"
  const [activeTab, setActiveTab] = useState<BingoTab>(() =>
    state.drawn.length > 0 ? 'caller' : 'intro'
  );
  const [tvMode, setTvMode] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const [showFinale, setShowFinale] = useState(false);
  const [editingAvatarPlayer, setEditingAvatarPlayer] = useState<string | null>(null);

  // Auto-draw state
  const [autoRunning, setAutoRunning] = useState(false);
  const [autoCountdown, setAutoCountdown] = useState<number>(state.autoInterval);

  // Voice selector state
  const [showVoicePanel, setShowVoicePanel] = useState(false);
  const [ptVoices, setPtVoices] = useState<SpeechSynthesisVoice[]>(() => getPortugueseVoices());

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => setPtVoices(getPortugueseVoices());
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  // Players input state
  const [newPlayerInput, setNewPlayerInput] = useState('');

  // Bingo Verification Modal state (3-step: 'numbers' -> 'assign' -> 'tiebreaker')
  const [checkModalOpen, setCheckModalOpen] = useState(false);
  const [checkStep, setCheckStep] = useState<'numbers' | 'assign' | 'tiebreaker'>('numbers');
  const [checkViewMode, setCheckViewMode] = useState<CheckViewMode>('input');
  const [checkOutcome, setCheckOutcome] = useState<'win' | 'false-alarm'>('win');
  const [checkInput, setCheckInput] = useState('');
  const [checkedNumbers, setCheckedNumbers] = useState<number[]>([]);
  const [selectedPattern, setSelectedPattern] = useState<BingoPatternType>('horizontal');
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [quickPlayerName, setQuickPlayerName] = useState<string>('');
  const [tiebreakerDraws, setTiebreakerDraws] = useState<Record<string, number | null>>({});

  const {
    mode,
    drawn,
    voiceEnabled,
    voiceGender,
    voiceURI,
    autoInterval,
    cinquinaQuota,
    cinquinaRules,
    cinquinasWon,
    fullCardWon,
    players,
    playerAvatars,
    winners,
    falseAlarms,
  } = state;

  const getAvatar = (name: string) => playerAvatars[name] || getDefaultAvatarForName(name);

  const setPlayerAvatar = (name: string, emoji: string) => {
    sound.click();
    setState((prev) => ({
      ...DEFAULT_BINGO_STATE,
      ...prev,
      playerAvatars: { ...(prev.playerAvatars ?? {}), [name]: emoji },
    }));
    setEditingAvatarPlayer(null);
  };

  const lastBall = drawn.length > 0 ? drawn[drawn.length - 1] : null;
  const lastFive = drawn.slice(-6, -1).reverse();
  const remainingCount = mode - drawn.length;
  const drawnSet = new Set(drawn);
  const pendingPenalties = falseAlarms.filter((f) => !f.paid);

  const isSeekingCinquina = cinquinaQuota > 0 && cinquinasWon < cinquinaQuota;
  const currentStageTitle = fullCardWon
    ? 'Rodada Finalizada (Cartela Cheia!)'
    : isSeekingCinquina
    ? cinquinaQuota === 1
      ? 'Valendo Cinquina'
      : `Valendo ${cinquinasWon + 1}ª Cinquina (de ${cinquinaQuota})`
    : 'Valendo Cartela Cheia';

  const activeRulesText =
    cinquinaRules.length > 0
      ? cinquinaRules.map((r) => PATTERN_LABELS[r]).join(' • ')
      : 'Qualquer padrão';

  const drawNext = useCallback(() => {
    const currentSet = new Set(drawn);
    const available: number[] = [];
    for (let i = 1; i <= mode; i++) {
      if (!currentSet.has(i)) available.push(i);
    }
    if (available.length === 0) {
      setAutoRunning(false);
      sound.fanfare();
      fireConfetti('big');
      return;
    }
    const next = available[Math.floor(Math.random() * available.length)];
    const nextDrawn = [...drawn, next];
    setState((prev) => ({ ...DEFAULT_BINGO_STATE, ...prev, drawn: nextDrawn }));
    setAnimKey((k) => k + 1);
    setAutoCountdown(autoInterval);
    sound.bingoBall();
    if (voiceEnabled) {
      speakBall(next, mode, voiceGender, voiceURI);
    }
    if (nextDrawn.length === mode) {
      setAutoRunning(false);
      fireConfetti('big');
    }
  }, [drawn, mode, setState, voiceEnabled, voiceGender, voiceURI, autoInterval]);

  // Auto-draw countdown tick
  useEffect(() => {
    if (!autoRunning || remainingCount === 0 || checkModalOpen || confirmReset) return;
    const id = window.setTimeout(() => {
      if (autoCountdown <= 1) {
        drawNext();
      } else {
        setAutoCountdown((c) => c - 1);
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [autoRunning, autoCountdown, remainingCount, checkModalOpen, confirmReset, drawNext]);

  const toggleAutoDraw = () => {
    sound.click();
    if (autoRunning) {
      setAutoRunning(false);
    } else {
      if (remainingCount === 0) return;
      if (drawn.length === 0) {
        drawNext();
      } else {
        setAutoCountdown(autoInterval);
      }
      setAutoRunning(true);
    }
  };

  const setIntervalOption = (sec: AutoInterval) => {
    sound.click();
    setState((prev) => ({ ...DEFAULT_BINGO_STATE, ...prev, autoInterval: sec }));
    setAutoCountdown(sec);
  };

  const toggleCinquinaRule = (rule: CinquinaRule) => {
    sound.click();
    setState((prev) => {
      const current = prev.cinquinaRules ?? DEFAULT_BINGO_STATE.cinquinaRules;
      const exists = current.includes(rule);
      const next = exists ? current.filter((r) => r !== rule) : [...current, rule];
      return {
        ...DEFAULT_BINGO_STATE,
        ...prev,
        cinquinaRules: next.length > 0 ? next : [rule],
      };
    });
  };

  const addPlayersFromText = () => {
    const raw = newPlayerInput.trim();
    if (!raw) return;
    const names = raw
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length === 0) return;
    sound.success();
    setState((prev) => {
      const base = { ...DEFAULT_BINGO_STATE, ...prev };
      const existing = new Set(base.players.map((p) => p.toLowerCase()));
      const merged = [...base.players];
      for (const n of names) {
        if (!existing.has(n.toLowerCase())) {
          merged.push(n);
          existing.add(n.toLowerCase());
        }
      }
      return { ...base, players: merged };
    });
    setNewPlayerInput('');
  };

  const removePlayer = (name: string) => {
    sound.click();
    setState((prev) => ({
      ...DEFAULT_BINGO_STATE,
      ...prev,
      players: (prev.players ?? []).filter((p) => p !== name),
    }));
  };

  const togglePenaltyPaid = (id: string) => {
    sound.click();
    setState((prev) => ({
      ...DEFAULT_BINGO_STATE,
      ...prev,
      falseAlarms: (prev.falseAlarms ?? []).map((f) =>
        f.id === id ? { ...f, paid: !f.paid } : f
      ),
    }));
  };

  const undoLast = () => {
    if (drawn.length === 0) return;
    setAutoRunning(false);
    sound.skip();
    setState((prev) => ({ ...DEFAULT_BINGO_STATE, ...prev, drawn: prev.drawn.slice(0, -1) }));
  };

  const resetGame = (newMode?: BingoMode) => {
    sound.click();
    setAutoRunning(false);
    setState((prev) => ({
      ...DEFAULT_BINGO_STATE,
      ...prev,
      mode: newMode ?? prev.mode,
      drawn: [],
      cinquinasWon: 0,
      fullCardWon: false,
      winners: [],
      falseAlarms: [],
    }));
    setAutoCountdown(autoInterval);
    setShowFinale(false);
    setConfirmReset(false);
  };

  const changeMode = (newMode: BingoMode) => {
    if (newMode === mode) return;
    if (drawn.length > 0) {
      setConfirmReset(true);
      return;
    }
    resetGame(newMode);
  };

  // --- Bingo Verification Helpers ---
  const openCheckModal = () => {
    setAutoRunning(false);
    sound.click();
    setCheckStep('numbers');
    // For Full Card, open directly on the fast visual Tap Grid; for Cinquina, open on quick numeric input
    setCheckViewMode(isSeekingCinquina ? 'input' : 'tap-grid');
    setCheckInput('');
    setCheckedNumbers([]);
    setSelectedPlayers(players[0] ? [players[0]] : []);
    setQuickPlayerName('');
    setTiebreakerDraws({});
    setSelectedPattern(isSeekingCinquina ? cinquinaRules[0] ?? 'horizontal' : 'full-card');
    setCheckModalOpen(true);
  };

  const toggleTapNumber = (num: number) => {
    setCheckedNumbers((prev) => {
      if (prev.includes(num)) {
        sound.click();
        return prev.filter((n) => n !== num);
      }
      if (drawnSet.has(num)) {
        sound.success();
      } else {
        sound.skip();
      }
      return [...prev, num];
    });
  };

  const addNumbersFromInput = (rawText?: string) => {
    const text = (rawText ?? checkInput).trim();
    if (!text) return;
    const tokens = text.split(/[\s,;.-]+/).filter(Boolean);
    const parsed: number[] = [];
    for (const t of tokens) {
      const n = parseInt(t, 10);
      if (!isNaN(n) && n >= 1 && n <= mode) {
        parsed.push(n);
      }
    }
    if (parsed.length === 0) return;
    sound.click();
    setCheckedNumbers((prev) => {
      const next = [...prev];
      for (const n of parsed) {
        if (!next.includes(n)) next.push(n);
      }
      return next;
    });
    setCheckInput('');
  };

  const removeCheckedNumber = (num: number) => {
    sound.click();
    setCheckedNumbers((prev) => prev.filter((n) => n !== num));
  };

  const missingNumbers = checkedNumbers.filter((n) => !drawnSet.has(n));
  const hasEnoughNumbers = checkedNumbers.length >= 4;
  const isBingoValid = hasEnoughNumbers && missingNumbers.length === 0;

  const proceedToAssignPlayer = (outcome: 'win' | 'false-alarm') => {
    setCheckOutcome(outcome);
    setSelectedPattern(isSeekingCinquina ? cinquinaRules[0] ?? 'horizontal' : 'full-card');
    setSelectedPlayers(players[0] ? [players[0]] : []);
    setQuickPlayerName('');
    setTiebreakerDraws({});
    setCheckStep('assign');
    if (outcome === 'win') {
      sound.success();
    } else {
      sound.buzzer();
    }
  };

  const toggleSelectedPlayer = (name: string) => {
    sound.click();
    if (checkOutcome === 'false-alarm') {
      setSelectedPlayers([name]);
      setQuickPlayerName('');
      return;
    }
    setSelectedPlayers((prev) =>
      prev.includes(name) ? prev.filter((p) => p !== name) : [...prev, name]
    );
  };

  const addQuickPlayerToSelection = () => {
    const trimmed = quickPlayerName.trim();
    if (!trimmed) return;
    sound.click();
    setState((prev) => {
      const base = { ...DEFAULT_BINGO_STATE, ...prev };
      const exists = base.players.some((p) => p.toLowerCase() === trimmed.toLowerCase());
      return exists ? base : { ...base, players: [...base.players, trimmed] };
    });
    setSelectedPlayers((prev) => {
      if (checkOutcome === 'false-alarm') return [trimmed];
      return prev.includes(trimmed) ? prev : [...prev, trimmed];
    });
    setQuickPlayerName('');
  };

  const getEffectiveSelectedPlayers = (): string[] => {
    const list = [...selectedPlayers];
    const quick = quickPlayerName.trim();
    if (quick && !list.some((p) => p.toLowerCase() === quick.toLowerCase())) {
      list.push(quick);
    }
    return list;
  };

  const startTiebreaker = () => {
    const contestants = getEffectiveSelectedPlayers();
    if (contestants.length < 2) return;
    sound.click();
    // Ensure any quick-typed player is also added to roster
    const quick = quickPlayerName.trim();
    if (quick) {
      setState((prev) => {
        const base = { ...DEFAULT_BINGO_STATE, ...prev };
        const exists = base.players.some((p) => p.toLowerCase() === quick.toLowerCase());
        return exists ? base : { ...base, players: [...base.players, quick] };
      });
      setSelectedPlayers(contestants);
      setQuickPlayerName('');
    }
    const initialDraws: Record<string, number | null> = {};
    contestants.forEach((p) => {
      initialDraws[p] = null;
    });
    setTiebreakerDraws(initialDraws);
    setCheckStep('tiebreaker');
  };

  const drawTiebreakerForPlayer = (playerName: string) => {
    if (tiebreakerDraws[playerName] !== null && tiebreakerDraws[playerName] !== undefined) return;
    // Draw from remaining balls in globe (or full pool if few left), avoiding duplicates among contestants
    const usedInTie = new Set(
      Object.values(tiebreakerDraws).filter((v): v is number => v !== null)
    );
    const remainingPool: number[] = [];
    for (let i = 1; i <= mode; i++) {
      if (!drawnSet.has(i) && !usedInTie.has(i)) remainingPool.push(i);
    }
    const pool =
      remainingPool.length > 0
        ? remainingPool
        : Array.from({ length: mode }, (_, i) => i + 1).filter((n) => !usedInTie.has(n));

    const picked = pool[Math.floor(Math.random() * pool.length)];
    const nextDraws = { ...tiebreakerDraws, [playerName]: picked };
    setTiebreakerDraws(nextDraws);
    sound.bingoBall();
    if (voiceEnabled) {
      speakBall(picked, mode, voiceGender, voiceURI);
    }

    // If everyone has drawn, celebrate the highest ball!
    const allDone = Object.values(nextDraws).every((v) => v !== null);
    if (allDone) {
      window.setTimeout(() => {
        sound.fanfare();
        fireConfetti('big');
      }, 300);
    }
  };

  const tiebreakerEntries = Object.entries(tiebreakerDraws);
  const allTiebreakerDrawn =
    tiebreakerEntries.length >= 2 && tiebreakerEntries.every(([, val]) => val !== null);
  const tiebreakerWinnerEntry = allTiebreakerDrawn
    ? tiebreakerEntries.reduce((best, curr) =>
        (curr[1] ?? 0) > (best[1] ?? 0) ? curr : best
      )
    : null;

  const finalizeCheckOutcome = (
    goToRoletaAfter = false,
    overrideWinner?: { name: string; tiebreakerBall?: number }
  ) => {
    const contestants = getEffectiveSelectedPlayers();
    const finalName =
      overrideWinner?.name ||
      contestants[0] ||
      (checkOutcome === 'win' ? 'Ganhador(a)' : 'Jogador(a)');

    // Also add quickPlayerName to the players roster if not present
    const addToRosterIfNew = (currentPlayers: string[]) => {
      const quick = quickPlayerName.trim();
      if (!quick) return currentPlayers;
      const exists = currentPlayers.some((p) => p.toLowerCase() === quick.toLowerCase());
      return exists ? currentPlayers : [...currentPlayers, quick];
    };

    if (checkOutcome === 'win') {
      sound.fanfare();
      fireConfetti('big');

      const record: WinnerRecord = {
        id: `win-${Date.now()}`,
        stageLabel: isSeekingCinquina
          ? cinquinaQuota === 1
            ? 'Cinquina'
            : `${cinquinasWon + 1}ª Cinquina`
          : 'Cartela Cheia',
        pattern: selectedPattern,
        numbers: [...checkedNumbers],
        playerName: finalName,
        tiebreakerBall: overrideWinner?.tiebreakerBall,
      };

      setState((prev) => {
        const base = { ...DEFAULT_BINGO_STATE, ...prev };
        const updatedPlayers = addToRosterIfNew(base.players);
        if (isSeekingCinquina) {
          return {
            ...base,
            players: updatedPlayers,
            cinquinasWon: base.cinquinasWon + 1,
            winners: [...base.winners, record],
          };
        }
        return {
          ...base,
          players: updatedPlayers,
          fullCardWon: true,
          winners: [...base.winners, record],
        };
      });

      // Accumulate in overall Night Ranking (persists across rounds!)
      const rankKey = finalName.toLowerCase();
      setNightRanking((prev) => {
        const cur = prev[rankKey] ?? {
          name: finalName,
          cinquinas: 0,
          fullCards: 0,
          falseAlarms: 0,
        };
        return {
          ...prev,
          [rankKey]: {
            ...cur,
            name: finalName,
            cinquinas: isSeekingCinquina ? cur.cinquinas + 1 : cur.cinquinas,
            fullCards: !isSeekingCinquina ? cur.fullCards + 1 : cur.fullCards,
          },
        };
      });

      // If Full Card was just won, launch the festive Finale Show!
      if (!isSeekingCinquina) {
        setShowFinale(true);
        window.setTimeout(() => fireConfetti('big'), 550);
        window.setTimeout(() => fireConfetti('big'), 1200);
      }
    } else {
      sound.skip();
      const record: FalseAlarmRecord = {
        id: `fail-${Date.now()}`,
        playerName: finalName,
        pattern: selectedPattern,
        missingNumbers: [...missingNumbers],
        paid: false,
      };

      setState((prev) => {
        const base = { ...DEFAULT_BINGO_STATE, ...prev };
        return {
          ...base,
          players: addToRosterIfNew(base.players),
          falseAlarms: [...base.falseAlarms, record],
        };
      });

      // Accumulate False Alarm in overall Night Ranking
      const rankKey = finalName.toLowerCase();
      setNightRanking((prev) => {
        const cur = prev[rankKey] ?? {
          name: finalName,
          cinquinas: 0,
          fullCards: 0,
          falseAlarms: 0,
        };
        return {
          ...prev,
          [rankKey]: {
            ...cur,
            name: finalName,
            falseAlarms: cur.falseAlarms + 1,
          },
        };
      });
    }

    setCheckModalOpen(false);
    if (goToRoletaAfter && onOpenRoleta) {
      setTvMode(false);
      onOpenRoleta();
    }
  };

  const currentLetter = lastBall ? getLetterForNumber(lastBall, mode) : null;
  const ballGradient = currentLetter
    ? BINGO_LETTERS[currentLetter].bg
    : 'from-amber-400 via-yellow-500 to-amber-600';

  const renderBallGlobe = (large = false) => (
    <div className="relative flex flex-col items-center justify-center">
      {lastBall !== null && (
        <div
          className={`absolute rounded-full bg-amber-400/20 blur-2xl pointer-events-none ${
            large ? 'w-72 h-72' : 'w-48 h-48'
          }`}
        />
      )}
      <div
        key={animKey}
        className={`relative flex flex-col items-center justify-center rounded-full border-4 border-amber-200/70 shadow-2xl shadow-black/60 bg-gradient-to-br ${
          lastBall !== null ? `${ballGradient} animate-bingo-ball` : 'from-slate-800 to-slate-900'
        } ${large ? 'w-56 h-56 sm:w-68 sm:h-68' : 'w-44 h-44 sm:w-52 sm:h-52'}`}
      >
        <div className="absolute inset-2 rounded-full border border-white/25 pointer-events-none" />
        <div className="absolute top-4 left-7 w-10 h-5 rounded-full bg-white/30 blur-[2px] -rotate-25 pointer-events-none" />
        {lastBall !== null ? (
          <>
            {currentLetter && (
              <span
                className={`font-black tracking-widest text-white/95 drop-shadow ${
                  large ? 'text-4xl sm:text-5xl -mb-1' : 'text-2xl sm:text-3xl -mb-1'
                }`}
              >
                {currentLetter}
              </span>
            )}
            <span
              className={`font-black tabular-nums text-white drop-shadow-lg leading-none ${
                large ? 'text-8xl sm:text-9xl' : 'text-7xl sm:text-8xl'
              }`}
            >
              {lastBall}
            </span>
          </>
        ) : (
          <div className="text-center px-4">
            <Sparkles className="w-10 h-10 text-amber-300/80 mx-auto mb-1" />
            <span className="text-sm font-bold text-slate-300 uppercase tracking-wider">
              Pronto!
            </span>
          </div>
        )}
      </div>
    </div>
  );

  // Shared 2-Step Bingo Verification Modal (works in both Normal & TV mode)
  const renderCheckModal = () =>
    checkModalOpen && (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md overflow-y-auto">
        <div className="w-full max-w-lg rounded-3xl border border-amber-400/40 bg-slate-900 p-5 sm:p-6 shadow-2xl space-y-4 my-auto">
          {checkStep === 'numbers' ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                    <Trophy className="w-3.5 h-3.5" />
                    {currentStageTitle}
                  </span>
                  <h3 className="mt-1.5 text-xl font-black text-white">
                    {isSeekingCinquina ? 'Conferir Pedras da Cinquina' : 'Conferir Cartela Cheia'}
                  </h3>
                </div>
                <button
                  onClick={() => setCheckModalOpen(false)}
                  aria-label="Fechar conferência"
                  className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Verification Mode Switcher */}
              <div className="grid grid-cols-4 gap-1 rounded-2xl border border-white/10 bg-slate-950/80 p-1">
                {(
                  [
                    { id: 'tap-grid', label: 'Toque' },
                    { id: 'by-column', label: 'Saíram' },
                    { id: 'not-drawn', label: 'Faltam' },
                    { id: 'input', label: 'Digitar' },
                  ] as { id: CheckViewMode; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      sound.click();
                      setCheckViewMode(m.id);
                    }}
                    className={`rounded-xl py-2 px-1 text-[11px] sm:text-xs font-black transition ${
                      checkViewMode === m.id
                        ? 'bg-amber-400 text-slate-950 shadow'
                        : 'text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* VIEW 1: QUICK TAP GRID (Option 2) */}
              {checkViewMode === 'tap-grid' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 font-bold">
                      <span className="text-emerald-300">
                        ✓ {checkedNumbers.length - missingNumbers.length} saíram
                      </span>
                      {missingNumbers.length > 0 && (
                        <span className="text-rose-300">
                          ✗ {missingNumbers.length} não saiu!
                        </span>
                      )}
                    </div>
                    {checkedNumbers.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.click();
                          setCheckedNumbers([]);
                        }}
                        className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:bg-white/15"
                      >
                        Limpar (próxima cartela)
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Toque nos números que a pessoa cantar: <strong className="text-emerald-300">Verde</strong> = já saiu • <strong className="text-rose-300">Vermelho</strong> = NÃO saiu!
                  </p>

                  <div className="max-h-64 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/75 p-2.5">
                    {mode === 75 ? (
                      <div className="space-y-2">
                        {(['B', 'I', 'N', 'G', 'O'] as const).map((letter, rowIdx) => {
                          const start = rowIdx * 15 + 1;
                          return (
                            <div key={letter} className="flex items-start gap-1.5">
                              <span
                                className={`w-7 h-7 shrink-0 rounded-lg bg-gradient-to-br ${BINGO_LETTERS[letter].bg} flex items-center justify-center text-xs font-black text-white`}
                              >
                                {letter}
                              </span>
                              <div className="flex-1 grid grid-cols-5 gap-1">
                                {Array.from({ length: 15 }, (_, i) => start + i).map((n) => {
                                  const tapped = checkedNumbers.includes(n);
                                  const isDrawn = drawnSet.has(n);
                                  return (
                                    <button
                                      key={n}
                                      type="button"
                                      onClick={() => toggleTapNumber(n)}
                                      className={`h-8 rounded-lg text-xs font-black tabular-nums transition active:scale-95 ${
                                        tapped
                                          ? isDrawn
                                            ? 'bg-emerald-400 text-slate-950 ring-2 ring-emerald-200'
                                            : 'bg-rose-500 text-white ring-2 ring-rose-200'
                                          : isDrawn
                                          ? 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                                          : 'bg-slate-800/60 text-slate-500'
                                      }`}
                                    >
                                      {n}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="grid grid-cols-9 gap-1">
                        {Array.from({ length: 90 }, (_, i) => i + 1).map((n) => {
                          const tapped = checkedNumbers.includes(n);
                          const isDrawn = drawnSet.has(n);
                          return (
                            <button
                              key={n}
                              type="button"
                              onClick={() => toggleTapNumber(n)}
                              className={`h-8 rounded-lg text-xs font-black tabular-nums transition active:scale-95 ${
                                tapped
                                  ? isDrawn
                                    ? 'bg-emerald-400 text-slate-950 ring-2 ring-emerald-200'
                                    : 'bg-rose-500 text-white ring-2 ring-rose-200'
                                  : isDrawn
                                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                                  : 'bg-slate-800/60 text-slate-500'
                              }`}
                            >
                              {n}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* VIEW 2: BY COLUMN SORTED — DRAWN NUMBERS (Option 1A) */}
              {checkViewMode === 'by-column' && (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-slate-300">
                    Pedras que <strong>JÁ SAÍRAM</strong> em ordem crescente ({drawn.length} de {mode}) — bata o olho coluna por coluna na cartela física:
                  </p>
                  <div className="max-h-64 overflow-y-auto rounded-2xl border border-emerald-400/25 bg-slate-950/75 p-3">
                    {mode === 75 ? (
                      <div className="grid grid-cols-5 gap-1.5 text-center">
                        {(['B', 'I', 'N', 'G', 'O'] as const).map((letter, rowIdx) => {
                          const start = rowIdx * 15 + 1;
                          const colNums = Array.from({ length: 15 }, (_, i) => start + i).filter(
                            (n) => drawnSet.has(n)
                          );
                          return (
                            <div key={letter} className="space-y-1">
                              <div
                                className={`rounded-lg py-1 text-xs font-black text-white bg-gradient-to-br ${BINGO_LETTERS[letter].bg}`}
                              >
                                {letter} ({colNums.length})
                              </div>
                              {colNums.length === 0 ? (
                                <span className="block text-[11px] text-slate-600 py-1">—</span>
                              ) : (
                                colNums.map((n) => (
                                  <div
                                    key={n}
                                    className="rounded-md bg-emerald-500/20 border border-emerald-400/30 py-1 text-xs font-black text-emerald-200 tabular-nums"
                                  >
                                    {n}
                                  </div>
                                ))
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {[...drawn]
                          .sort((a, b) => a - b)
                          .map((n) => (
                            <span
                              key={n}
                              className="rounded-lg bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-1 text-xs font-black text-emerald-200 tabular-nums"
                            >
                              {n}
                            </span>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* VIEW 3: NOT DRAWN YET — FAST FALSE-ALARM CHECK (Option 1B) */}
              {checkViewMode === 'not-drawn' && (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-slate-300">
                    Pedras que <strong className="text-rose-300">AINDA NÃO SAÍRAM</strong> ({remainingCount} restantes). Se a cartela tiver <strong>qualquer uma destas</strong>, toque nela para marcar Alarme Falso!
                  </p>
                  <div className="max-h-64 overflow-y-auto rounded-2xl border border-rose-400/30 bg-slate-950/75 p-3">
                    {mode === 75 ? (
                      <div className="grid grid-cols-5 gap-1.5 text-center">
                        {(['B', 'I', 'N', 'G', 'O'] as const).map((letter, rowIdx) => {
                          const start = rowIdx * 15 + 1;
                          const colNums = Array.from({ length: 15 }, (_, i) => start + i).filter(
                            (n) => !drawnSet.has(n)
                          );
                          return (
                            <div key={letter} className="space-y-1">
                              <div
                                className={`rounded-lg py-1 text-xs font-black text-white bg-gradient-to-br ${BINGO_LETTERS[letter].bg}`}
                              >
                                {letter} ({colNums.length})
                              </div>
                              {colNums.length === 0 ? (
                                <span className="block text-[10px] text-emerald-400 font-bold py-1">
                                  Todas!
                                </span>
                              ) : (
                                colNums.map((n) => {
                                  const flagged = checkedNumbers.includes(n);
                                  return (
                                    <button
                                      key={n}
                                      type="button"
                                      onClick={() => toggleTapNumber(n)}
                                      className={`w-full rounded-md py-1 text-xs font-black tabular-nums transition ${
                                        flagged
                                          ? 'bg-rose-500 text-white ring-2 ring-rose-200'
                                          : 'bg-rose-500/15 border border-rose-400/25 text-rose-200 hover:bg-rose-500/30'
                                      }`}
                                    >
                                      {n}
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {Array.from({ length: 90 }, (_, i) => i + 1)
                          .filter((n) => !drawnSet.has(n))
                          .map((n) => {
                            const flagged = checkedNumbers.includes(n);
                            return (
                              <button
                                key={n}
                                type="button"
                                onClick={() => toggleTapNumber(n)}
                                className={`rounded-lg px-2.5 py-1 text-xs font-black tabular-nums transition ${
                                  flagged
                                    ? 'bg-rose-500 text-white ring-2 ring-rose-200'
                                    : 'bg-rose-500/15 border border-rose-400/25 text-rose-200'
                                }`}
                              >
                                {n}
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* VIEW 4: NUMERIC TEXT INPUT */}
              {checkViewMode === 'input' && (
                <>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={checkInput}
                      onChange={(e) => setCheckInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addNumbersFromInput();
                        }
                      }}
                      placeholder="Ex: 12 24 38 51 67 (ou 1 por vez)"
                      autoFocus
                      className="flex-1 rounded-2xl border border-amber-400/35 bg-slate-950/90 px-4 py-3 text-base font-bold text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                    <button
                      onClick={() => addNumbersFromInput()}
                      className="inline-flex items-center justify-center gap-1 rounded-2xl bg-amber-400 px-4 py-3 text-sm font-black text-slate-950 hover:bg-amber-300 active:scale-95 transition"
                    >
                      <Plus className="w-5 h-5" />
                      Add
                    </button>
                  </div>

                  <div className="min-h-[76px] rounded-2xl border border-white/10 bg-slate-950/70 p-3">
                    {checkedNumbers.length === 0 ? (
                      <p className="text-center text-xs text-slate-500 py-4">
                        Digite os números separados por espaço ou um de cada vez e toque em Add / Enter.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {checkedNumbers.map((num) => {
                          const ok = drawnSet.has(num);
                          const letter = getLetterForNumber(num, mode);
                          return (
                            <button
                              key={num}
                              onClick={() => removeCheckedNumber(num)}
                              title="Toque para remover"
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-black tabular-nums transition ${
                                ok
                                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                                  : 'border-rose-400/70 bg-rose-500/25 text-rose-200'
                              }`}
                            >
                              {ok ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                              ) : (
                                <XCircle className="w-4 h-4 text-rose-400" />
                              )}
                              <span>{letter ? `${letter}-${num}` : num}</span>
                              <X className="w-3.5 h-3.5 opacity-60" />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Validation Feedback Banner */}
              {checkedNumbers.length > 0 && (
                <div
                  className={`rounded-2xl border p-3 text-sm font-bold ${
                    missingNumbers.length > 0
                      ? 'border-rose-500/50 bg-rose-500/15 text-rose-200'
                      : isBingoValid
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                      : 'border-amber-400/35 bg-amber-500/10 text-amber-200'
                  }`}
                >
                  {missingNumbers.length > 0 ? (
                    <div className="flex items-start gap-2">
                      <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-black text-rose-200">
                          Alarme falso! Ainda não deu Bingo 😂
                        </p>
                        <p className="text-xs text-rose-200/85 mt-0.5">
                          Pedra(s) NÃO chamada(s):{' '}
                          <strong>
                            {missingNumbers
                              .map((n) => {
                                const l = getLetterForNumber(n, mode);
                                return l ? `${l}-${n}` : n;
                              })
                              .join(', ')}
                          </strong>
                        </p>
                      </div>
                    </div>
                  ) : isBingoValid ? (
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                      <span className="font-black text-emerald-100">
                        BINGO CONFIRMADO! Todas as {checkedNumbers.length} pedras marcadas saíram! 🎉
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs">
                      Todas as {checkedNumbers.length} pedra(s) saíram! Marque pelo menos 4 pedras (ou use Saíram/Faltam para Cartela Cheia).
                    </p>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col gap-2 pt-1">
                {(isBingoValid || (!isSeekingCinquina && missingNumbers.length === 0)) && (
                  <button
                    onClick={() => proceedToAssignPlayer('win')}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 py-3.5 px-4 text-sm sm:text-base font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition"
                  >
                    <Trophy className="w-5 h-5" />
                    {isSeekingCinquina
                      ? 'Confirmar Bingo → Selecionar Jogador(es)'
                      : 'Conferi — Deu Cartela Cheia! → Selecionar Jogador(es)'}
                  </button>
                )}

                {(missingNumbers.length > 0 || !isSeekingCinquina) && (
                  <button
                    onClick={() => proceedToAssignPlayer('false-alarm')}
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-2xl py-3.5 px-4 text-sm sm:text-base font-black shadow-lg hover:brightness-105 active:scale-95 transition ${
                      missingNumbers.length > 0
                        ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white'
                        : 'border border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                    }`}
                  >
                    <Flame className="w-5 h-5" />
                    Registrar Alarme Falso (Prenda!) → Selecionar Jogador
                  </button>
                )}

                <button
                  onClick={() => setCheckModalOpen(false)}
                  className="w-full rounded-2xl border border-white/15 bg-white/5 py-2.5 text-sm font-bold text-slate-300 hover:bg-white/10"
                >
                  Voltar ao sorteio
                </button>
              </div>
            </>
          ) : checkStep === 'assign' ? (
            /* STEP 2: SELECT PATTERN TYPE + PARTICIPATING PLAYER(S) */
            <div className="space-y-4 animate-pop-in">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider ${
                      checkOutcome === 'win'
                        ? 'bg-emerald-400/20 text-emerald-300'
                        : 'bg-rose-500/25 text-rose-200'
                    }`}
                  >
                    {checkOutcome === 'win' ? '🏆 BINGO CONFIRMADO!' : '🎡 ALARME FALSO — PRENDA!'}
                  </span>
                  <h3 className="mt-1.5 text-xl font-black text-white">
                    {checkOutcome === 'win'
                      ? 'Quem ganhou e qual foi o tipo?'
                      : 'Quem cantou errado e paga prenda?'}
                  </h3>
                  {checkOutcome === 'win' && (
                    <p className="text-xs text-slate-400 mt-0.5">
                      Se 2 ou mais pessoas bateram juntas, selecione todas para tirar a <strong>Pedra Maior</strong>!
                    </p>
                  )}
                </div>
                <button
                  onClick={() => setCheckStep('numbers')}
                  className="rounded-xl bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10"
                >
                  ← Voltar
                </button>
              </div>

              {/* Select Bingo Pattern Type */}
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  1. Qual foi o tipo de Bingo?
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(isSeekingCinquina
                    ? ([...ALL_CINQUINA_RULES] as BingoPatternType[])
                    : (['full-card'] as BingoPatternType[])
                  ).map((pat) => (
                    <BingoPatternCard
                      key={pat}
                      pattern={pat}
                      compact
                      selected={selectedPattern === pat}
                      onClick={() => {
                        sound.click();
                        setSelectedPattern(pat);
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Select Player(s) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    2. {checkOutcome === 'win' ? 'Selecione quem bateu (1 ou mais):' : 'Selecione o jogador:'}
                  </p>
                  {checkOutcome === 'win' && getEffectiveSelectedPlayers().length >= 2 && (
                    <span className="rounded-full bg-amber-400/20 border border-amber-400/40 px-2.5 py-0.5 text-[10px] font-black text-amber-200">
                      ⚔️ Empate ({getEffectiveSelectedPlayers().length})
                    </span>
                  )}
                </div>

                {players.length > 0 ? (
                  <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-1">
                    {players.map((p) => {
                      const active = selectedPlayers.includes(p);
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => toggleSelectedPlayer(p)}
                          className={`rounded-2xl border px-4 py-2.5 text-sm font-extrabold transition ${
                            active
                              ? checkOutcome === 'win'
                                ? 'border-emerald-400 bg-emerald-400 text-slate-950 shadow'
                                : 'border-rose-400 bg-rose-500 text-white shadow'
                              : 'border-white/15 bg-slate-950/70 text-slate-200 hover:border-amber-400/50'
                          }`}
                        >
                          {active && checkOutcome === 'win' ? '✓ ' : ''}
                          {p}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-amber-200/80 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2">
                    Nenhum jogador cadastrado ainda na aba <strong>Jogadores</strong>. Digite o nome abaixo!
                  </p>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={quickPlayerName}
                    onChange={(e) => setQuickPlayerName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addQuickPlayerToSelection();
                      }
                    }}
                    placeholder={
                      players.length > 0
                        ? 'Adicionar outro nome rápido...'
                        : 'Digite o nome do jogador...'
                    }
                    className="flex-1 rounded-2xl border border-white/15 bg-slate-950/85 px-4 py-3 text-sm font-bold text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  {quickPlayerName.trim() && (
                    <button
                      type="button"
                      onClick={addQuickPlayerToSelection}
                      className="rounded-2xl bg-amber-400 px-4 py-3 text-xs font-black text-slate-950 hover:bg-amber-300"
                    >
                      + Incluir
                    </button>
                  )}
                </div>
              </div>

              {/* Final Confirm Actions */}
              <div className="flex flex-col gap-2 pt-1">
                {checkOutcome === 'win' ? (
                  getEffectiveSelectedPlayers().length >= 2 ? (
                    <button
                      onClick={startTiebreaker}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 py-4 px-4 text-base font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition"
                    >
                      <Swords className="w-5 h-5" />
                      Empate! Ir para Desempate na Pedra Maior ({getEffectiveSelectedPlayers().length})
                    </button>
                  ) : (
                    <button
                      onClick={() => finalizeCheckOutcome(false)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 py-4 px-4 text-base font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition"
                    >
                      <Trophy className="w-5 h-5" />
                      {isSeekingCinquina
                        ? cinquinasWon + 1 < cinquinaQuota
                          ? `Confirmar ${cinquinasWon + 1}ª Cinquina e ir pra ${cinquinasWon + 2}ª!`
                          : 'Confirmar Cinquina e seguir p/ Cartela Cheia!'
                        : 'Confirmar Cartela Cheia! 👑'}
                    </button>
                  )
                ) : (
                  <>
                    <button
                      onClick={() => finalizeCheckOutcome(false)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-500 py-4 px-4 text-base font-black text-white shadow-lg hover:brightness-105 active:scale-95 transition"
                    >
                      <Flame className="w-5 h-5" />
                      Registrar Prenda e Continuar Bingo
                    </button>
                    {onOpenRoleta && (
                      <button
                        onClick={() => finalizeCheckOutcome(true)}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-pink-400/50 bg-pink-500/20 py-3.5 px-4 text-sm font-black text-pink-200 hover:bg-pink-500/30 active:scale-95 transition"
                      >
                        <Disc3 className="w-4 h-4" />
                        Registrar e Girar Roleta de Prendas Agora! 🎡
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ) : (
            /* STEP 3: TIEBREAKER — PEDRA MAIOR */
            <div className="space-y-4 animate-pop-in">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                    <Swords className="w-3.5 h-3.5" />
                    Desempate • Pedra Maior
                  </span>
                  <h3 className="mt-1.5 text-xl font-black text-white">
                    Quem tirar a maior pedra leva! 🎱
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    As pedras de desempate não alteram a cartela oficial do Bingo.
                  </p>
                </div>
                {!allTiebreakerDrawn && (
                  <button
                    onClick={() => setCheckStep('assign')}
                    className="rounded-xl bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10"
                  >
                    ← Voltar
                  </button>
                )}
              </div>

              {/* Contestants Cards */}
              <div className="space-y-2.5">
                {tiebreakerEntries.map(([name, ball]) => {
                  const isWinner =
                    tiebreakerWinnerEntry !== null && tiebreakerWinnerEntry[0] === name;
                  const letter = ball ? getLetterForNumber(ball, mode) : null;
                  return (
                    <div
                      key={name}
                      className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-3.5 transition ${
                        isWinner
                          ? 'border-amber-400 bg-amber-400/20 shadow-lg shadow-amber-500/20'
                          : 'border-white/15 bg-slate-950/75'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isWinner && <Crown className="w-5 h-5 text-amber-300 shrink-0 animate-bounce" />}
                        <div className="min-w-0">
                          <p className="font-black text-base text-white truncate">{name}</p>
                          <p className="text-[11px] text-slate-400">
                            {ball === null
                              ? 'Aguardando tirar a pedra...'
                              : isWinner
                              ? '🏆 Maior pedra!'
                              : 'Pedra sorteada'}
                          </p>
                        </div>
                      </div>

                      {ball === null ? (
                        <button
                          onClick={() => drawTiebreakerForPlayer(name)}
                          className="shrink-0 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-black text-slate-950 shadow hover:brightness-105 active:scale-95 transition"
                        >
                          🎱 Tirar Pedra
                        </button>
                      ) : (
                        <div
                          className={`shrink-0 flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 font-black tabular-nums animate-bingo-ball ${
                            isWinner
                              ? 'border-amber-200 bg-amber-400 text-slate-950 scale-105'
                              : 'border-white/25 bg-slate-800 text-white'
                          }`}
                        >
                          {letter && <span className="text-[10px] leading-none">{letter}</span>}
                          <span className="text-xl leading-none">{ball}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {tiebreakerWinnerEntry && (
                <div className="rounded-2xl border border-emerald-400/50 bg-emerald-500/15 p-4 text-center space-y-1 animate-pop-in">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                    👑 Vencedor(a) do Desempate
                  </p>
                  <p className="text-xl font-black text-white">
                    {tiebreakerWinnerEntry[0]} levou com a pedra {tiebreakerWinnerEntry[1]}!
                  </p>
                </div>
              )}

              {tiebreakerWinnerEntry && (
                <button
                  onClick={() =>
                    finalizeCheckOutcome(false, {
                      name: tiebreakerWinnerEntry[0],
                      tiebreakerBall: tiebreakerWinnerEntry[1] ?? undefined,
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 py-4 px-4 text-base font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition"
                >
                  <Trophy className="w-5 h-5" />
                  {isSeekingCinquina
                    ? cinquinasWon + 1 < cinquinaQuota
                      ? `Confirmar ${tiebreakerWinnerEntry[0]} e ir pra ${cinquinasWon + 2}ª Cinquina!`
                      : `Confirmar ${tiebreakerWinnerEntry[0]} e seguir p/ Cartela Cheia!`
                    : `Confirmar ${tiebreakerWinnerEntry[0]} na Cartela Cheia! 👑`}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );

  const sortedRanking = Object.values(nightRanking).sort((a, b) => {
    if (b.fullCards !== a.fullCards) return b.fullCards - a.fullCards;
    if (b.cinquinas !== a.cinquinas) return b.cinquinas - a.cinquinas;
    return a.falseAlarms - b.falseAlarms;
  });

  const topFalseAlarmer = Object.values(nightRanking)
    .filter((r) => r.falseAlarms > 0)
    .sort((a, b) => b.falseAlarms - a.falseAlarms)[0] ?? null;

  // Festive End-of-Round Celebration & Crying Players Stage (works in Normal & TV mode!)
  const renderFinaleOverlay = () => {
    if (!showFinale) return null;
    const fullCardWinner = winners.find((w) => w.stageLabel === 'Cartela Cheia') ?? winners[winners.length - 1];
    const cinquinaWinners = winners.filter((w) => w.stageLabel !== 'Cartela Cheia');
    const falseAlarmByName = new Map(
      falseAlarms.map((f) => [f.playerName.toLowerCase(), f])
    );

    // Build list of ALL other participating players (excluding the Full Card & Cinquina winners)
    const winnerNamesLower = new Set<string>(
      [
        fullCardWinner?.playerName.toLowerCase(),
        ...cinquinaWinners.map((w) => w.playerName.toLowerCase()),
      ].filter((v): v is string => Boolean(v))
    );
    const allOtherNamesSet = new Set<string>();
    const otherPlayersList: { name: string; falseAlarm?: FalseAlarmRecord }[] = [];

    for (const pName of [...players, ...falseAlarms.map((f) => f.playerName)]) {
      const key = pName.toLowerCase();
      if (winnerNamesLower.has(key) || allOtherNamesSet.has(key)) continue;
      allOtherNamesSet.add(key);
      otherPlayersList.push({
        name: pName,
        falseAlarm: falseAlarmByName.get(key),
      });
    }

    const hasAnyFalseAlarm = falseAlarms.length > 0;

    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#060A14]/95 p-3 sm:p-4 backdrop-blur-lg overflow-y-auto">
        <div className="w-full max-w-6xl rounded-[2rem] border-2 border-amber-400/60 bg-gradient-to-b from-[#161D36] via-[#0F172A] to-[#1E1433] p-4 sm:p-6 text-center space-y-5 shadow-2xl shadow-amber-500/20 my-auto animate-pop-in">
          {/* Header */}
          <div className="space-y-0.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-amber-400/20 px-4 py-0.5 text-[11px] font-black uppercase tracking-widest text-amber-200">
              🎆 FIM DA RODADA DE BINGO! 🥂
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-gold-gradient leading-tight">
              PARABÉNS AOS CAMPEÕES!
            </h2>
          </div>

          {/* Winners Row: Grand Champion (Larger) + Cinquina Winners (Slightly Smaller) side by side */}
          {(fullCardWinner || cinquinaWinners.length > 0) && (
            <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300/70 bg-gradient-to-br from-amber-500/25 via-yellow-500/15 to-emerald-500/15 px-4 py-5 sm:px-6 sm:py-6">
              <div className="flex flex-wrap items-end justify-center gap-6 sm:gap-10">
                {fullCardWinner && (
                  <div className="flex flex-col items-center">
                    <div className="relative inline-flex flex-col items-center pt-5">
                      <PlayerAvatar
                        player={findFamilyPlayer(fullCardWinner.playerName)}
                        fallbackEmoji={getAvatar(fullCardWinner.playerName)}
                        mood="celebrate"
                        size="lg"
                        variant="fullbody"
                      />
                      <span className="absolute -left-7 top-12 text-2xl sm:text-3xl animate-bounce">
                        🎉
                      </span>
                      <span className="absolute -right-7 top-12 text-2xl sm:text-3xl animate-bounce">
                        ✨
                      </span>
                    </div>
                    <p className="mt-3 text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                      🏆 Grande Campeão — {fullCardWinner.stageLabel}
                    </p>
                    <p className="text-2xl sm:text-3xl font-black text-white leading-tight">
                      {fullCardWinner.playerName}
                    </p>
                    {fullCardWinner.tiebreakerBall && (
                      <span className="mt-1 rounded-full bg-amber-400/25 px-3 py-0.5 text-xs font-bold text-amber-200">
                        ⚔️ Venceu no desempate com a pedra {fullCardWinner.tiebreakerBall}!
                      </span>
                    )}
                  </div>
                )}

                {cinquinaWinners.map((w) => (
                  <div
                    key={w.id}
                    className="flex flex-col items-center rounded-3xl border border-emerald-400/45 bg-emerald-950/40 px-4 py-3.5 shadow-lg"
                  >
                    <div className="pt-2">
                      <PlayerAvatar
                        player={findFamilyPlayer(w.playerName)}
                        fallbackEmoji={getAvatar(w.playerName)}
                        mood="celebrate"
                        size="md"
                        variant="fullbody"
                      />
                    </div>
                    <p className="mt-2.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                      🏅 {w.stageLabel}
                    </p>
                    <p className="text-lg sm:text-xl font-black text-white leading-tight">
                      {w.playerName}
                    </p>
                    <span className="text-[11px] font-semibold text-emerald-200/80">
                      {PATTERN_LABELS[w.pattern]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* All Other Players Crying — Side by Side Underneath the Winners */}
          {otherPlayersList.length > 0 && (
            <div className="rounded-3xl border border-rose-400/45 bg-rose-950/35 p-3.5 sm:p-4 space-y-3">
              <p className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
                {hasAnyFalseAlarm
                  ? '😭 Chororô da Rodada — Quem deu Alarme Falso paga Prenda! 🎡'
                  : '😭 Chororô da Rodada — Não foi dessa vez!'}
              </p>
              <div className="flex flex-nowrap items-end justify-start sm:justify-center gap-2.5 sm:gap-3 overflow-x-auto pb-1">
                {otherPlayersList.map((entry) => (
                  <div
                    key={entry.name}
                    className={`shrink-0 w-[124px] sm:w-[138px] flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 ${
                      entry.falseAlarm
                        ? 'border-rose-400/70 bg-rose-950/60 shadow-lg shadow-rose-500/15'
                        : 'border-sky-400/30 bg-slate-950/80'
                    }`}
                  >
                    <PlayerAvatar
                      player={findFamilyPlayer(entry.name)}
                      fallbackEmoji={getAvatar(entry.name)}
                      mood="cry"
                      size="sm"
                      variant="fullbody"
                      speechBubble={
                        entry.falseAlarm ? 'ALARME FALSO! 😭' : 'NÃO FOI DESSA VEZ!'
                      }
                    />
                    <div className="text-center w-full">
                      <p className="text-xs sm:text-sm font-black text-rose-100 truncate">
                        {entry.name}
                      </p>
                      {entry.falseAlarm ? (
                        <p className="text-[10px] font-bold text-rose-300 leading-tight">
                          🎡 Paga prenda!
                        </p>
                      ) : (
                        <p className="text-[10px] font-semibold text-sky-300/90 leading-tight">
                          Ficou no quase... 💧
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {hasAnyFalseAlarm && onOpenRoleta && (
                <button
                  onClick={() => {
                    sound.click();
                    setShowFinale(false);
                    setTvMode(false);
                    onOpenRoleta();
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-400 via-rose-400 to-amber-300 px-6 py-3 text-sm font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition"
                >
                  <Disc3 className="w-5 h-5" />
                  GIRAR ROLETA DE PRENDAS AGORA! 🎡
                </button>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              onClick={() => {
                fireConfetti('big');
                sound.fanfare();
              }}
              className="rounded-2xl border border-amber-400/40 bg-amber-400/15 px-4 py-3.5 text-sm font-black text-amber-200 hover:bg-amber-400/25 active:scale-95 transition"
            >
              🎆 Mais Fogos!
            </button>
            <button
              onClick={() => resetGame(mode)}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 py-3.5 px-5 text-base font-black text-slate-950 shadow-lg hover:brightness-105 active:scale-95 transition"
            >
              <RotateCcw className="w-5 h-5" />
              Iniciar Nova Rodada
            </button>
            {onBackToMenu && (
              <button
                onClick={() => {
                  sound.click();
                  setShowFinale(false);
                  setTvMode(false);
                  onBackToMenu();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-4 py-3.5 text-sm font-bold text-slate-200 hover:bg-white/10"
              >
                <Home className="w-4 h-4" />
                Menu
              </button>
            )}
          </div>

          <button
            onClick={() => setShowFinale(false)}
            className="text-xs font-bold text-slate-400 hover:text-white underline"
          >
            Fechar comemoração e ver cartela final
          </button>
        </div>
      </div>
    );
  };

  // TV / Fullscreen mode
  if (tvMode) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#070B14] text-white p-4 sm:p-7 overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🎱</span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-gold-gradient">
                  BINGO {mode} PEDRAS
                </h2>
                <span className="rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-0.5 text-xs font-extrabold text-amber-200">
                  🏆 {currentStageTitle}
                  {isSeekingCinquina ? ` (${activeRulesText})` : ''}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400">
                {drawn.length} sorteadas • {remainingCount} restantes
                {autoRunning ? ` • Automático (${autoCountdown}s)` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {fullCardWon && (
              <button
                onClick={() => {
                  sound.fanfare();
                  fireConfetti('big');
                  setShowFinale(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-400 px-4 py-3 text-sm font-black text-slate-950 shadow hover:brightness-105"
              >
                👑 Pódio Final
              </button>
            )}
            <button
              onClick={openCheckModal}
              disabled={drawn.length < 4}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-3 text-sm font-black text-slate-950 shadow hover:brightness-105 disabled:opacity-40"
            >
              <Trophy className="w-4 h-4" />
              BINGO! Conferir
            </button>
            <button
              onClick={() => {
                sound.click();
                setTvMode(false);
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-400/15 px-4 py-3 text-sm font-bold text-amber-200 hover:bg-amber-400/25"
            >
              <Minimize2 className="w-5 h-5" />
              Sair
            </button>
          </div>
        </div>

        {/* TV Mode Winners & False Alarms Strip */}
        {(winners.length > 0 || pendingPenalties.length > 0) && (
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {winners.map((w) => (
              <div
                key={w.id}
                className="inline-flex items-center gap-2 rounded-2xl border border-emerald-400/45 bg-emerald-500/20 px-3.5 py-2 text-xs sm:text-sm font-bold text-emerald-100"
              >
                <PlayerAvatar
                  player={findFamilyPlayer(w.playerName)}
                  fallbackEmoji={getAvatar(w.playerName)}
                  mood="celebrate"
                  size="xs"
                />
                <span>
                  🏆 <strong>{w.stageLabel}</strong> ({PATTERN_LABELS[w.pattern]}):{' '}
                  <strong className="text-white">{w.playerName}</strong>
                  {w.tiebreakerBall ? ` • Pedra ${w.tiebreakerBall}` : ''}
                </span>
              </div>
            ))}
            {pendingPenalties.map((f) => (
              <button
                key={f.id}
                onClick={() => {
                  sound.click();
                  if (onOpenRoleta) {
                    setTvMode(false);
                    onOpenRoleta();
                  }
                }}
                className="inline-flex items-center gap-2 rounded-2xl border border-rose-400/55 bg-rose-500/20 px-3.5 py-2 text-xs sm:text-sm font-bold text-rose-100 hover:bg-rose-500/35 transition"
              >
                <PlayerAvatar
                  player={findFamilyPlayer(f.playerName)}
                  fallbackEmoji={getAvatar(f.playerName)}
                  mood="cry"
                  size="xs"
                />
                <span>
                  Alarme falso: <strong>{f.playerName}</strong> — Ir p/ Roleta 🎡
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 flex flex-col items-center gap-4">
            {renderBallGlobe(true)}

            <div className="w-full max-w-sm space-y-2.5">
              <button
                onClick={drawNext}
                disabled={remainingCount === 0}
                className="w-full rounded-3xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 py-4.5 px-6 text-xl font-black text-slate-950 shadow-xl shadow-amber-500/25 hover:brightness-105 active:scale-95 disabled:opacity-40 transition"
              >
                {remainingCount === 0 ? 'TODAS SORTEADAS!' : 'SORTEAR PEDRA'}
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={toggleAutoDraw}
                  disabled={remainingCount === 0}
                  className={`flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border py-3 px-4 text-sm font-black transition disabled:opacity-40 ${
                    autoRunning
                      ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                      : 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                  }`}
                >
                  {autoRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {autoRunning ? `Pausar (${autoCountdown}s)` : `Auto (${autoInterval}s)`}
                </button>
                {([5, 7, 10] as AutoInterval[]).map((sec) => (
                  <button
                    key={sec}
                    onClick={() => setIntervalOption(sec)}
                    className={`rounded-2xl px-3 py-3 text-xs font-extrabold transition ${
                      autoInterval === sec
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            {lastFive.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap justify-center">
                <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                  Anteriores:
                </span>
                {lastFive.map((n) => {
                  const l = getLetterForNumber(n, mode);
                  return (
                    <span
                      key={n}
                      className="rounded-2xl border border-white/15 bg-slate-800/90 px-3 py-1.5 text-base font-extrabold text-amber-200 tabular-nums"
                    >
                      {l ? `${l}-${n}` : n}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-slate-900/70 p-4">
            {mode === 75 ? (
              <div className="space-y-2">
                {(['B', 'I', 'N', 'G', 'O'] as const).map((letter, rowIdx) => {
                  const start = rowIdx * 15 + 1;
                  return (
                    <div key={letter} className="flex items-center gap-2">
                      <div
                        className={`w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-xl bg-gradient-to-br ${BINGO_LETTERS[letter].bg} flex items-center justify-center font-black text-white text-lg sm:text-xl shadow-md`}
                      >
                        {letter}
                      </div>
                      <div className="flex-1 grid grid-cols-15 gap-1.5">
                        {Array.from({ length: 15 }, (_, i) => start + i).map((n) => {
                          const isDrawn = drawnSet.has(n);
                          const isLast = n === lastBall;
                          return (
                            <div
                              key={n}
                              className={`flex aspect-square items-center justify-center rounded-lg text-sm sm:text-base font-extrabold tabular-nums transition ${
                                isLast
                                  ? 'bg-amber-400 text-slate-950 ring-2 ring-white scale-110 z-10'
                                  : isDrawn
                                  ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                                  : 'bg-slate-800/40 text-slate-600'
                              }`}
                            >
                              {n}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-10 gap-1.5">
                {Array.from({ length: 90 }, (_, idx) => idx + 1).map((n) => {
                  const isDrawn = drawnSet.has(n);
                  const isLast = n === lastBall;
                  return (
                    <div
                      key={n}
                      className={`flex aspect-square items-center justify-center rounded-lg text-sm sm:text-base font-extrabold tabular-nums transition ${
                        isLast
                          ? 'bg-amber-400 text-slate-950 ring-2 ring-white scale-110 z-10'
                          : isDrawn
                          ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                          : 'bg-slate-800/40 text-slate-600'
                      }`}
                    >
                      {n}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {renderCheckModal()}
        {renderFinaleOverlay()}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-4 pb-12 space-y-4">
      {/* Top 3-Tab Navigation */}
      <div className="grid grid-cols-3 gap-1.5 rounded-3xl border border-white/10 bg-slate-900/90 p-1.5">
        <button
          onClick={() => {
            sound.click();
            setActiveTab('intro');
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-2xl py-2.5 px-2 text-xs sm:text-sm font-black transition ${
            activeTab === 'intro'
              ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span className="truncate">Regras</span>
        </button>

        <button
          onClick={() => {
            sound.click();
            setActiveTab('players');
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-2xl py-2.5 px-2 text-xs sm:text-sm font-black transition ${
            activeTab === 'players'
              ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          <span className="truncate">
            Jogadores{players.length > 0 ? ` (${players.length})` : ''}
          </span>
        </button>

        <button
          onClick={() => {
            sound.click();
            setActiveTab('caller');
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-2xl py-2.5 px-2 text-xs sm:text-sm font-black transition ${
            activeTab === 'caller'
              ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span className="truncate">
            Sorteador{drawn.length > 0 ? ` (${drawn.length})` : ''}
          </span>
        </button>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: VISUAL PRESENTATION & RULES (SHOW ON TV AT START!)         */}
      {/* ================================================================= */}
      {activeTab === 'intro' && (
        <div className="space-y-5 animate-pop-in">
          <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-br from-slate-900 via-[#131C31] to-amber-950/25 p-5 sm:p-6 space-y-5">
            <div className="space-y-1 text-center sm:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/15 px-3 py-1 text-xs font-extrabold text-amber-200">
                📺 Apresentação da Rodada
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-gold-gradient">
                Como Ganhar no Nosso Bingo!
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Toque nos desenhos abaixo para escolher quais tipos de <strong>Cinquina</strong> valem nesta rodada. Quem gritar Bingo errado paga prenda na Roleta! 🎡
              </p>
            </div>

            {/* Cinquina Quota Selector */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Formato da Rodada
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { val: 0 as CinquinaQuota, label: 'Só Cartela Cheia' },
                  { val: 1 as CinquinaQuota, label: '1 Cinquina + Cheia' },
                  { val: 2 as CinquinaQuota, label: '2 Cinquinas + Cheia' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    onClick={() => {
                      sound.click();
                      setState((prev) => ({
                        ...DEFAULT_BINGO_STATE,
                        ...prev,
                        cinquinaQuota: opt.val,
                      }));
                    }}
                    className={`rounded-2xl border px-3 py-3 text-xs sm:text-sm font-black transition ${
                      cinquinaQuota === opt.val
                        ? 'border-amber-400 bg-amber-400/20 text-amber-200 shadow'
                        : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Illustrated Pattern Cards */}
            {cinquinaQuota > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-200">
                    Padrões de Cinquina (toque para ativar/desativar)
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {ALL_CINQUINA_RULES.map((rule) => {
                    const active = cinquinaRules.includes(rule);
                    return (
                      <BingoPatternCard
                        key={rule}
                        pattern={rule}
                        selected={active}
                        badgeText={active ? 'VALE' : 'OFF'}
                        onClick={() => toggleCinquinaRule(rule)}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Full Card Final Stage Illustration */}
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-200">
                Grande Prêmio Final
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <BingoPatternCard pattern="full-card" selected badgeText="FINAL" />
                <div className="rounded-3xl border border-rose-400/30 bg-rose-500/10 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-rose-300">
                    <Flame className="w-5 h-5 shrink-0" />
                    <h3 className="text-base font-black text-white">Regra da Prenda! 🎡</h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Gritou <strong>BINGO!</strong> e alguma pedra ainda não tinha saído? É <strong>Alarme Falso</strong> — o nome vai direto para a lista de prendas da Roleta!
                  </p>
                  <p className="text-xs text-amber-200/90 font-semibold">
                    ⭐ O espaço central (★) é sempre livre!
                  </p>
                  <p className="text-xs text-sky-200/90 font-semibold">
                    ⚔️ Empatou? Se 2+ pessoas baterem juntas, o app sorteia a <strong>Pedra Maior</strong> na hora!
                  </p>
                </div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={() => {
                  sound.click();
                  setActiveTab('players');
                }}
                className="sm:w-auto inline-flex items-center justify-center gap-2 rounded-3xl border border-white/15 bg-white/5 px-6 py-4 text-sm font-black text-white hover:bg-white/10 transition"
              >
                <Users className="w-5 h-5 text-amber-300" />
                Jogadores ({players.length})
              </button>
              <button
                onClick={() => {
                  sound.click();
                  setActiveTab('caller');
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 py-4.5 px-6 text-lg font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 transition"
              >
                <span>IR PARA O SORTEIO</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: PARTICIPATING PLAYERS & NIGHT RANKING                      */}
      {/* ================================================================= */}
      {activeTab === 'players' && (
        <div className="space-y-4 animate-pop-in">
          {/* Overall Night Ranking Card */}
          <div className="rounded-3xl border border-amber-400/35 bg-gradient-to-br from-amber-500/15 via-slate-900/90 to-indigo-950/40 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-300" />
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-gold-gradient">
                    Ranking Geral da Noite
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Acumula todas as rodadas (não zera ao iniciar nova partida!)
                  </p>
                </div>
              </div>
              {sortedRanking.length > 0 && (
                confirmClearRanking ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        sound.click();
                        setNightRanking({});
                        setConfirmClearRanking(false);
                      }}
                      className="rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-black text-white"
                    >
                      Confirmar zerar
                    </button>
                    <button
                      onClick={() => setConfirmClearRanking(false)}
                      className="rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-bold text-slate-300"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      sound.click();
                      setConfirmClearRanking(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-400 hover:text-rose-300"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Zerar Ranking
                  </button>
                )
              )}
            </div>

            {sortedRanking.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-white/15 bg-slate-950/40 p-4 text-center text-xs text-slate-400">
                Ainda não houve vencedores ou alarmes falsos registrados nesta noite. Jogue a primeira rodada para inaugurar o pódio! 🏆
              </p>
            ) : (
              <div className="space-y-2">
                {sortedRanking.map((r, idx) => {
                  const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}º`;
                  return (
                    <div
                      key={r.name}
                      className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 ${
                        idx === 0
                          ? 'border-amber-400/50 bg-amber-400/15'
                          : 'border-white/10 bg-slate-950/70'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 text-center text-lg font-black shrink-0">{medal}</span>
                        <PlayerAvatar
                          player={findFamilyPlayer(r.name)}
                          fallbackEmoji={getAvatar(r.name)}
                          size="xs"
                          variant="circle"
                          mood="normal"
                        />
                        <span className="font-black text-white text-sm sm:text-base truncate">
                          {r.name}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0 text-[11px] font-black">
                        {r.fullCards > 0 && (
                          <span className="rounded-full bg-amber-400/25 border border-amber-300/40 px-2.5 py-0.5 text-amber-200">
                            👑 {r.fullCards} Cheia{r.fullCards > 1 ? 's' : ''}
                          </span>
                        )}
                        {r.cinquinas > 0 && (
                          <span className="rounded-full bg-emerald-500/20 border border-emerald-400/35 px-2.5 py-0.5 text-emerald-200">
                            🏆 {r.cinquinas} Cinq.
                          </span>
                        )}
                        {r.falseAlarms > 0 && (
                          <span className="rounded-full bg-rose-500/20 border border-rose-400/35 px-2.5 py-0.5 text-rose-200">
                            😭 {r.falseAlarms}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}

                {topFalseAlarmer && (
                  <div className="pt-1 flex items-center justify-center gap-2 text-xs font-bold text-rose-300">
                    <span>😭 Campeão(ã) do Alarme Falso da Noite:</span>
                    <strong className="text-white">
                      {topFalseAlarmer.name} ({topFalseAlarmer.falseAlarms}x)
                    </strong>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="rounded-3xl border border-amber-400/25 bg-slate-900/85 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-xl font-black text-white">Jogadores Participantes</h2>
                <p className="text-xs sm:text-sm text-slate-400">
                  Cadastre quem está jogando para marcar rapidamente os ganhadores e quem pagará prenda!
                </p>
              </div>
              {onOpenFamilyPlayers && (
                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    onOpenFamilyPlayers();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-amber-400/40 bg-amber-400/15 px-3.5 py-2 text-xs font-black text-amber-200 hover:bg-amber-400/25 transition"
                >
                  📸 Foto / Bonequinho
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newPlayerInput}
                onChange={(e) => setNewPlayerInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addPlayersFromText()}
                placeholder="Ex: Isis, Tia Maria, Vovô João..."
                className="flex-1 rounded-2xl border border-amber-400/35 bg-slate-950/85 px-4 py-3 text-sm font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <button
                onClick={addPlayersFromText}
                disabled={!newPlayerInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-400 px-4 py-3 text-sm font-black text-slate-950 hover:bg-amber-300 disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>

            {players.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-slate-950/40 p-6 text-center text-sm text-slate-400">
                Nenhum jogador adicionado ainda. Você pode digitar vários nomes separados por vírgula!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {players.map((p) => {
                  const pWins = winners.filter((w) => w.playerName === p).length;
                  const pFails = falseAlarms.filter((f) => f.playerName === p && !f.paid).length;
                  return (
                      <div
                        key={p}
                        className="rounded-2xl border border-white/10 bg-slate-950/65 px-4 py-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                sound.click();
                                if (findFamilyPlayer(p) && onOpenFamilyPlayers) {
                                  onOpenFamilyPlayers();
                                } else {
                                  setEditingAvatarPlayer(editingAvatarPlayer === p ? null : p);
                                }
                              }}
                              title="Toque para trocar o avatar"
                              className="shrink-0 active:scale-95 transition"
                            >
                              <PlayerAvatar
                                player={findFamilyPlayer(p)}
                                fallbackEmoji={getAvatar(p)}
                                size="sm"
                                mood="normal"
                              />
                            </button>
                            <div className="min-w-0">
                              <p className="font-extrabold text-white truncate">{p}</p>
                              <div className="flex flex-wrap gap-1.5 mt-0.5">
                                {pWins > 0 && (
                                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                                    🏆 {pWins} Bingo{pWins > 1 ? 's' : ''}
                                  </span>
                                )}
                                {pFails > 0 && (
                                  <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-black text-rose-300">
                                    😭 {pFails} Prenda{pFails > 1 ? 's' : ''}
                                  </span>
                                )}
                                {pWins === 0 && pFails === 0 && (
                                  <span className="text-[11px] text-slate-500">
                                    Toque no avatar para trocar
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => removePlayer(p)}
                            aria-label={`Remover ${p}`}
                            className="p-2 rounded-xl text-slate-500 hover:bg-rose-500/15 hover:text-rose-300"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {editingAvatarPlayer === p && (
                          <div className="grid grid-cols-10 gap-1 pt-2 border-t border-white/10 animate-pop-in">
                            {AVATAR_OPTIONS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => setPlayerAvatar(p, emoji)}
                                className={`flex h-8 w-8 items-center justify-center rounded-lg text-lg transition hover:bg-white/15 ${
                                  getAvatar(p) === emoji ? 'bg-amber-400/30 ring-1 ring-amber-300' : ''
                                }`}
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* False Alarms / Penalties List */}
          {falseAlarms.length > 0 && (
            <div className="rounded-3xl border border-rose-400/35 bg-rose-950/25 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-rose-200">
                  <Flame className="w-5 h-5 text-rose-400" />
                  <h3 className="text-base font-black">
                    Fila da Prenda ({pendingPenalties.length} pendente{pendingPenalties.length === 1 ? '' : 's'})
                  </h3>
                </div>
                {onOpenRoleta && (
                  <button
                    onClick={() => {
                      sound.click();
                      onOpenRoleta();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-amber-300 to-pink-300 px-3.5 py-2 text-xs font-black text-slate-950 hover:brightness-105"
                  >
                    <Disc3 className="w-4 h-4" />
                    Abrir Roleta de Prendas 🎡
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {falseAlarms.map((f) => (
                  <div
                    key={f.id}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm ${
                      f.paid
                        ? 'border-white/10 bg-slate-900/50 opacity-55 line-through'
                        : 'border-rose-400/30 bg-slate-950/75'
                    }`}
                  >
                    <div>
                      <p className="font-black text-white">
                        {f.playerName}{' '}
                        <span className="text-xs font-semibold text-rose-300">
                          ({PATTERN_LABELS[f.pattern]})
                        </span>
                      </p>
                      <p className="text-xs text-slate-400">
                        Faltou sair: {f.missingNumbers.join(', ')}
                      </p>
                    </div>
                    <button
                      onClick={() => togglePenaltyPaid(f.id)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
                        f.paid
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-white/10 text-amber-200 hover:bg-emerald-500/20 hover:text-emerald-200'
                      }`}
                    >
                      {f.paid ? '✓ Pagou' : 'Marcar paga'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={() => {
              sound.click();
              setActiveTab('caller');
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-amber-400 to-yellow-500 py-4.5 text-lg font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 transition"
          >
            Ir para o Sorteador 🎱
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: CALLER (GLOBE, AUTO-DRAW, CONFERENCE BOARD)                */}
      {/* ================================================================= */}
      {activeTab === 'caller' && (
        <div className="space-y-4">
          {/* Mode & Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-2xl border border-white/10 bg-slate-900/90 p-1">
              {([75, 90] as BingoMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => changeMode(m)}
                  className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition ${
                    mode === m
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m} Pedras
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  sound.click();
                  setShowVoicePanel((s) => !s);
                }}
                aria-label="Configurar voz do chamador"
                className={`inline-flex items-center gap-1.5 rounded-2xl border px-3 py-2 text-xs sm:text-sm font-bold transition ${
                  voiceEnabled
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>
                  {!voiceEnabled
                    ? 'Voz Off'
                    : voiceGender === 'male'
                    ? '👨 Voz'
                    : voiceGender === 'female'
                    ? '👩 Voz'
                    : '🎙️ Voz'}
                </span>
              </button>

              <button
                onClick={() => {
                  sound.click();
                  setTvMode(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-amber-400/35 bg-amber-400/10 px-3 py-2 text-xs sm:text-sm font-bold text-amber-200 hover:bg-amber-400/20 transition"
              >
                <Maximize2 className="w-4 h-4" />
                <span>Modo TV</span>
              </button>
            </div>
          </div>

          {/* Voice Settings Panel */}
          {showVoicePanel && (
            <div className="rounded-3xl border border-emerald-400/30 bg-slate-900/95 p-4 space-y-3 animate-pop-in">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                  🎙️ Voz do Chamador (PT-BR)
                </span>
                <button
                  onClick={() => {
                    sound.click();
                    setState((prev) => ({
                      ...DEFAULT_BINGO_STATE,
                      ...prev,
                      voiceEnabled: !prev.voiceEnabled,
                    }));
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
                    voiceEnabled
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {voiceEnabled ? 'Ligada' : 'Desligada'}
                </button>
              </div>

              {voiceEnabled && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'male', label: '👨 Homem' },
                        { id: 'female', label: '👩 Mulher' },
                        { id: 'auto', label: '🎙️ Padrão' },
                      ] as { id: VoiceGender; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          sound.click();
                          setState((prev) => ({
                            ...DEFAULT_BINGO_STATE,
                            ...prev,
                            voiceGender: opt.id,
                            voiceURI: '',
                          }));
                          speakBall(12, mode, opt.id, '');
                        }}
                        className={`rounded-2xl border py-2.5 px-2 text-xs sm:text-sm font-black transition ${
                          voiceGender === opt.id && !voiceURI
                            ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                            : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {ptVoices.length > 0 && (
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-slate-400">
                        Ou escolha uma voz específica do aparelho ({ptVoices.length} disponíveis):
                      </label>
                      <div className="flex gap-2">
                        <select
                          value={voiceURI}
                          onChange={(e) => {
                            const uri = e.target.value;
                            setState((prev) => ({
                              ...DEFAULT_BINGO_STATE,
                              ...prev,
                              voiceURI: uri,
                            }));
                            speakBall(12, mode, voiceGender, uri);
                          }}
                          className="flex-1 rounded-2xl border border-white/15 bg-slate-950 px-3 py-2.5 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                        >
                          <option value="">Automático ({voiceGender === 'male' ? 'Homem' : voiceGender === 'female' ? 'Mulher' : 'Padrão'})</option>
                          {ptVoices.map((v) => (
                            <option key={v.voiceURI} value={v.voiceURI}>
                              {v.name} ({v.lang})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => speakBall(12, mode, voiceGender, voiceURI)}
                          className="shrink-0 rounded-2xl bg-amber-400 px-3.5 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-300"
                        >
                          🔊 Testar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Round Goal Banner (Cinquina / Cartela Cheia) */}
          <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-r from-amber-500/15 via-slate-900/90 to-emerald-500/10 px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="text-sm sm:text-base font-black text-amber-200">
                  {currentStageTitle}
                </span>
              </div>
              {isSeekingCinquina && (
                <p className="text-xs text-slate-300">
                  Vale: <strong className="text-white">{activeRulesText}</strong>
                </p>
              )}
            </div>

            <button
              onClick={openCheckModal}
              disabled={drawn.length < 4}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2.5 text-xs sm:text-sm font-black text-slate-950 shadow-md shadow-emerald-500/20 hover:brightness-105 active:scale-95 disabled:opacity-40 transition"
            >
              <Trophy className="w-4 h-4" />
              BINGO! Conferir
            </button>
          </div>

          {/* Confirmed Winners & Pending Penalties Strip */}
          {(winners.length > 0 || pendingPenalties.length > 0) && (
            <div className="flex flex-wrap gap-2">
              {winners.map((w) => (
                <div
                  key={w.id}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200"
                >
                  <span className="text-base">{getAvatar(w.playerName)}</span>
                  <span>
                    🏆 <strong>{w.stageLabel}</strong> ({PATTERN_LABELS[w.pattern]}): {w.playerName}
                    {w.tiebreakerBall ? ` • Pedra ${w.tiebreakerBall}` : ''}
                  </span>
                </div>
              ))}
              {pendingPenalties.map((f) => (
                <button
                  key={f.id}
                  onClick={() => {
                    sound.click();
                    if (onOpenRoleta) onOpenRoleta();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-rose-400/45 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25 transition"
                >
                  <span className="text-base">{getAvatar(f.playerName)}</span>
                  <span>
                    😭 Prenda: <strong>{f.playerName}</strong> ({PATTERN_LABELS[f.pattern]}) 🎡
                  </span>
                </button>
              ))}
              {fullCardWon && (
                <button
                  onClick={() => {
                    sound.fanfare();
                    fireConfetti('big');
                    setShowFinale(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950 shadow hover:bg-amber-300"
                >
                  👑 Ver Pódio Final
                </button>
              )}
            </div>
          )}

          {/* Main Stage */}
          <div className="rounded-3xl border border-amber-400/25 bg-gradient-to-b from-slate-900/90 to-[#11192E]/90 p-5 sm:p-6 flex flex-col items-center gap-5 shadow-xl">
            <div className="flex items-center justify-between w-full text-xs sm:text-sm font-semibold text-slate-400">
              <span>
                Sorteadas: <strong className="text-amber-300">{drawn.length}</strong> / {mode}
              </span>
              <span>
                Restantes: <strong className="text-white">{remainingCount}</strong>
              </span>
            </div>

            {renderBallGlobe(false)}

            <button
              onClick={drawNext}
              disabled={remainingCount === 0}
              className="w-full max-w-md rounded-3xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 py-4.5 px-6 text-xl font-black text-slate-950 shadow-lg shadow-amber-500/25 hover:brightness-105 active:scale-[0.98] disabled:opacity-40 transition"
            >
              {remainingCount === 0 ? '🎉 TODAS AS PEDRAS SORTEADAS!' : 'SORTEAR PRÓXIMA PEDRA'}
            </button>

            {/* Auto-Draw Bar */}
            <div className="w-full max-w-md rounded-2xl border border-sky-400/25 bg-slate-950/65 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={toggleAutoDraw}
                  disabled={remainingCount === 0}
                  className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-4 text-sm font-black transition disabled:opacity-40 ${
                    autoRunning
                      ? 'bg-rose-500 text-white shadow shadow-rose-500/30'
                      : 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                  }`}
                >
                  {autoRunning ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4 fill-current" />
                  )}
                  {autoRunning ? `Pausar Auto (${autoCountdown}s)` : 'Sorteio Automático'}
                </button>

                <div className="flex items-center gap-1">
                  {([5, 7, 10] as AutoInterval[]).map((sec) => (
                    <button
                      key={sec}
                      onClick={() => setIntervalOption(sec)}
                      className={`rounded-xl px-3 py-2.5 text-xs font-extrabold transition ${
                        autoInterval === sec
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>

              {autoRunning && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-amber-300 transition-all duration-1000 linear"
                    style={{ width: `${(autoCountdown / autoInterval) * 100}%` }}
                  />
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-3 w-full max-w-md">
              <button
                onClick={undoLast}
                disabled={drawn.length === 0}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 py-3 px-4 text-sm font-bold text-slate-200 hover:bg-white/10 disabled:opacity-35 active:scale-95 transition"
              >
                <Undo2 className="w-4 h-4" />
                Desfazer última
              </button>
              <button
                onClick={() => {
                  sound.click();
                  setAutoRunning(false);
                  setConfirmReset(true);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/10 py-3 px-4 text-sm font-bold text-rose-200 hover:bg-rose-500/20 active:scale-95 transition"
              >
                <RotateCcw className="w-4 h-4" />
                Reiniciar jogo
              </button>
            </div>

            {/* Last 5 balls */}
            <div className="w-full pt-2 border-t border-white/10">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 text-center">
                Últimas 5 pedras
              </p>
              {lastFive.length === 0 ? (
                <p className="text-center text-xs text-slate-500">
                  As pedras anteriores aparecerão aqui conforme o sorteio avançar.
                </p>
              ) : (
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  {lastFive.map((n, idx) => {
                    const l = getLetterForNumber(n, mode);
                    return (
                      <span
                        key={`${n}-${idx}`}
                        className="rounded-2xl border border-amber-400/30 bg-slate-800/90 px-3.5 py-2 text-base font-extrabold text-amber-200 tabular-nums"
                      >
                        {l ? `${l}-${n}` : n}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Full Conference Board */}
          <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-4 sm:p-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-amber-200 mb-3">
              Cartela de Conferência ({mode} pedras)
            </h3>

            {mode === 75 ? (
              <div className="space-y-2.5">
                {(['B', 'I', 'N', 'G', 'O'] as const).map((letter, rowIdx) => {
                  const start = rowIdx * 15 + 1;
                  return (
                    <div key={letter} className="flex items-center gap-2">
                      <div
                        className={`w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br ${BINGO_LETTERS[letter].bg} flex items-center justify-center font-black text-white text-base shadow`}
                      >
                        {letter}
                      </div>
                      <div className="flex-1 grid grid-cols-5 sm:grid-cols-15 gap-1.5">
                        {Array.from({ length: 15 }, (_, i) => start + i).map((n) => {
                          const isDrawn = drawnSet.has(n);
                          const isLast = n === lastBall;
                          return (
                            <div
                              key={n}
                              className={`flex h-9 items-center justify-center rounded-lg text-xs sm:text-sm font-extrabold tabular-nums transition ${
                                isLast
                                  ? 'bg-amber-400 text-slate-950 ring-2 ring-white scale-105'
                                  : isDrawn
                                  ? 'bg-amber-500/25 text-amber-200 border border-amber-400/45'
                                  : 'bg-slate-800/50 text-slate-500'
                              }`}
                            >
                              {n}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-9 sm:grid-cols-10 gap-1.5">
                {Array.from({ length: 90 }, (_, i) => i + 1).map((n) => {
                  const isDrawn = drawnSet.has(n);
                  const isLast = n === lastBall;
                  return (
                    <div
                      key={n}
                      className={`flex h-10 items-center justify-center rounded-lg text-xs sm:text-sm font-extrabold tabular-nums transition ${
                        isLast
                          ? 'bg-amber-400 text-slate-950 ring-2 ring-white scale-105'
                          : isDrawn
                          ? 'bg-amber-500/25 text-amber-200 border border-amber-400/45'
                          : 'bg-slate-800/50 text-slate-500'
                      }`}
                    >
                      {n}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bingo Verification Modal */}
      {renderCheckModal()}

      {/* Festive Finale Celebration Overlay */}
      {renderFinaleOverlay()}

      {/* Confirmation Modal */}
      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-amber-400/30 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-amber-300">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-extrabold text-white">Reiniciar o Bingo?</h3>
            </div>
            <p className="text-sm text-slate-300">
              Todas as {drawn.length} pedras sorteadas, ganhadores e prendas desta rodada serão apagados (os jogadores cadastrados são mantidos).
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                onClick={() => setConfirmReset(false)}
                className="flex-1 rounded-2xl border border-white/15 bg-white/5 py-3 text-sm font-bold text-slate-200 hover:bg-white/10"
              >
                Cancelar
              </button>
              <button
                onClick={() => resetGame(mode === 75 ? 75 : 90)}
                className="flex-1 rounded-2xl bg-rose-500 py-3 text-sm font-bold text-white hover:bg-rose-400"
              >
                Sim, reiniciar
              </button>
            </div>
            {drawn.length > 0 && (
              <button
                onClick={() => resetGame(mode === 75 ? 90 : 75)}
                className="w-full rounded-2xl border border-amber-400/30 bg-amber-400/10 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-400/20"
              >
                Reiniciar e trocar para {mode === 75 ? '90' : '75'} pedras
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
