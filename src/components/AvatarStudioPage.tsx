import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Upload,
  Download,
  RefreshCw,
  Check,
  Wand2,
  Sliders,
  ChevronDown,
  ChevronUp,
  UserCheck,
  UserPlus,
  AlertCircle,
  Loader2,
  KeyRound,
  ExternalLink,
  Film,
  X,
} from 'lucide-react';
import {
  DEFAULT_CELEBRATE_PROMPT_EN,
  DEFAULT_CELEBRATE_PROMPT_PT,
  DEFAULT_CRY_PROMPT_EN,
  DEFAULT_CRY_PROMPT_PT,
  GeneratedVideoResult,
  HF_TOKEN_STORAGE_KEY,
  VIDEO_SPACE_PRESETS,
  friendlyVideoError,
  generateAvatarVideo,
} from '../utils/avatarVideoGenerator';
import {
  FAMILY_PLAYERS_STORAGE_KEY,
  FamilyPlayer,
  PlayerGender,
  defaultCartoonForGender,
} from '../types/player';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { deleteMediaBlob, getMediaBlob, prepareMediaBlob, saveMediaBlob } from '../utils/mediaStore';
import { sound } from '../utils/sound';
import { fireConfetti } from '../utils/confetti';

interface AvatarStudioPageProps {
  onOpenFamilyPlayers?: () => void;
}

type SlotStatus = 'idle' | 'generating' | 'done' | 'error';

interface VideoSlotState {
  status: SlotStatus;
  statusText: string;
  error: string | null;
  result: GeneratedVideoResult | null;
}

const DRAFT_SOURCE_ID = 'studio-draft-source';
const DRAFT_CELEBRATE_ID = 'studio-draft-celebrate';
const DRAFT_CRY_ID = 'studio-draft-cry';
const DRAFT_NAME_KEY = 'anf_studio_draft_name_v1';

const INITIAL_SLOT: VideoSlotState = {
  status: 'idle',
  statusText: '',
  error: null,
  result: null,
};

export const AvatarStudioPage: React.FC<AvatarStudioPageProps> = ({
  onOpenFamilyPlayers,
}) => {
  const [players, setPlayers] = useLocalStorage<FamilyPlayer[]>(
    FAMILY_PLAYERS_STORAGE_KEY,
    []
  );
  const [hfToken, setHfToken] = useLocalStorage<string>(HF_TOKEN_STORAGE_KEY, '');

  // Source static avatar image
  const [sourceBlob, setSourceBlob] = useState<Blob | null>(null);
  const [sourceMime, setSourceMime] = useState<string>('image/png');
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string>('avatar');
  const [isDragging, setIsDragging] = useState(false);

  // Prompt settings
  const [avatarDetails, setAvatarDetails] = useState('');
  const [useEnglishForAI, setUseEnglishForAI] = useState(true);
  const [celebratePromptPt, setCelebratePromptPt] = useState(DEFAULT_CELEBRATE_PROMPT_PT);
  const [cryPromptPt, setCryPromptPt] = useState(DEFAULT_CRY_PROMPT_PT);
  const [celebratePromptEn, setCelebratePromptEn] = useState(DEFAULT_CELEBRATE_PROMPT_EN);
  const [cryPromptEn, setCryPromptEn] = useState(DEFAULT_CRY_PROMPT_EN);
  const [showPrompts, setShowPrompts] = useState(false);

  // Server settings
  const [selectedSpace, setSelectedSpace] = useState<string>(VIDEO_SPACE_PRESETS[0].id);
  const [customSpace, setCustomSpace] = useState('');
  const [durationSeconds, setDurationSeconds] = useState<number>(4);
  const [showSettings, setShowSettings] = useState(false);

  // Generation slots
  const [celebrateSlot, setCelebrateSlot] = useState<VideoSlotState>(INITIAL_SLOT);
  const [crySlot, setCrySlot] = useState<VideoSlotState>(INITIAL_SLOT);
  const [isGeneratingBoth, setIsGeneratingBoth] = useState(false);

  // Apply to player state
  const [targetPlayerId, setTargetPlayerId] = useState<string>(() =>
    players.length > 0 ? players[0].id : '__new__'
  );
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerGender, setNewPlayerGender] = useState<PlayerGender>('F');
  const [applySuccessMessage, setApplySuccessMessage] = useState<string | null>(null);
  const [isApplying, setIsApplying] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Restore saved studio draft (image + generated videos) when returning to this page
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [src, cel, cry] = await Promise.all([
        getMediaBlob(DRAFT_SOURCE_ID),
        getMediaBlob(DRAFT_CELEBRATE_ID),
        getMediaBlob(DRAFT_CRY_ID),
      ]);
      if (cancelled) return;

      if (src) {
        setSourceBlob(src.blob);
        setSourceMime(src.mimeType);
        setSourcePreviewUrl(src.url);
        try {
          const savedName = window.localStorage.getItem(DRAFT_NAME_KEY);
          if (savedName) setSourceFileName(savedName);
        } catch {
          // ignore
        }
      }
      if (cel) {
        setCelebrateSlot({
          status: 'done',
          statusText: 'Pronto! (salvo automaticamente)',
          error: null,
          result: {
            blob: cel.blob,
            mimeType: cel.mimeType,
            objectUrl: cel.url,
            spaceUsed: 'Rascunho salvo',
          },
        });
      }
      if (cry) {
        setCrySlot({
          status: 'done',
          statusText: 'Pronto! (salvo automaticamente)',
          error: null,
          result: {
            blob: cry.blob,
            mimeType: cry.mimeType,
            objectUrl: cry.url,
            spaceUsed: 'Rascunho salvo',
          },
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (players.length > 0 && targetPlayerId === '__new__' && !newPlayerName) {
      setTargetPlayerId(players[0].id);
    }
  }, [players, targetPlayerId, newPlayerName]);

  const activeSpaceId = customSpace.trim() || selectedSpace;

  const handleImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      sound.skip();
      return;
    }
    const { blob, mimeType } = await prepareMediaBlob(file);
    const cleanName = file.name.replace(/\.[^.]+$/, '') || 'avatar';
    await saveMediaBlob(DRAFT_SOURCE_ID, blob, mimeType);
    await Promise.all([
      deleteMediaBlob(DRAFT_CELEBRATE_ID),
      deleteMediaBlob(DRAFT_CRY_ID),
    ]);
    try {
      window.localStorage.setItem(DRAFT_NAME_KEY, cleanName);
    } catch {
      // ignore
    }
    const saved = await getMediaBlob(DRAFT_SOURCE_ID);

    setSourceBlob(blob);
    setSourceMime(mimeType);
    setSourcePreviewUrl(saved?.url ?? URL.createObjectURL(blob));
    setSourceFileName(cleanName);
    setCelebrateSlot(INITIAL_SLOT);
    setCrySlot(INITIAL_SLOT);
    setApplySuccessMessage(null);
    sound.success();
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void handleImageFile(file);
  };

  const buildFinalPrompt = (kind: 'celebrate' | 'cry'): string => {
    const base = useEnglishForAI
      ? kind === 'celebrate'
        ? celebratePromptEn
        : cryPromptEn
      : kind === 'celebrate'
      ? celebratePromptPt
      : cryPromptPt;

    const details = avatarDetails.trim();
    if (!details) return base;

    return useEnglishForAI
      ? `${base} Character appearance details to preserve strictly: ${details}.`
      : `${base} Detalhes da aparência para manter fielmente: ${details}.`;
  };

  const generateSingle = async (kind: 'celebrate' | 'cry') => {
    if (!sourceBlob) return;
    const setSlot = kind === 'celebrate' ? setCelebrateSlot : setCrySlot;

    setSlot({
      status: 'generating',
      statusText: 'Iniciando conexão gratuita...',
      error: null,
      result: null,
    });
    setApplySuccessMessage(null);

    try {
      const result = await generateAvatarVideo({
        imageBlob: sourceBlob,
        prompt: buildFinalPrompt(kind),
        spaceId: activeSpaceId,
        hfToken,
        durationSeconds,
        onStatus: (msg) => {
          setSlot((prev) => ({ ...prev, statusText: msg }));
        },
      });

      const draftId = kind === 'celebrate' ? DRAFT_CELEBRATE_ID : DRAFT_CRY_ID;
      await saveMediaBlob(draftId, result.blob, result.mimeType);
      const savedDraft = await getMediaBlob(draftId);

      setSlot({
        status: 'done',
        statusText: 'Pronto!',
        error: null,
        result: savedDraft
          ? { ...result, objectUrl: savedDraft.url }
          : result,
      });
      sound.success();
    } catch (err) {
      setSlot({
        status: 'error',
        statusText: '',
        error: friendlyVideoError(err),
        result: null,
      });
      sound.skip();
    }
  };

  const generateBoth = async () => {
    if (!sourceBlob || isGeneratingBoth) return;
    sound.click();
    setIsGeneratingBoth(true);
    try {
      // Run sequentially so free ZeroGPU queue does not reject parallel jobs
      await generateSingle('celebrate');
      await generateSingle('cry');
    } finally {
      setIsGeneratingBoth(false);
    }
  };

  const downloadVideo = (kind: 'celebrate' | 'cry') => {
    const slot = kind === 'celebrate' ? celebrateSlot : crySlot;
    if (!slot.result) return;
    sound.click();

    const safeBase = sourceFileName
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/gi, '-')
      .replace(/^-+|-+$/g, '') || 'avatar';
    const suffix = kind === 'celebrate' ? 'comemorando' : 'chorando';

    const a = document.createElement('a');
    a.href = slot.result.objectUrl;
    a.download = `${safeBase}-${suffix}.mp4`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const applyToPlayer = async () => {
    if (!sourceBlob) return;
    const hasCelebrate = Boolean(celebrateSlot.result);
    const hasCry = Boolean(crySlot.result);
    if (!hasCelebrate && !hasCry) return;

    if (targetPlayerId === '__new__' && !newPlayerName.trim()) {
      sound.skip();
      return;
    }

    setIsApplying(true);
    try {
      const ts = Date.now();
      const photoMediaId = `media-normal-${ts}-${Math.random().toString(36).slice(2, 6)}`;
      await saveMediaBlob(photoMediaId, sourceBlob, sourceMime);

      let celebrateMediaId: string | undefined;
      let celebrateMime: string | undefined;
      if (celebrateSlot.result) {
        celebrateMediaId = `media-celebrate-${ts}-${Math.random().toString(36).slice(2, 6)}`;
        celebrateMime = celebrateSlot.result.mimeType;
        await saveMediaBlob(celebrateMediaId, celebrateSlot.result.blob, celebrateMime);
      }

      let cryMediaId: string | undefined;
      let cryMime: string | undefined;
      if (crySlot.result) {
        cryMediaId = `media-cry-${ts}-${Math.random().toString(36).slice(2, 6)}`;
        cryMime = crySlot.result.mimeType;
        await saveMediaBlob(cryMediaId, crySlot.result.blob, cryMime);
      }

      let savedName = '';
      if (targetPlayerId === '__new__') {
        savedName = newPlayerName.trim();
        const created: FamilyPlayer = {
          id: `fp-${ts}-${Math.random().toString(36).slice(2, 6)}`,
          name: savedName,
          gender: newPlayerGender,
          avatarType: 'photo',
          photoMediaId,
          photoMime: sourceMime,
          celebrateMediaId,
          celebrateMime,
          cryMediaId,
          cryMime,
          cartoon: defaultCartoonForGender(newPlayerGender),
        };
        setPlayers((prev) => [...prev, created]);
        setTargetPlayerId(created.id);
        setNewPlayerName('');
      } else {
        setPlayers((prev) =>
          prev.map((p) => {
            if (p.id !== targetPlayerId) return p;
            savedName = p.name;
            return {
              ...p,
              avatarType: 'photo',
              photoMediaId,
              photoMime: sourceMime,
              photoDataUrl: undefined,
              ...(celebrateMediaId
                ? {
                    celebrateMediaId,
                    celebrateMime,
                    celebratePhotoDataUrl: undefined,
                  }
                : {}),
              ...(cryMediaId
                ? {
                    cryMediaId,
                    cryMime,
                    cryPhotoDataUrl: undefined,
                  }
                : {}),
            };
          })
        );
      }

      sound.fanfare();
      fireConfetti('medium');
      setApplySuccessMessage(
        `Avatares aplicados em "${savedName || 'Jogador'}" com sucesso! Já estão salvos offline nos jogos.`
      );
    } finally {
      setIsApplying(false);
    }
  };

  const anyGenerating =
    isGeneratingBoth ||
    celebrateSlot.status === 'generating' ||
    crySlot.status === 'generating';

  const hasAnyGeneratedVideo = Boolean(celebrateSlot.result || crySlot.result);

  return (
    <div className="mx-auto max-w-4xl px-4 pt-5 pb-14 space-y-6">
      {/* Intro Banner */}
      <div className="rounded-3xl border border-fuchsia-400/35 bg-gradient-to-br from-fuchsia-500/15 via-slate-900/90 to-amber-500/15 p-5 sm:p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-300/35 bg-fuchsia-400/15 px-3 py-1 text-[11px] font-extrabold text-fuchsia-200">
              <Sparkles className="w-3.5 h-3.5" />
              <span>IA Gratuita (Hugging Face ZeroGPU)</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              Estúdio de Vídeos dos Avatares
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Envie apenas a <strong>imagem fixa</strong> do avatar. O estúdio cria automaticamente os dois vídeos <strong>MP4 em loop</strong> (Comemorando 👑 e Chorando 😭), prontos para baixar ou aplicar direto nos jogos!
            </p>
          </div>
          <div className="hidden sm:flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-fuchsia-500/20 text-3xl">
            🎬
          </div>
        </div>
      </div>

      {/* Step 1: Upload Static Avatar Image */}
      <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-slate-950">
              1
            </span>
            Envie a imagem fixa do avatar
          </h3>
          {sourcePreviewUrl && (
            <button
              type="button"
              onClick={() => {
                sound.click();
                void Promise.all([
                  deleteMediaBlob(DRAFT_SOURCE_ID),
                  deleteMediaBlob(DRAFT_CELEBRATE_ID),
                  deleteMediaBlob(DRAFT_CRY_ID),
                ]);
                setSourceBlob(null);
                setSourcePreviewUrl(null);
                setCelebrateSlot(INITIAL_SLOT);
                setCrySlot(INITIAL_SLOT);
                setApplySuccessMessage(null);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-bold text-slate-300 hover:text-rose-300 transition"
            >
              <X className="w-3.5 h-3.5" />
              Trocar imagem
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={onFileInputChange}
          className="hidden"
        />

        {!sourcePreviewUrl ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleImageFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition ${
              isDragging
                ? 'border-amber-300 bg-amber-400/15'
                : 'border-white/20 bg-slate-950/60 hover:border-amber-400/60 hover:bg-slate-950/80'
            }`}
          >
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
              <Upload className="w-7 h-7" />
            </div>
            <p className="text-sm sm:text-base font-extrabold text-white">
              Toque aqui ou arraste a imagem do avatar
            </p>
            <p className="mt-1 text-xs text-slate-400">
              PNG, JPG ou WebP — de preferência corpo inteiro da cabeça aos pés e fundo claro simples
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4 items-start">
            <div className="mx-auto sm:mx-0 w-44 sm:w-full rounded-2xl border border-white/15 bg-slate-950/80 p-2 flex flex-col items-center gap-2">
              <img
                src={sourcePreviewUrl}
                alt="Avatar fixo enviado"
                className="max-h-60 w-auto rounded-xl object-contain"
              />
              <span className="text-[11px] font-semibold text-slate-400 truncate max-w-full px-1">
                {sourceFileName}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Detalhes extras deste avatar <span className="text-slate-500">(opcional)</span>
                </label>
                <input
                  type="text"
                  value={avatarDetails}
                  onChange={(e) => setAvatarDetails(e.target.value)}
                  placeholder="Ex.: cabelo preto longo, vestido floral azul escuro, óculos..."
                  className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Ajuda a IA a manter fielmente o cabelo, roupa e acessórios de cada pessoa. Pode deixar em branco se quiser!
                </p>
              </div>

              {/* Language optimization toggle */}
              <label className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-white">
                    Otimizar comandos em inglês para a IA
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Recomendado: o modelo gratuito Wan entende os movimentos com mais fidelidade
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={useEnglishForAI}
                  onChange={(e) => setUseEnglishForAI(e.target.checked)}
                  className="h-4 w-4 accent-amber-400 shrink-0"
                />
              </label>

              {/* Expandable prompts editor */}
              <div className="rounded-xl border border-white/10 bg-slate-950/50 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowPrompts((v) => !v)}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-bold text-slate-300 hover:text-white transition"
                >
                  <span className="flex items-center gap-1.5">
                    <Wand2 className="w-3.5 h-3.5 text-fuchsia-300" />
                    Ver / editar os 2 prompts ({useEnglishForAI ? 'EN' : 'PT-BR'})
                  </span>
                  {showPrompts ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showPrompts && (
                  <div className="px-3.5 pb-3.5 space-y-3 border-t border-white/10 pt-3">
                    <div>
                      <label className="block text-[11px] font-bold text-amber-300 mb-1">
                        Prompt 1 — Comemorando 👑
                      </label>
                      <textarea
                        rows={3}
                        value={useEnglishForAI ? celebratePromptEn : celebratePromptPt}
                        onChange={(e) =>
                          useEnglishForAI
                            ? setCelebratePromptEn(e.target.value)
                            : setCelebratePromptPt(e.target.value)
                        }
                        className="w-full rounded-xl border border-white/10 bg-slate-900 p-2.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-sky-300 mb-1">
                        Prompt 2 — Chorando 😭
                      </label>
                      <textarea
                        rows={3}
                        value={useEnglishForAI ? cryPromptEn : cryPromptPt}
                        onChange={(e) =>
                          useEnglishForAI
                            ? setCryPromptEn(e.target.value)
                            : setCryPromptPt(e.target.value)
                        }
                        className="w-full rounded-xl border border-white/10 bg-slate-900 p-2.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Free Server & Optional HF Token Settings */}
      <section className="rounded-3xl border border-white/10 bg-slate-900/70 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSettings((v) => !v)}
          className="w-full flex items-center justify-between gap-2 px-5 py-3.5 text-left hover:bg-white/5 transition"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Sliders className="w-4 h-4 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-white">
                Configurações da IA Gratuita
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                Servidor: <span className="text-slate-200">{activeSpaceId}</span> • {durationSeconds}s •{' '}
                {hfToken.trim() ? 'Token HF configurado ✓' : 'Modo anônimo gratuito'}
              </p>
            </div>
          </div>
          {showSettings ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {showSettings && (
          <div className="px-5 pb-5 pt-2 border-t border-white/10 space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-300">Escolha o servidor gratuito (Hugging Face Space)</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {VIDEO_SPACE_PRESETS.map((preset) => {
                  const selected = !customSpace.trim() && selectedSpace === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        sound.click();
                        setSelectedSpace(preset.id);
                        setCustomSpace('');
                      }}
                      className={`rounded-2xl border p-3 text-left transition ${
                        selected
                          ? 'border-amber-400 bg-amber-400/15'
                          : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-xs font-black text-white">{preset.label}</span>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                          {preset.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug">
                        {preset.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Duração do vídeo (3 a 5s)
                </label>
                <div className="flex gap-2">
                  {[3, 4, 5].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setDurationSeconds(sec)}
                      className={`flex-1 rounded-xl border py-2 text-xs font-black transition ${
                        durationSeconds === sec
                          ? 'border-amber-400 bg-amber-400 text-slate-950'
                          : 'border-white/10 bg-slate-950/70 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Outro Space (opcional)
                </label>
                <input
                  type="text"
                  value={customSpace}
                  onChange={(e) => setCustomSpace(e.target.value)}
                  placeholder="ex: usuario/nome-do-space"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="text-xs font-black text-sky-200 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  Token gratuito do Hugging Face (opcional — aumenta sua cota grátis)
                </label>
                <a
                  href="https://huggingface.co/settings/tokens"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-300 hover:underline"
                >
                  Pegar token grátis
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <input
                type="password"
                value={hfToken}
                onChange={(e) => setHfToken(e.target.value)}
                placeholder="hf_... (fica salvo só neste aparelho)"
                className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              <p className="text-[11px] text-slate-300/90">
                Você pode testar <strong>sem criar conta</strong>. Se o limite diário anônimo acabar, crie uma conta grátis no Hugging Face (não pede cartão) e gere um token tipo <em>Read</em>.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Step 2: Generate Action */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            disabled={!sourceBlob || anyGenerating}
            onClick={() => void generateBoth()}
            className="flex-1 inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-fuchsia-400 px-6 py-4 text-sm sm:text-base font-black text-slate-950 shadow-xl shadow-amber-500/20 hover:brightness-110 active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed transition"
          >
            {isGeneratingBoth ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Gerando os 2 vídeos... aguarde
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Gerar os 2 Vídeos MP4 (Comemorando + Chorando)
              </>
            )}
          </button>
        </div>

        {/* Two Video Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(
            [
              {
                kind: 'celebrate' as const,
                title: '1. Comemorando',
                emoji: '👑',
                subtitle: 'Pulando de alegria, braços pro alto, confetes e brilho',
                slot: celebrateSlot,
                borderClass: 'border-amber-400/35',
                badgeClass: 'bg-amber-400/20 text-amber-200',
                btnClass: 'bg-amber-400 text-slate-950 hover:bg-amber-300',
              },
              {
                kind: 'cry' as const,
                title: '2. Chorando',
                emoji: '😭',
                subtitle: 'Mãos no rosto, fazendo bico e lágrimas de desenho',
                slot: crySlot,
                borderClass: 'border-sky-400/35',
                badgeClass: 'bg-sky-400/20 text-sky-200',
                btnClass: 'bg-sky-400 text-slate-950 hover:bg-sky-300',
              },
            ] as const
          ).map((card) => (
            <div
              key={card.kind}
              className={`rounded-3xl border ${card.borderClass} bg-slate-900/85 p-4 flex flex-col justify-between gap-4`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-base font-black text-white flex items-center gap-1.5">
                    <span>{card.emoji}</span>
                    <span>{card.title}</span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">{card.subtitle}</p>
                </div>
                {card.slot.status === 'done' && (
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${card.badgeClass}`}>
                    MP4 Pronto
                  </span>
                )}
              </div>

              {/* Video Preview Area */}
              <div className="relative min-h-[240px] rounded-2xl border border-white/10 bg-slate-950/80 flex items-center justify-center overflow-hidden p-3">
                {card.slot.status === 'generating' ? (
                  <div className="text-center space-y-2.5 px-4">
                    <Loader2 className="w-9 h-9 text-amber-300 animate-spin mx-auto" />
                    <p className="text-xs font-bold text-white">{card.slot.statusText}</p>
                    <p className="text-[11px] text-slate-400">
                      A fila gratuita leva em média 40s a 2 min por vídeo.
                    </p>
                  </div>
                ) : card.slot.status === 'done' && card.slot.result ? (
                  <video
                    src={card.slot.result.objectUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    controls
                    className="max-h-72 w-auto rounded-xl object-contain"
                  />
                ) : card.slot.status === 'error' ? (
                  <div className="text-center space-y-2 px-3">
                    <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
                    <p className="text-xs font-semibold text-rose-200 leading-relaxed">
                      {card.slot.error}
                    </p>
                  </div>
                ) : (
                  <div className="text-center space-y-1.5 px-4">
                    <Film className="w-8 h-8 text-slate-600 mx-auto" />
                    <p className="text-xs text-slate-400">
                      {sourceBlob
                        ? 'Pronto para gerar este vídeo'
                        : 'Envie a imagem fixa acima primeiro'}
                    </p>
                  </div>
                )}
              </div>

              {/* Per-card Actions */}
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!sourceBlob || anyGenerating}
                  onClick={() => void generateSingle(card.kind)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-40 transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {card.slot.result ? 'Gerar de novo' : 'Gerar só este'}
                </button>
                <button
                  type="button"
                  disabled={!card.slot.result}
                  onClick={() => downloadVideo(card.kind)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-black disabled:opacity-35 transition ${card.btnClass}`}
                >
                  <Download className="w-3.5 h-3.5" />
                  Baixar MP4
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Step 3: Apply Directly to Family Player */}
      {hasAnyGeneratedVideo && (
        <section className="rounded-3xl border border-emerald-400/35 bg-gradient-to-br from-emerald-500/15 via-slate-900/90 to-slate-900 p-5 space-y-4">
          <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400 text-xs font-black text-slate-950">
              3
            </span>
            Aplicar direto nos Jogadores da Família
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Escolher jogador
              </label>
              <select
                value={targetPlayerId}
                onChange={(e) => {
                  setTargetPlayerId(e.target.value);
                  setApplySuccessMessage(null);
                }}
                className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.nickname ? `(${p.nickname})` : ''}
                  </option>
                ))}
                <option value="__new__">+ Criar novo jogador com este avatar</option>
              </select>
            </div>

            {targetPlayerId === '__new__' && (
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Nome do novo jogador
                  </label>
                  <input
                    type="text"
                    value={newPlayerName}
                    onChange={(e) => setNewPlayerName(e.target.value)}
                    placeholder="Ex.: Tia Maria"
                    className="w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div className="w-24">
                  <label className="block text-xs font-bold text-slate-300 mb-1">Gênero</label>
                  <select
                    value={newPlayerGender}
                    onChange={(e) => setNewPlayerGender(e.target.value as PlayerGender)}
                    className="w-full rounded-xl border border-white/15 bg-slate-950 px-2.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                  >
                    <option value="F">Fem</option>
                    <option value="M">Masc</option>
                    <option value="O">Outro</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              disabled={isApplying || (targetPlayerId === '__new__' && !newPlayerName.trim())}
              onClick={() => void applyToPlayer()}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-5 py-3.5 text-sm font-black text-slate-950 hover:bg-emerald-300 active:scale-[0.99] disabled:opacity-45 transition"
            >
              {targetPlayerId === '__new__' ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <UserCheck className="w-4 h-4" />
              )}
              {isApplying
                ? 'Salvando no aparelho...'
                : 'Salvar Foto + Vídeos no Jogador'}
            </button>

            {onOpenFamilyPlayers && (
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  onOpenFamilyPlayers();
                }}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 text-xs sm:text-sm font-bold text-white hover:bg-white/15 transition"
              >
                Ver Jogadores
              </button>
            )}
          </div>

          {applySuccessMessage && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-3.5 py-2.5 text-xs font-bold text-emerald-200">
              <Check className="w-4 h-4 shrink-0" />
              <span>{applySuccessMessage}</span>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
