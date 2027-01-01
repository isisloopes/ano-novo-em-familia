import { Client, handle_file } from '@gradio/client';

export interface VideoSpacePreset {
  id: string;
  label: string;
  description: string;
  badge: string;
}

export const VIDEO_SPACE_PRESETS: VideoSpacePreset[] = [
  {
    id: 'zerogpu-aoti/wan2-2-fp8da-aoti-faster',
    label: 'Wan 2.2 Fast (Recomendado)',
    description: 'Mais rápido e fiel em estilo desenho animado (ZeroGPU gratuito)',
    badge: 'Rápido',
  },
  {
    id: 'multimodalart/wan2-1-fast',
    label: 'Wan 2.1 Fast',
    description: 'Alternativa rápida gratuita caso o Wan 2.2 esteja ocupado',
    badge: 'Alternativa',
  },
  {
    id: 'Wan-AI/Wan2.2-I2V-A14B',
    label: 'Wan 2.2 Oficial 14B',
    description: 'Alta qualidade (pode levar um pouco mais na fila gratuita)',
    badge: 'Qualidade',
  },
];

export const HF_TOKEN_STORAGE_KEY = 'anf_studio_hf_token_v1';

export const DEFAULT_CELEBRATE_PROMPT_PT =
  'Anime esta imagem em um vídeo curto em loop, de 3 a 5 segundos. A personagem pula de alegria, joga os braços para o alto, sorri exageradamente, com confetes coloridos e brilho ao redor. Mantenha exatamente o mesmo rosto, corpo, proporções, cabelo, roupa e fundo simples claro da imagem original. Não mude o corpo nem a roupa. Estilo desenho animado cômico e carinhoso, personagem inteira visível da cabeça aos pés.';

export const DEFAULT_CRY_PROMPT_PT =
  'Anime esta imagem em um vídeo curto em loop, de 3 a 5 segundos. A personagem leva as mãos ao rosto, faz bico e chora com lágrimas exageradas de desenho animado. Mantenha exatamente o mesmo rosto, corpo, proporções, cabelo, roupa e fundo simples claro da imagem original. Não mude o corpo nem a roupa. Estilo desenho animado cômico e carinhoso, personagem inteira visível da cabeça aos pés.';

export const DEFAULT_CELEBRATE_PROMPT_EN =
  'Animate this image into a short seamless loop video, 3 to 5 seconds. The character jumps happily with joy, throws both arms up in the air, smiles widely and exaggeratedly, with colorful confetti and sparkles floating around. Keep the exact same face, body, proportions, hair, outfit, and simple light background from the original image. Do not change the body or clothes. Comedic and affectionate cartoon style, full body visible from head to toe.';

export const DEFAULT_CRY_PROMPT_EN =
  'Animate this image into a short seamless loop video, 3 to 5 seconds. The character brings both hands up to their face, pouts, and cries with exaggerated cartoon tears streaming down. Keep the exact same face, body, proportions, hair, outfit, and simple light background from the original image. Do not change the body or clothes. Comedic and affectionate cartoon style, full body visible from head to toe.';

const DEFAULT_NEGATIVE_PROMPT =
  'distorted face, changing clothes, changing body shape, extra limbs, extra fingers, cropped head, cropped feet, blurry, watermark, text, low quality, photorealistic shift, morphing';

interface GradioParamInfo {
  label?: string;
  parameter_name?: string;
  parameter_has_default?: boolean;
  parameter_default?: unknown;
  component?: string;
  type?: string;
  python_type?: { type?: string };
}

interface GradioEndpointInfo {
  parameters?: GradioParamInfo[];
  returns?: GradioParamInfo[];
}

interface GradioApiInfo {
  named_endpoints?: Record<string, GradioEndpointInfo>;
  unnamed_endpoints?: Record<string, GradioEndpointInfo>;
}

export interface GenerateAvatarVideoOptions {
  imageBlob: Blob;
  prompt: string;
  spaceId: string;
  hfToken?: string;
  durationSeconds?: number;
  onStatus?: (message: string) => void;
}

export interface GeneratedVideoResult {
  blob: Blob;
  mimeType: string;
  objectUrl: string;
  spaceUsed: string;
}

function isImageParam(param: GradioParamInfo): boolean {
  const comp = (param.component || '').toLowerCase();
  const name = (param.parameter_name || param.label || '').toLowerCase();
  if (comp === 'image' || comp === 'imageeditor' || comp === 'pil') return true;
  if (comp === 'file' && (name.includes('image') || name.includes('img') || name.includes('frame'))) {
    return true;
  }
  return false;
}

function isTextPromptParam(param: GradioParamInfo): boolean {
  const comp = (param.component || '').toLowerCase();
  const name = (param.parameter_name || param.label || '').toLowerCase();
  if (comp !== 'textbox' && comp !== 'textarea' && comp !== 'string') return false;
  if (name.includes('negative') || name.includes('neg_')) return false;
  return name.includes('prompt') || name.includes('text') || name.includes('caption') || name.includes('desc');
}

function isNegativePromptParam(param: GradioParamInfo): boolean {
  const comp = (param.component || '').toLowerCase();
  const name = (param.parameter_name || param.label || '').toLowerCase();
  if (comp !== 'textbox' && comp !== 'textarea' && comp !== 'string') return false;
  return name.includes('negative') || name.includes('neg_');
}

function isDurationParam(param: GradioParamInfo): boolean {
  const name = (param.parameter_name || param.label || '').toLowerCase();
  return name.includes('duration') || name.includes('seconds') || name === 'sec';
}

function pickBestEndpoint(apiInfo: GradioApiInfo): {
  endpoint: string | number;
  info: GradioEndpointInfo;
} | null {
  const candidates: { endpoint: string | number; info: GradioEndpointInfo; score: number }[] = [];

  const evaluate = (endpoint: string | number, info: GradioEndpointInfo) => {
    const params = info.parameters || [];
    const hasImage = params.some(isImageParam);
    const hasPrompt = params.some(isTextPromptParam);
    if (!hasImage || !hasPrompt) return;

    let score = 10;
    const epStr = String(endpoint).toLowerCase();
    if (epStr.includes('generate') || epStr.includes('video') || epStr.includes('predict') || epStr.includes('i2v')) {
      score += 5;
    }
    const returns = info.returns || [];
    if (returns.some((r) => (r.component || '').toLowerCase().includes('video'))) {
      score += 10;
    }
    candidates.push({ endpoint, info, score });
  };

  if (apiInfo.named_endpoints) {
    for (const [ep, info] of Object.entries(apiInfo.named_endpoints)) {
      evaluate(ep, info);
    }
  }
  if (apiInfo.unnamed_endpoints) {
    for (const [ep, info] of Object.entries(apiInfo.unnamed_endpoints)) {
      evaluate(Number(ep), info);
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0] ?? null;
}

function extractVideoUrl(data: unknown): string | null {
  if (!data) return null;
  if (typeof data === 'string') {
    if (data.startsWith('http://') || data.startsWith('https://')) return data;
    return null;
  }
  if (Array.isArray(data)) {
    for (const item of data) {
      const found = extractVideoUrl(item);
      if (found) return found;
    }
    return null;
  }
  if (typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (obj.video) {
      const nested = extractVideoUrl(obj.video);
      if (nested) return nested;
    }
    if (typeof obj.url === 'string' && obj.url.startsWith('http')) {
      return obj.url;
    }
    if (typeof obj.path === 'string' && obj.path.startsWith('http')) {
      return obj.path;
    }
    for (const val of Object.values(obj)) {
      const found = extractVideoUrl(val);
      if (found) return found;
    }
  }
  return null;
}

export function friendlyVideoError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || 'Erro desconhecido');
  const lower = raw.toLowerCase();

  if (lower.includes('quota') || lower.includes('zerogpu') || lower.includes('429') || lower.includes('rate limit')) {
    return 'A cota gratuita anônima do Hugging Face atingiu o limite no momento. Crie uma conta gratuita no Hugging Face (sem cartão), gere um Token de leitura (hf_...) e cole nas configurações acima — ou tente trocar para outro servidor na lista.';
  }
  if (lower.includes('sleeping') || lower.includes('paused') || lower.includes('building') || lower.includes('runtime error')) {
    return 'Este servidor gratuito do Hugging Face está dormindo ou reiniciando agora. Tente escolher outro servidor na lista acima e gerar novamente.';
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('load failed')) {
    return 'Sem conexão com o servidor de vídeo. Verifique sua internet ou tente outro servidor na lista.';
  }
  if (lower.includes('401') || lower.includes('403') || lower.includes('unauthorized')) {
    return 'O token do Hugging Face parece inválido ou expirado. Limpe o campo do token ou cole um token válido (hf_...).';
  }
  return `Não foi possível gerar o vídeo agora: ${raw}`;
}

export async function generateAvatarVideo(
  options: GenerateAvatarVideoOptions
): Promise<GeneratedVideoResult> {
  const {
    imageBlob,
    prompt,
    spaceId,
    hfToken,
    durationSeconds = 4,
    onStatus,
  } = options;

  const cleanSpace = spaceId.trim();
  const cleanToken = hfToken?.trim();

  onStatus?.(`Conectando ao servidor gratuito (${cleanSpace})...`);

  const clientOptions = cleanToken
    ? { token: cleanToken as `hf_${string}` }
    : undefined;

  const client = await Client.connect(cleanSpace, clientOptions);

  onStatus?.('Lendo parâmetros da IA de vídeo...');
  const apiInfo = (await client.view_api()) as unknown as GradioApiInfo;
  const best = pickBestEndpoint(apiInfo);

  if (!best) {
    throw new Error(
      `O Space "${cleanSpace}" não expôs um endpoint compatível de Imagem para Vídeo.`
    );
  }

  const params = best.info.parameters || [];
  let imageAssigned = false;
  let promptAssigned = false;

  const args: unknown[] = params.map((param) => {
    if (!imageAssigned && isImageParam(param)) {
      imageAssigned = true;
      return handle_file(imageBlob);
    }
    if (!promptAssigned && isTextPromptParam(param)) {
      promptAssigned = true;
      return prompt;
    }
    if (isNegativePromptParam(param)) {
      return typeof param.parameter_default === 'string' && param.parameter_default.length > 0
        ? param.parameter_default
        : DEFAULT_NEGATIVE_PROMPT;
    }
    if (isDurationParam(param)) {
      return durationSeconds;
    }
    if (param.parameter_has_default) {
      return param.parameter_default;
    }
    // Safe fallbacks for required fields without defaults
    const comp = (param.component || '').toLowerCase();
    if (comp === 'checkbox') return true;
    if (comp === 'number' || comp === 'slider') return 4;
    if (comp === 'textbox' || comp === 'textarea') return '';
    return null;
  });

  onStatus?.('Animando avatar na fila gratuita (pode levar 40s a 2min)...');

  const result = await client.predict(best.endpoint, args);
  const videoUrl = extractVideoUrl(result?.data);

  if (!videoUrl) {
    throw new Error('A IA concluiu a execução, mas não retornou a URL do vídeo MP4.');
  }

  onStatus?.('Baixando vídeo MP4 gerado...');
  const headers: Record<string, string> = {};
  if (cleanToken) {
    headers.Authorization = `Bearer ${cleanToken}`;
  }

  const resp = await fetch(videoUrl, { headers });
  if (!resp.ok) {
    throw new Error(`Falha ao baixar o vídeo gerado (HTTP ${resp.status}).`);
  }

  const rawBlob = await resp.blob();
  const mimeType = rawBlob.type && rawBlob.type.startsWith('video/') ? rawBlob.type : 'video/mp4';
  const finalBlob = rawBlob.type === mimeType ? rawBlob : new Blob([rawBlob], { type: mimeType });
  const objectUrl = URL.createObjectURL(finalBlob);

  return {
    blob: finalBlob,
    mimeType,
    objectUrl,
    spaceUsed: cleanSpace,
  };
}
