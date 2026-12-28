export type PlayerGender = 'F' | 'M' | 'O';
export type HairStyle = 'short' | 'long' | 'curly' | 'bun' | 'spiky' | 'bald';
export type NoseStyle = 'dot' | 'upturned' | 'round' | 'thin';
export type EarStyle = 'small' | 'normal' | 'large' | 'earring';
export type MouthStyle = 'open' | 'smirk' | 'laugh';

export interface CartoonConfig {
  skinColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  shirtColor: string;
  hasGlasses: boolean;
  hasBeard: boolean;
  noseStyle?: NoseStyle;
  earStyle?: EarStyle;
  mouthStyle?: MouthStyle;
}

export interface FamilyPlayer {
  id: string;
  name: string;
  nickname?: string;
  gender: PlayerGender;
  avatarType: 'photo' | 'cartoon';
  // IndexedDB media IDs + mimeTypes (supports photos, GIFs, MP4 & WebM videos!)
  photoMediaId?: string;
  photoMime?: string;
  celebrateMediaId?: string;
  celebrateMime?: string;
  cryMediaId?: string;
  cryMime?: string;
  // Legacy localStorage data URLs kept for backwards compatibility
  photoDataUrl?: string;
  celebratePhotoDataUrl?: string;
  cryPhotoDataUrl?: string;
  cartoon: CartoonConfig;
}

export const FAMILY_PLAYERS_STORAGE_KEY = 'anf_family_players_v1';

export const SKIN_TONES = [
  '#FDE2C8',
  '#F3C69F',
  '#D99B6C',
  '#B67448',
  '#8D5524',
  '#5C3317',
];

export const HAIR_COLORS = [
  '#1E1B18',
  '#4A2E1B',
  '#8B5A2B',
  '#D4A044',
  '#B83A2D',
  '#CBD5E1',
  '#EC4899',
];

export const SHIRT_COLORS = [
  '#EAB308',
  '#F43F5E',
  '#38BDF8',
  '#10B981',
  '#8B5CF6',
  '#F97316',
  '#F8FAFC',
];

export function defaultCartoonForGender(gender: PlayerGender): CartoonConfig {
  if (gender === 'F') {
    return {
      skinColor: '#F3C69F',
      hairStyle: 'long',
      hairColor: '#4A2E1B',
      shirtColor: '#F43F5E',
      hasGlasses: false,
      hasBeard: false,
      noseStyle: 'upturned',
      earStyle: 'earring',
      mouthStyle: 'open',
    };
  }
  if (gender === 'M') {
    return {
      skinColor: '#D99B6C',
      hairStyle: 'short',
      hairColor: '#1E1B18',
      shirtColor: '#38BDF8',
      hasGlasses: false,
      hasBeard: false,
      noseStyle: 'round',
      earStyle: 'normal',
      mouthStyle: 'open',
    };
  }
  return {
    skinColor: '#F3C69F',
    hairStyle: 'curly',
    hairColor: '#4A2E1B',
    shirtColor: '#8B5CF6',
    hasGlasses: false,
    hasBeard: false,
    noseStyle: 'dot',
    earStyle: 'normal',
    mouthStyle: 'laugh',
  };
}

export function loadFamilyPlayers(): FamilyPlayer[] {
  try {
    const raw = window.localStorage.getItem(FAMILY_PLAYERS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as FamilyPlayer[]) : [];
  } catch {
    return [];
  }
}

export function hasAnyPlayerMedia(p?: FamilyPlayer | null): boolean {
  if (!p) return false;
  return Boolean(
    p.photoMediaId ||
      p.celebrateMediaId ||
      p.cryMediaId ||
      p.photoDataUrl ||
      p.celebratePhotoDataUrl ||
      p.cryPhotoDataUrl
  );
}
