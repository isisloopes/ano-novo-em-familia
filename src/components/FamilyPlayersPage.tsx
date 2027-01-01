import React, { useState, useRef } from 'react';
import {
  Camera,
  Image as ImageIcon,
  Plus,
  Trash2,
  Edit3,
  Check,
  Sparkles,
  UserPlus,
  X,
  Film,
  Trophy,
} from 'lucide-react';
import {
  FamilyPlayer,
  PlayerGender,
  HairStyle,
  NoseStyle,
  EarStyle,
  MouthStyle,
  CartoonConfig,
  FAMILY_PLAYERS_STORAGE_KEY,
  SKIN_TONES,
  HAIR_COLORS,
  SHIRT_COLORS,
  defaultCartoonForGender,
  hasAnyPlayerMedia,
} from '../types/player';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { PlayerAvatar, AvatarMood } from './PlayerAvatar';
import { VictoryPreviewModal } from './VictoryPreviewModal';
import {
  prepareMediaBlob,
  saveMediaBlob,
  deleteMediaBlob,
  isVideoMime,
} from '../utils/mediaStore';
import { sound } from '../utils/sound';
import { fireConfetti } from '../utils/confetti';

const HAIR_STYLE_LABELS: { id: HairStyle; label: string }[] = [
  { id: 'short', label: 'Curto' },
  { id: 'long', label: 'Longo' },
  { id: 'curly', label: 'Cacheado' },
  { id: 'bun', label: 'Coque' },
  { id: 'spiky', label: 'Topete' },
  { id: 'bald', label: 'Careca' },
];

const NOSE_STYLE_LABELS: { id: NoseStyle; label: string }[] = [
  { id: 'dot', label: 'Pontinho' },
  { id: 'upturned', label: 'Arrebitado' },
  { id: 'round', label: 'Arredondado' },
  { id: 'thin', label: 'Fino' },
];

const EAR_STYLE_LABELS: { id: EarStyle; label: string }[] = [
  { id: 'small', label: 'Pequena' },
  { id: 'normal', label: 'Normal' },
  { id: 'large', label: 'Grande' },
  { id: 'earring', label: 'Com brinco' },
];

const MOUTH_STYLE_LABELS: { id: MouthStyle; label: string }[] = [
  { id: 'open', label: 'Sorriso' },
  { id: 'smirk', label: 'De lado' },
  { id: 'laugh', label: 'Risada' },
];

const MEDIA_ACCEPT = 'image/*,video/mp4,video/webm,.mp4,.webm';

interface FamilyPlayersPageProps {
  onOpenStudio?: () => void;
}

export const FamilyPlayersPage: React.FC<FamilyPlayersPageProps> = ({ onOpenStudio }) => {
  const [players, setPlayers] = useLocalStorage<FamilyPlayer[]>(
    FAMILY_PLAYERS_STORAGE_KEY,
    []
  );

  // Editor form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [gender, setGender] = useState<PlayerGender>('F');
  const [avatarType, setAvatarType] = useState<'photo' | 'cartoon'>('cartoon');

  // IndexedDB media references
  const [photoMediaId, setPhotoMediaId] = useState<string | undefined>(undefined);
  const [photoMime, setPhotoMime] = useState<string | undefined>(undefined);
  const [celebrateMediaId, setCelebrateMediaId] = useState<string | undefined>(undefined);
  const [celebrateMime, setCelebrateMime] = useState<string | undefined>(undefined);
  const [cryMediaId, setCryMediaId] = useState<string | undefined>(undefined);
  const [cryMime, setCryMime] = useState<string | undefined>(undefined);

  // Legacy data URLs (preserved when editing old players)
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [celebratePhotoDataUrl, setCelebratePhotoDataUrl] = useState<string | undefined>(undefined);
  const [cryPhotoDataUrl, setCryPhotoDataUrl] = useState<string | undefined>(undefined);

  const [cartoon, setCartoon] = useState<CartoonConfig>(() => defaultCartoonForGender('F'));
  const [previewMood, setPreviewMood] = useState<AvatarMood>('normal');
  const [uploadingSlot, setUploadingSlot] = useState<'normal' | 'celebrate' | 'cry' | null>(null);
  const [victoryPreviewWinnerId, setVictoryPreviewWinnerId] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const celebrateInputRef = useRef<HTMLInputElement | null>(null);
  const cryInputRef = useRef<HTMLInputElement | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setNickname('');
    setGender('F');
    setAvatarType('cartoon');
    setPhotoMediaId(undefined);
    setPhotoMime(undefined);
    setCelebrateMediaId(undefined);
    setCelebrateMime(undefined);
    setCryMediaId(undefined);
    setCryMime(undefined);
    setPhotoDataUrl(undefined);
    setCelebratePhotoDataUrl(undefined);
    setCryPhotoDataUrl(undefined);
    setCartoon(defaultCartoonForGender('F'));
    setPreviewMood('normal');
  };

  const handleGenderChange = (g: PlayerGender) => {
    sound.click();
    setGender(g);
    if (!editingId) {
      setCartoon(defaultCartoonForGender(g));
    }
  };

  const handleFilePicked = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slot: 'normal' | 'celebrate' | 'cry' = 'normal'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingSlot(slot);
    try {
      const { blob, mimeType } = await prepareMediaBlob(file);
      const newMediaId = `media-${slot}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveMediaBlob(newMediaId, blob, mimeType);

      if (slot === 'normal') {
        setPhotoMediaId(newMediaId);
        setPhotoMime(mimeType);
        setPhotoDataUrl(undefined);
        setPreviewMood('normal');
      } else if (slot === 'celebrate') {
        setCelebrateMediaId(newMediaId);
        setCelebrateMime(mimeType);
        setCelebratePhotoDataUrl(undefined);
        setPreviewMood('celebrate');
      } else {
        setCryMediaId(newMediaId);
        setCryMime(mimeType);
        setCryPhotoDataUrl(undefined);
        setPreviewMood('cry');
      }
      setAvatarType('photo');
      sound.success();
    } catch {
      sound.skip();
    } finally {
      setUploadingSlot(null);
    }
  };

  const clearSlot = (slot: 'normal' | 'celebrate' | 'cry') => {
    sound.click();
    if (slot === 'normal') {
      setPhotoMediaId(undefined);
      setPhotoMime(undefined);
      setPhotoDataUrl(undefined);
    } else if (slot === 'celebrate') {
      setCelebrateMediaId(undefined);
      setCelebrateMime(undefined);
      setCelebratePhotoDataUrl(undefined);
    } else {
      setCryMediaId(undefined);
      setCryMime(undefined);
      setCryPhotoDataUrl(undefined);
    }
  };

  const savePlayer = () => {
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const draftCheck: FamilyPlayer = {
      id: 'check',
      name: trimmedName,
      gender,
      avatarType,
      photoMediaId,
      photoMime,
      celebrateMediaId,
      celebrateMime,
      cryMediaId,
      cryMime,
      photoDataUrl,
      celebratePhotoDataUrl,
      cryPhotoDataUrl,
      cartoon,
    };

    const payload: FamilyPlayer = {
      ...draftCheck,
      id: editingId ?? `fp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nickname: nickname.trim() || undefined,
      avatarType: avatarType === 'photo' && hasAnyPlayerMedia(draftCheck) ? 'photo' : 'cartoon',
    };

    if (editingId) {
      setPlayers((prev) => prev.map((p) => (p.id === editingId ? payload : p)));
    } else {
      setPlayers((prev) => [...prev, payload]);
    }

    sound.fanfare();
    fireConfetti('small');
    resetForm();
  };

  const startEditing = (p: FamilyPlayer) => {
    sound.click();
    setEditingId(p.id);
    setName(p.name);
    setNickname(p.nickname ?? '');
    setGender(p.gender);
    setAvatarType(p.avatarType);
    setPhotoMediaId(p.photoMediaId);
    setPhotoMime(p.photoMime);
    setCelebrateMediaId(p.celebrateMediaId);
    setCelebrateMime(p.celebrateMime);
    setCryMediaId(p.cryMediaId);
    setCryMime(p.cryMime);
    setPhotoDataUrl(p.photoDataUrl);
    setCelebratePhotoDataUrl(p.celebratePhotoDataUrl);
    setCryPhotoDataUrl(p.cryPhotoDataUrl);
    setCartoon(p.cartoon);
    setPreviewMood('normal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deletePlayer = async (p: FamilyPlayer) => {
    sound.click();
    setPlayers((prev) => prev.filter((item) => item.id !== p.id));
    if (editingId === p.id) resetForm();
    // Clean up IndexedDB blobs
    if (p.photoMediaId) await deleteMediaBlob(p.photoMediaId);
    if (p.celebrateMediaId) await deleteMediaBlob(p.celebrateMediaId);
    if (p.cryMediaId) await deleteMediaBlob(p.cryMediaId);
  };

  const draftPlayer: FamilyPlayer = {
    id: 'preview',
    name: name || 'Preview',
    gender,
    avatarType:
      avatarType === 'photo' &&
      Boolean(
        photoMediaId ||
          celebrateMediaId ||
          cryMediaId ||
          photoDataUrl ||
          celebratePhotoDataUrl ||
          cryPhotoDataUrl
      )
        ? 'photo'
        : 'cartoon',
    photoMediaId,
    photoMime,
    celebrateMediaId,
    celebrateMime,
    cryMediaId,
    cryMime,
    photoDataUrl,
    celebratePhotoDataUrl,
    cryPhotoDataUrl,
    cartoon,
  };

  const hasNormal = Boolean(photoMediaId || photoDataUrl);
  const hasCelebrate = Boolean(celebrateMediaId || celebratePhotoDataUrl);
  const hasCry = Boolean(cryMediaId || cryPhotoDataUrl);

  return (
    <div className="mx-auto max-w-4xl px-4 py-5 pb-16 space-y-6">
      {/* Creator Card */}
      <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-b from-slate-900/95 to-[#121A30] p-5 sm:p-6 space-y-5 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-200">
              <UserPlus className="w-3.5 h-3.5" />
              {editingId ? 'Editar Jogador' : 'Novo Jogador da Família'}
            </span>
            <h2 className="mt-1 text-xl sm:text-2xl font-black text-white">
              Cadastre uma vez e use em todos os jogos!
            </h2>
          </div>
          {editingId && (
            <button
              onClick={resetForm}
              className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white"
              title="Cancelar edição"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Full-Body Vertical Preview (aspect 2/3, object-contain) + Mood Tester */}
        <div className="flex flex-col sm:flex-row items-center gap-5 rounded-3xl border border-white/10 bg-slate-950/70 p-5">
          <div className="flex flex-col items-center gap-3">
            <div className="pt-4">
              <PlayerAvatar
                player={draftPlayer}
                mood={previewMood}
                size="lg"
                variant="fullbody"
                speechBubble={previewMood === 'cry' ? 'NÃO FOI DESSA VEZ!' : undefined}
              />
            </div>
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'normal', label: '😊 Normal' },
                  { id: 'celebrate', label: '👑 Campeão' },
                  { id: 'cry', label: '😭 Chorão' },
                ] as { id: AvatarMood; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    sound.click();
                    setPreviewMood(m.id);
                  }}
                  className={`rounded-xl px-2.5 py-1.5 text-[11px] font-black transition ${
                    previewMood === m.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Basic Info Fields */}
          <div className="flex-1 w-full space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  Nome *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Isis, Tia Maria, Vovô..."
                  className="w-full rounded-2xl border border-amber-400/35 bg-slate-900 px-3.5 py-2.5 text-sm font-bold text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  Apelido (opcional)
                </label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Ex: Rainha do Bingo"
                  className="w-full rounded-2xl border border-white/15 bg-slate-900 px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
            </div>

            {/* Gender */}
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1.5">
                Sexo / Perfil
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'F', label: '👩 Feminino' },
                    { id: 'M', label: '👨 Masculino' },
                    { id: 'O', label: '✨ Outro' },
                  ] as { id: PlayerGender; label: string }[]
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleGenderChange(g.id)}
                    className={`rounded-2xl border py-2 px-2 text-xs font-black transition ${
                      gender === g.id
                        ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                        : 'border-white/10 bg-slate-900 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Avatar Style Switcher: Photo/Video vs Cartoon */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-slate-950/75 p-1">
            <button
              type="button"
              onClick={() => {
                sound.click();
                setAvatarType('photo');
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-black transition ${
                avatarType === 'photo'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <Film className="w-4 h-4" />
              Foto / Vídeo / GIF
            </button>
            <button
              type="button"
              onClick={() => {
                sound.click();
                setAvatarType('cartoon');
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-black transition ${
                avatarType === 'cartoon'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Montar Bonequinho
            </button>
          </div>

          {avatarType === 'photo' ? (
            <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 space-y-4">
              <p className="text-xs text-slate-300 text-center">
                Envie fotos ou <strong>vídeos curtos (.mp4, .webm) e GIFs</strong> de corpo inteiro! Salvos em alta capacidade no aparelho (IndexedDB, 100% offline).
              </p>

              {onOpenStudio && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      sound.click();
                      onOpenStudio();
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl border border-fuchsia-400/40 bg-gradient-to-r from-fuchsia-500/20 to-amber-500/20 px-4 py-2.5 text-xs font-black text-fuchsia-100 hover:border-fuchsia-300/75 hover:brightness-110 active:scale-95 transition"
                  >
                    <Sparkles className="w-4 h-4 text-fuchsia-300" />
                    Criar vídeos Comemorando e Chorando no Estúdio IA (Grátis)
                  </button>
                </div>
              )}

              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="user"
                onChange={(e) => handleFilePicked(e, 'normal')}
                className="hidden"
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept={MEDIA_ACCEPT}
                onChange={(e) => handleFilePicked(e, 'normal')}
                className="hidden"
              />
              <input
                ref={celebrateInputRef}
                type="file"
                accept={MEDIA_ACCEPT}
                onChange={(e) => handleFilePicked(e, 'celebrate')}
                className="hidden"
              />
              <input
                ref={cryInputRef}
                type="file"
                accept={MEDIA_ACCEPT}
                onChange={(e) => handleFilePicked(e, 'cry')}
                className="hidden"
              />

              {/* Main Normal/Smiling Photo or Video */}
              <div className="flex flex-col sm:flex-row justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-400 px-5 py-3 text-sm font-black text-slate-950 hover:bg-sky-300 active:scale-95 transition"
                >
                  <Camera className="w-4 h-4" />
                  Tirar Foto (Normal 😊)
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  disabled={uploadingSlot === 'normal'}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/15 active:scale-95 transition"
                >
                  <ImageIcon className="w-4 h-4" />
                  {uploadingSlot === 'normal'
                    ? 'Salvando...'
                    : hasNormal
                    ? 'Trocar Normal 😊 (Img/Vídeo)'
                    : 'Avatar Normal 😊 (Img/Vídeo)'}
                </button>
                {hasNormal && (
                  <button
                    type="button"
                    onClick={() => clearSlot('normal')}
                    aria-label="Remover avatar normal"
                    className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-slate-400 hover:text-rose-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Optional Custom Celebrate & Cry Avatars (Images or Videos) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {hasCelebrate ? (
                      <PlayerAvatar player={draftPlayer} mood="celebrate" size="sm" variant="circle" />
                    ) : (
                      <span className="text-2xl shrink-0">👑</span>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-black text-amber-200 truncate">
                        Avatar Comemorando
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {uploadingSlot === 'celebrate'
                          ? 'Salvando...'
                          : hasCelebrate
                          ? isVideoMime(celebrateMime)
                            ? '✓ Vídeo salvo!'
                            : '✓ Imagem salva!'
                          : 'MP4, WebM, GIF, PNG, JPG'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => celebrateInputRef.current?.click()}
                      className="rounded-xl bg-amber-400 px-3 py-1.5 text-[11px] font-black text-slate-950 hover:bg-amber-300"
                    >
                      {hasCelebrate ? 'Trocar' : 'Enviar'}
                    </button>
                    {hasCelebrate && (
                      <button
                        type="button"
                        onClick={() => clearSlot('celebrate')}
                        aria-label="Remover avatar comemorando"
                        className="p-1.5 text-slate-400 hover:text-rose-300"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-2xl border border-sky-400/30 bg-sky-500/10 p-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {hasCry ? (
                      <PlayerAvatar player={draftPlayer} mood="cry" size="sm" variant="circle" />
                    ) : (
                      <span className="text-2xl shrink-0">😭</span>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-black text-sky-200 truncate">
                        Avatar Chorando
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {uploadingSlot === 'cry'
                          ? 'Salvando...'
                          : hasCry
                          ? isVideoMime(cryMime)
                            ? '✓ Vídeo salvo!'
                            : '✓ Imagem salva!'
                          : 'MP4, WebM, GIF, PNG, JPG'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => cryInputRef.current?.click()}
                      className="rounded-xl bg-sky-400 px-3 py-1.5 text-[11px] font-black text-slate-950 hover:bg-sky-300"
                    >
                      {hasCry ? 'Trocar' : 'Enviar'}
                    </button>
                    {hasCry && (
                      <button
                        type="button"
                        onClick={() => clearSlot('cry')}
                        aria-label="Remover avatar chorando"
                        className="p-1.5 text-slate-400 hover:text-rose-300"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 space-y-4">
              {/* Skin Tone */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase text-slate-400">Tom de pele</p>
                <div className="flex flex-wrap gap-2">
                  {SKIN_TONES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCartoon((prev) => ({ ...prev, skinColor: c }))}
                      className={`h-8 w-8 rounded-full border-2 transition ${
                        cartoon.skinColor === c ? 'border-amber-300 scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              {/* Hair Style */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase text-slate-400">Cabelo</p>
                <div className="flex flex-wrap gap-1.5">
                  {HAIR_STYLE_LABELS.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setCartoon((prev) => ({ ...prev, hairStyle: h.id }))}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        cartoon.hairStyle === h.id
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hair Color & Shirt Color */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase text-slate-400">Cor do cabelo</p>
                  <div className="flex flex-wrap gap-2">
                    {HAIR_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCartoon((prev) => ({ ...prev, hairColor: c }))}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          cartoon.hairColor === c ? 'border-amber-300 scale-110' : 'border-white/20'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase text-slate-400">Cor da roupa</p>
                  <div className="flex flex-wrap gap-2">
                    {SHIRT_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCartoon((prev) => ({ ...prev, shirtColor: c }))}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          cartoon.shirtColor === c ? 'border-amber-300 scale-110' : 'border-white/20'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Nose, Ears & Mouth Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase text-slate-400">Nariz</p>
                  <div className="flex flex-wrap gap-1.5">
                    {NOSE_STYLE_LABELS.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          sound.click();
                          setCartoon((prev) => ({ ...prev, noseStyle: n.id }));
                        }}
                        className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition ${
                          (cartoon.noseStyle ?? 'upturned') === n.id
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {n.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase text-slate-400">Orelhas</p>
                  <div className="flex flex-wrap gap-1.5">
                    {EAR_STYLE_LABELS.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => {
                          sound.click();
                          setCartoon((prev) => ({ ...prev, earStyle: e.id }));
                        }}
                        className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition ${
                          (cartoon.earStyle ?? 'normal') === e.id
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {e.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase text-slate-400">Boca (Normal)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {MOUTH_STYLE_LABELS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          sound.click();
                          setPreviewMood('normal');
                          setCartoon((prev) => ({ ...prev, mouthStyle: m.id }));
                        }}
                        className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition ${
                          (cartoon.mouthStyle ?? 'open') === m.id
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Accessories */}
              <div className="flex flex-wrap gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cartoon.hasGlasses}
                    onChange={(e) => setCartoon((prev) => ({ ...prev, hasGlasses: e.target.checked }))}
                    className="accent-amber-400 w-4 h-4 rounded"
                  />
                  <span>👓 Usa óculos</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cartoon.hasBeard}
                    onChange={(e) => setCartoon((prev) => ({ ...prev, hasBeard: e.target.checked }))}
                    className="accent-amber-400 w-4 h-4 rounded"
                  />
                  <span>🧔 Tem barba</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Save Button */}
        <button
          type="button"
          onClick={savePlayer}
          disabled={!name.trim() || uploadingSlot !== null}
          className="w-full inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-emerald-400 via-teal-400 to-amber-300 py-4.5 px-6 text-lg font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 disabled:opacity-40 transition"
        >
          {editingId ? <Check className="w-6 h-6 stroke-[3]" /> : <Plus className="w-6 h-6 stroke-[3]" />}
          {editingId ? 'SALVAR ALTERAÇÕES DO JOGADOR' : 'CADASTRAR JOGADOR NA FAMÍLIA'}
        </button>
      </div>

      {/* Registered Family Players List */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h3 className="text-base font-black text-amber-200">
            Família Cadastrada ({players.length})
          </h3>
          {players.length > 0 && (
            <button
              type="button"
              onClick={() => {
                sound.click();
                setVictoryPreviewWinnerId(players[0].id);
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-4 py-2.5 text-xs sm:text-sm font-black text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-105 active:scale-95 transition"
            >
              <Trophy className="w-4 h-4" />
              Ver Prévia: Vitória e Chororô
            </button>
          )}
        </div>

        {players.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
            Nenhum jogador cadastrado ainda. Cadastre o pessoal acima para usar os avatares no Bingo, Amigo Secreto, Roleta e Duvido!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {players.map((p) => {
              const hasVideo =
                isVideoMime(p.photoMime) ||
                isVideoMime(p.celebrateMime) ||
                isVideoMime(p.cryMime);
              const hasPNormal = Boolean(p.photoMediaId || p.photoDataUrl);
              const hasPCelebrate = Boolean(p.celebrateMediaId || p.celebratePhotoDataUrl);
              const hasPCry = Boolean(p.cryMediaId || p.cryPhotoDataUrl);
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-3xl border border-white/10 bg-slate-900/85 p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <PlayerAvatar player={p} size="md" mood="normal" variant="circle" />
                    <div className="min-w-0">
                      <p className="font-black text-white text-base truncate">{p.name}</p>
                      {p.nickname && (
                        <p className="text-xs text-amber-300/90 font-semibold truncate">
                          “{p.nickname}”
                        </p>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {p.avatarType === 'photo'
                            ? hasVideo
                              ? '🎬 Vídeo / Avatar'
                              : '📸 Foto / Avatar'
                            : '🎨 Bonequinho'}
                        </span>
                        {p.avatarType === 'photo' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold">
                            <span
                              title={hasPNormal ? 'Normal cadastrado' : 'Sem avatar normal'}
                              className={hasPNormal ? 'opacity-100' : 'opacity-25'}
                            >
                              😊
                            </span>
                            <span
                              title={hasPCelebrate ? 'Comemorando cadastrado' : 'Sem vídeo/foto comemorando'}
                              className={hasPCelebrate ? 'opacity-100' : 'opacity-25'}
                            >
                              👑
                            </span>
                            <span
                              title={hasPCry ? 'Chorando cadastrado' : 'Sem vídeo/foto chorando'}
                              className={hasPCry ? 'opacity-100' : 'opacity-25'}
                            >
                              😭
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        sound.click();
                        setVictoryPreviewWinnerId(p.id);
                      }}
                      aria-label={`Ver prévia de ${p.name} ganhando`}
                      title={`Simular ${p.name} ganhando`}
                      className="p-2.5 rounded-xl bg-amber-400/15 text-amber-300 hover:bg-amber-400/30 hover:text-amber-100 transition"
                    >
                      <Trophy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => startEditing(p)}
                      aria-label={`Editar ${p.name}`}
                      className="p-2.5 rounded-xl bg-white/5 text-slate-300 hover:bg-amber-400/20 hover:text-amber-200 transition"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deletePlayer(p)}
                      aria-label={`Excluir ${p.name}`}
                      className="p-2.5 rounded-xl bg-white/5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {victoryPreviewWinnerId && (
        <VictoryPreviewModal
          players={players}
          initialWinnerId={victoryPreviewWinnerId}
          onClose={() => setVictoryPreviewWinnerId(null)}
        />
      )}
    </div>
  );
};
