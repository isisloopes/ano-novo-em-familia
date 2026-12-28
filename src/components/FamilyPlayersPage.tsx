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
} from 'lucide-react';
import {
  FamilyPlayer,
  PlayerGender,
  HairStyle,
  CartoonConfig,
  FAMILY_PLAYERS_STORAGE_KEY,
  SKIN_TONES,
  HAIR_COLORS,
  SHIRT_COLORS,
  defaultCartoonForGender,
} from '../types/player';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { PlayerAvatar, AvatarMood } from './PlayerAvatar';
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

// Compress uploaded/captured photo into a clean 240x240 square JPEG (or preserve small animated GIFs!)
function compressPhotoToSquareDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result);
      // Keep animated GIFs intact if reasonably sized (<= 650 KB)
      if (file.type === 'image/gif' && file.size <= 650 * 1024) {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        // Center-crop square
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = reject;
      img.src = rawUrl;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const FamilyPlayersPage: React.FC = () => {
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
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [celebratePhotoDataUrl, setCelebratePhotoDataUrl] = useState<string | undefined>(undefined);
  const [cryPhotoDataUrl, setCryPhotoDataUrl] = useState<string | undefined>(undefined);
  const [cartoon, setCartoon] = useState<CartoonConfig>(() => defaultCartoonForGender('F'));
  const [previewMood, setPreviewMood] = useState<AvatarMood>('normal');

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
    try {
      const dataUrl = await compressPhotoToSquareDataUrl(file);
      if (slot === 'normal') {
        setPhotoDataUrl(dataUrl);
        setPreviewMood('normal');
      } else if (slot === 'celebrate') {
        setCelebratePhotoDataUrl(dataUrl);
        setPreviewMood('celebrate');
      } else {
        setCryPhotoDataUrl(dataUrl);
        setPreviewMood('cry');
      }
      setAvatarType('photo');
      sound.success();
    } catch {
      sound.skip();
    }
  };

  const savePlayer = () => {
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const hasAnyPhoto = Boolean(photoDataUrl || celebratePhotoDataUrl || cryPhotoDataUrl);
    const payload: FamilyPlayer = {
      id: editingId ?? `fp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      nickname: nickname.trim() || undefined,
      gender,
      avatarType: avatarType === 'photo' && hasAnyPhoto ? 'photo' : 'cartoon',
      photoDataUrl,
      celebratePhotoDataUrl,
      cryPhotoDataUrl,
      cartoon,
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
    setPhotoDataUrl(p.photoDataUrl);
    setCelebratePhotoDataUrl(p.celebratePhotoDataUrl);
    setCryPhotoDataUrl(p.cryPhotoDataUrl);
    setCartoon(p.cartoon);
    setPreviewMood('normal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deletePlayer = (id: string) => {
    sound.click();
    setPlayers((prev) => prev.filter((p) => p.id !== id));
    if (editingId === id) resetForm();
  };

  const hasAnyDraftPhoto = Boolean(photoDataUrl || celebratePhotoDataUrl || cryPhotoDataUrl);
  const draftPlayer: FamilyPlayer = {
    id: 'preview',
    name: name || 'Preview',
    gender,
    avatarType: avatarType === 'photo' && hasAnyDraftPhoto ? 'photo' : 'cartoon',
    photoDataUrl,
    celebratePhotoDataUrl,
    cryPhotoDataUrl,
    cartoon,
  };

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

        {/* Live Avatar Preview + Mood Tester */}
        <div className="flex flex-col sm:flex-row items-center gap-5 rounded-3xl border border-white/10 bg-slate-950/70 p-5">
          <div className="flex flex-col items-center gap-3">
            <div className="pt-4">
              <PlayerAvatar player={draftPlayer} mood={previewMood} size="xl" />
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

        {/* Avatar Style Switcher: Photo vs Cartoon */}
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
              <Camera className="w-4 h-4" />
              Foto (Câmera / Galeria)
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
                Envie uma foto ou <strong>avatares prontos (JPG, PNG ou GIF animado!)</strong>. Você pode enviar só o <strong>Normal</strong> ou os <strong>3 humores separados</strong> para trocar automaticamente na comemoração e no choro!
              </p>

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
                accept="image/*"
                onChange={(e) => handleFilePicked(e, 'normal')}
                className="hidden"
              />
              <input
                ref={celebrateInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleFilePicked(e, 'celebrate')}
                className="hidden"
              />
              <input
                ref={cryInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleFilePicked(e, 'cry')}
                className="hidden"
              />

              {/* Main Normal/Smiling Photo */}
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
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/15 active:scale-95 transition"
                >
                  <ImageIcon className="w-4 h-4" />
                  {photoDataUrl ? 'Trocar Normal 😊' : 'Enviar Avatar Normal 😊'}
                </button>
              </div>

              {/* Optional Custom Celebrate & Cry Avatars */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {celebratePhotoDataUrl ? (
                      <img
                        src={celebratePhotoDataUrl}
                        alt="Comemorando"
                        className="w-10 h-10 rounded-full object-cover border border-amber-300 shrink-0"
                      />
                    ) : (
                      <span className="text-2xl shrink-0">👑</span>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-black text-amber-200 truncate">
                        Avatar Comemorando
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {celebratePhotoDataUrl ? '✓ Enviado!' : 'Opcional (JPG/PNG/GIF)'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => celebrateInputRef.current?.click()}
                      className="rounded-xl bg-amber-400 px-3 py-1.5 text-[11px] font-black text-slate-950 hover:bg-amber-300"
                    >
                      {celebratePhotoDataUrl ? 'Trocar' : 'Enviar'}
                    </button>
                    {celebratePhotoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setCelebratePhotoDataUrl(undefined)}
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
                    {cryPhotoDataUrl ? (
                      <img
                        src={cryPhotoDataUrl}
                        alt="Chorando"
                        className="w-10 h-10 rounded-full object-cover border border-sky-300 shrink-0"
                      />
                    ) : (
                      <span className="text-2xl shrink-0">😭</span>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-black text-sky-200 truncate">
                        Avatar Chorando
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {cryPhotoDataUrl ? '✓ Enviado!' : 'Opcional (JPG/PNG/GIF)'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => cryInputRef.current?.click()}
                      className="rounded-xl bg-sky-400 px-3 py-1.5 text-[11px] font-black text-slate-950 hover:bg-sky-300"
                    >
                      {cryPhotoDataUrl ? 'Trocar' : 'Enviar'}
                    </button>
                    {cryPhotoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setCryPhotoDataUrl(undefined)}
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
          disabled={!name.trim()}
          className="w-full inline-flex items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-emerald-400 via-teal-400 to-amber-300 py-4.5 px-6 text-lg font-black text-slate-950 shadow-xl hover:brightness-105 active:scale-95 disabled:opacity-40 transition"
        >
          {editingId ? <Check className="w-6 h-6 stroke-[3]" /> : <Plus className="w-6 h-6 stroke-[3]" />}
          {editingId ? 'SALVAR ALTERAÇÕES DO JOGADOR' : 'CADASTRAR JOGADOR NA FAMÍLIA'}
        </button>
      </div>

      {/* Registered Family Players List */}
      <div className="space-y-3">
        <h3 className="text-base font-black text-amber-200">
          Família Cadastrada ({players.length})
        </h3>

        {players.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
            Nenhum jogador cadastrado ainda. Cadastre o pessoal acima para usar os avatares no Bingo, Amigo Secreto, Roleta e Duvido!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-3xl border border-white/10 bg-slate-900/85 p-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PlayerAvatar player={p} size="md" mood="normal" />
                  <div className="min-w-0">
                    <p className="font-black text-white text-base truncate">{p.name}</p>
                    {p.nickname && (
                      <p className="text-xs text-amber-300/90 font-semibold truncate">
                        “{p.nickname}”
                      </p>
                    )}
                    <span className="inline-block mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {p.avatarType === 'photo' ? '📸 Foto' : '🎨 Bonequinho'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => startEditing(p)}
                    aria-label={`Editar ${p.name}`}
                    className="p-2.5 rounded-xl bg-white/5 text-slate-300 hover:bg-amber-400/20 hover:text-amber-200 transition"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deletePlayer(p.id)}
                    aria-label={`Excluir ${p.name}`}
                    className="p-2.5 rounded-xl bg-white/5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
