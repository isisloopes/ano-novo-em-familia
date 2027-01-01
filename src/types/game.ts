export type GameId =
  | 'hub'
  | 'jogadores'
  | 'estudio-avatares'
  | 'bingo'
  | 'mimica'
  | 'amigo-secreto'
  | 'stop'
  | 'quem-sou-eu'
  | 'impostor'
  | 'roleta'
  | 'cinco-segundos'
  | 'batata-quente'
  | 'eu-nunca'
  | 'duvido';

export interface GameMeta {
  id: Exclude<GameId, 'hub'>;
  title: string;
  subtitle: string;
  badge: string;
  emoji: string;
  accentFrom: string;
  accentTo: string;
  borderGlow: string;
  iconBg: string;
}

export const GAMES: GameMeta[] = [
  {
    id: 'bingo',
    title: 'Chamador de Bingo',
    subtitle: '75 ou 90 pedras, globo animado, voz em PT-BR e modo TV',
    badge: 'Clássico',
    emoji: '🎱',
    accentFrom: 'from-amber-500/20',
    accentTo: 'to-yellow-600/10',
    borderGlow: 'border-amber-400/35 hover:border-amber-300/70',
    iconBg: 'bg-amber-500/20 text-amber-300',
  },
  {
    id: 'amigo-secreto',
    title: 'Amigo Secreto',
    subtitle: 'Pares engraçados "Eu sou...", cartões 3D e PDF pra imprimir',
    badge: 'Destaque',
    emoji: '🎁',
    accentFrom: 'from-rose-500/20',
    accentTo: 'to-amber-500/10',
    borderGlow: 'border-rose-400/35 hover:border-rose-300/70',
    iconBg: 'bg-rose-500/20 text-rose-300',
  },
  {
    id: 'mimica',
    title: 'Mímica',
    subtitle: '180+ palavras em 6 categorias, timer e placar de times',
    badge: 'Times',
    emoji: '🎭',
    accentFrom: 'from-violet-500/20',
    accentTo: 'to-fuchsia-500/10',
    borderGlow: 'border-violet-400/35 hover:border-violet-300/70',
    iconBg: 'bg-violet-500/20 text-violet-300',
  },
  {
    id: 'stop',
    title: 'Stop / Adedonha',
    subtitle: 'Sorteio de letras sem repetir, timer e lista de temas',
    badge: 'Rápido',
    emoji: '✋',
    accentFrom: 'from-sky-500/20',
    accentTo: 'to-cyan-500/10',
    borderGlow: 'border-sky-400/35 hover:border-sky-300/70',
    iconBg: 'bg-sky-500/20 text-sky-300',
  },
  {
    id: 'quem-sou-eu',
    title: 'Quem Sou Eu?',
    subtitle: 'Coloque o celular na testa e tente adivinhar com a família',
    badge: 'Na Testa',
    emoji: '🤯',
    accentFrom: 'from-emerald-500/20',
    accentTo: 'to-teal-500/10',
    borderGlow: 'border-emerald-400/35 hover:border-emerald-300/70',
    iconBg: 'bg-emerald-500/20 text-emerald-300',
  },
  {
    id: 'impostor',
    title: 'Jogo do Impostor',
    subtitle: 'Descubra quem é o espião antes que o tempo acabe',
    badge: 'Mistério',
    emoji: '🕵️',
    accentFrom: 'from-red-500/20',
    accentTo: 'to-orange-500/10',
    borderGlow: 'border-red-400/35 hover:border-red-300/70',
    iconBg: 'bg-red-500/20 text-red-300',
  },
  {
    id: 'roleta',
    title: 'Roleta de Prendas',
    subtitle: 'Gire para sortear desafios leves ou nomes da família',
    badge: 'Sorteio',
    emoji: '🎡',
    accentFrom: 'from-pink-500/20',
    accentTo: 'to-purple-500/10',
    borderGlow: 'border-pink-400/35 hover:border-pink-300/70',
    iconBg: 'bg-pink-500/20 text-pink-300',
  },
  {
    id: 'cinco-segundos',
    title: '5 Segundos',
    subtitle: 'Cite 3 coisas antes da buzina! 65+ perguntas hilárias',
    badge: 'Adrenalina',
    emoji: '⏱️',
    accentFrom: 'from-orange-500/20',
    accentTo: 'to-amber-500/10',
    borderGlow: 'border-orange-400/35 hover:border-orange-300/70',
    iconBg: 'bg-orange-500/20 text-orange-300',
  },
  {
    id: 'batata-quente',
    title: 'Batata Quente',
    subtitle: 'Passe o celular rápido antes do timer secreto explodir!',
    badge: 'Tensão',
    emoji: '💣',
    accentFrom: 'from-yellow-500/20',
    accentTo: 'to-red-500/10',
    borderGlow: 'border-yellow-400/35 hover:border-yellow-300/70',
    iconBg: 'bg-yellow-500/20 text-yellow-300',
  },
  {
    id: 'eu-nunca',
    title: 'Eu Nunca / V ou D',
    subtitle: 'Cartas leves e divertidas versão 100% família',
    badge: 'Roda',
    emoji: '🃏',
    accentFrom: 'from-indigo-500/20',
    accentTo: 'to-blue-500/10',
    borderGlow: 'border-indigo-400/35 hover:border-indigo-300/70',
    iconBg: 'bg-indigo-500/20 text-indigo-300',
  },
  {
    id: 'duvido',
    title: 'Duvido!',
    subtitle: 'Leilão de apostas e desafios: dê lances até alguém gritar DUVIDO!',
    badge: 'Novo',
    emoji: '🤨',
    accentFrom: 'from-fuchsia-500/20',
    accentTo: 'to-amber-500/10',
    borderGlow: 'border-fuchsia-400/40 hover:border-fuchsia-300/75',
    iconBg: 'bg-fuchsia-500/20 text-fuchsia-300',
  },
];
