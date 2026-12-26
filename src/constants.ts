import {
  AspectRatioId,
  BrandKit,
  CanvasFontId,
  ImageFilterId,
  ImageTransformConfig,
  MotionPreset,
  PlatformId,
  PlatformSpec,
  PostCanvasConfig,
  PostDraftContent,
  ReelProject,
  SavedDraft,
  StudioBackground,
} from "./types";

export const DEFAULT_IMAGE_TRANSFORM: ImageTransformConfig = {
  scale: 1,
  rotation: 0,
  offsetX: 0,
  offsetY: 0,
  flipX: false,
  flipY: false,
  fitMode: "cover",
  brightness: 100,
  contrast: 100,
  saturation: 100,
  sepia: 0,
  grayscale: 0,
  blur: 0,
  hueRotate: 0,
  vignette: 0,
  opacity: 100,
  bgFill: "#111315",
};

export function buildImageFilterCss(
  transform?: Partial<ImageTransformConfig>,
  presetFilter?: ImageFilterId
): string {
  const parts: string[] = [];
  if (presetFilter) {
    const preset = IMAGE_FILTERS.find((f) => f.id === presetFilter);
    if (preset && preset.css !== "none") {
      parts.push(preset.css);
    }
  }
  if (transform) {
    if (transform.brightness !== undefined && transform.brightness !== 100) {
      parts.push(`brightness(${transform.brightness / 100})`);
    }
    if (transform.contrast !== undefined && transform.contrast !== 100) {
      parts.push(`contrast(${transform.contrast / 100})`);
    }
    if (transform.saturation !== undefined && transform.saturation !== 100) {
      parts.push(`saturate(${transform.saturation / 100})`);
    }
    if (transform.sepia !== undefined && transform.sepia > 0) {
      parts.push(`sepia(${transform.sepia / 100})`);
    }
    if (transform.grayscale !== undefined && transform.grayscale > 0) {
      parts.push(`grayscale(${transform.grayscale / 100})`);
    }
    if (transform.hueRotate !== undefined && transform.hueRotate !== 0) {
      parts.push(`hue-rotate(${transform.hueRotate}deg)`);
    }
    if (transform.blur !== undefined && transform.blur > 0) {
      parts.push(`blur(${transform.blur}px)`);
    }
  }
  return parts.length > 0 ? parts.join(" ") : "none";
}

export function resolveImageTransform(
  transform?: Partial<ImageTransformConfig>,
  fallbackScale = 1
): ImageTransformConfig {
  return {
    ...DEFAULT_IMAGE_TRANSFORM,
    scale: fallbackScale,
    ...transform,
  };
}

export function computeLayerBaseBoxPct(
  naturalW: number | undefined,
  naturalH: number | undefined,
  canvasW: number,
  canvasH: number,
  fitMode: "contain" | "cover" = "contain"
): { widthPct: number; heightPct: number } {
  if (!naturalW || !naturalH || naturalW <= 0 || naturalH <= 0 || canvasW <= 0 || canvasH <= 0) {
    return { widthPct: 100, heightPct: 100 };
  }
  const imgR = naturalW / naturalH;
  const canR = canvasW / canvasH;
  if (fitMode === "contain") {
    if (imgR > canR) {
      return { widthPct: 100, heightPct: (canR / imgR) * 100 };
    }
    return { widthPct: (imgR / canR) * 100, heightPct: 100 };
  }
  if (imgR > canR) {
    return { widthPct: (imgR / canR) * 100, heightPct: 100 };
  }
  return { widthPct: 100, heightPct: (canR / imgR) * 100 };
}

export const PLATFORM_SPECS: PlatformSpec[] = [
  {
    id: "instagram_post",
    label: "Instagram Gönderi",
    shortLabel: "Instagram",
    defaultRatio: "4:5",
    supportedRatios: ["4:5", "1:1", "16:9"],
    maxChars: 2200,
    recommendedHashtags: "5–10 etiket",
    category: "post",
  },
  {
    id: "instagram_reels",
    label: "Instagram Reels",
    shortLabel: "Reels",
    defaultRatio: "9:16",
    supportedRatios: ["9:16"],
    maxChars: 2200,
    recommendedHashtags: "4–8 etiket",
    category: "video",
  },
  {
    id: "instagram_story",
    label: "Instagram Hikaye",
    shortLabel: "Hikaye",
    defaultRatio: "9:16",
    supportedRatios: ["9:16"],
    maxChars: 220,
    recommendedHashtags: "1–3 etiket",
    category: "post",
  },
  {
    id: "facebook",
    label: "Facebook Gönderi",
    shortLabel: "Facebook",
    defaultRatio: "16:9",
    supportedRatios: ["16:9", "1:1", "4:5", "4:3"],
    maxChars: 5000,
    recommendedHashtags: "2–5 etiket",
    category: "post",
  },
  {
    id: "x",
    label: "X (Twitter)",
    shortLabel: "X",
    defaultRatio: "16:9",
    supportedRatios: ["16:9", "1:1", "4:3"],
    maxChars: 280,
    recommendedHashtags: "1–2 etiket",
    category: "post",
  },
  {
    id: "linkedin",
    label: "LinkedIn Gönderi",
    shortLabel: "LinkedIn",
    defaultRatio: "4:5",
    supportedRatios: ["4:5", "1:1", "16:9"],
    maxChars: 3000,
    recommendedHashtags: "3–5 etiket",
    category: "post",
  },
  {
    id: "tiktok",
    label: "TikTok Video",
    shortLabel: "TikTok",
    defaultRatio: "9:16",
    supportedRatios: ["9:16"],
    maxChars: 2200,
    recommendedHashtags: "3–6 etiket",
    category: "video",
  },
  {
    id: "youtube_shorts",
    label: "YouTube Shorts",
    shortLabel: "Shorts",
    defaultRatio: "9:16",
    supportedRatios: ["9:16", "16:9"],
    maxChars: 500,
    recommendedHashtags: "3–5 etiket",
    category: "video",
  },
];

export const PLATFORM_MAP: Record<PlatformId, PlatformSpec> = Object.fromEntries(
  PLATFORM_SPECS.map((spec) => [spec.id, spec])
) as Record<PlatformId, PlatformSpec>;

export const ASPECT_RATIO_DIMENSIONS: Record<
  AspectRatioId,
  { width: number; height: number; exportW: number; exportH: number; label: string }
> = {
  "1:1": { width: 1, height: 1, exportW: 1080, exportH: 1080, label: "1:1 Kare" },
  "4:5": { width: 4, height: 5, exportW: 1080, exportH: 1350, label: "4:5 Dikey" },
  "9:16": { width: 9, height: 16, exportW: 1080, exportH: 1920, label: "9:16 Reels" },
  "16:9": { width: 16, height: 9, exportW: 1280, exportH: 720, label: "16:9 Yatay" },
  "4:3": { width: 4, height: 3, exportW: 1200, exportH: 900, label: "4:3 Klasik" },
};

export const STUDIO_BACKGROUNDS: StudioBackground[] = [
  {
    id: "bg_workspace",
    name: "Minimal Masa",
    type: "image",
    src: "/src/assets/images/bg_minimal_workspace_1798303625496.jpg",
    defaultTextColor: "#FFFFFF",
    defaultScrimOpacity: 0.45,
    tag: "Editoryal",
  },
  {
    id: "bg_urban",
    name: "Altın Saat",
    type: "image",
    src: "/src/assets/images/bg_urban_lifestyle_1798303626535.jpg",
    defaultTextColor: "#FFFFFF",
    defaultScrimOpacity: 0.5,
    tag: "Yaşam Tarzı",
  },
  {
    id: "bg_travertine",
    name: "Traverten Stüdyo",
    type: "image",
    src: "/src/assets/images/bg_product_travertine_1798303627268.jpg",
    defaultTextColor: "#FFFFFF",
    defaultScrimOpacity: 0.42,
    tag: "Ürün",
  },
  {
    id: "bg_studio",
    name: "Tasarım Ofisi",
    type: "image",
    src: "/src/assets/images/bg_creative_studio_1798303628361.jpg",
    defaultTextColor: "#FFFFFF",
    defaultScrimOpacity: 0.48,
    tag: "Mimari",
  },
  {
    id: "bg_cobalt",
    name: "Buzlu Cam",
    type: "image",
    src: "/src/assets/images/bg_abstract_cobalt_1798303627866.jpg",
    defaultTextColor: "#FFFFFF",
    defaultScrimOpacity: 0.25,
    tag: "Soyut",
  },
  {
    id: "grad_obsidian",
    name: "Mat Antrasit",
    type: "gradient",
    gradientCss: "linear-gradient(155deg, #111315 0%, #242A33 100%)",
    gradientStops: ["#111315", "#242A33"],
    defaultTextColor: "#FFFFFF",
    defaultScrimOpacity: 0,
    tag: "Düz Zemin",
  },
  {
    id: "grad_cobalt",
    name: "Gece Kobaltı",
    type: "gradient",
    gradientCss: "linear-gradient(145deg, #0F172A 0%, #1D4ED8 100%)",
    gradientStops: ["#0F172A", "#1D4ED8"],
    defaultTextColor: "#FFFFFF",
    defaultScrimOpacity: 0,
    tag: "Düz Zemin",
  },
  {
    id: "grad_stone",
    name: "Açık Kağıt",
    type: "gradient",
    gradientCss: "linear-gradient(160deg, #F5F5F2 0%, #E5E7E2 100%)",
    gradientStops: ["#F5F5F2", "#E5E7E2"],
    defaultTextColor: "#111315",
    defaultScrimOpacity: 0,
    tag: "Açık Zemin",
  },
];

export const IMAGE_FILTERS: Array<{ id: ImageFilterId; label: string; css: string }> = [
  { id: "normal", label: "Doğal", css: "none" },
  { id: "warm", label: "Sıcak", css: "sepia(0.18) saturate(1.18) brightness(1.03)" },
  { id: "cool", label: "Soğuk", css: "saturate(0.92) contrast(1.06) hue-rotate(-8deg)" },
  { id: "cinematic", label: "Sinematik", css: "contrast(1.16) saturate(0.86) brightness(0.92)" },
  { id: "mono", label: "Siyah-Beyaz", css: "grayscale(1) contrast(1.12)" },
  { id: "contrast", label: "Canlı", css: "contrast(1.14) saturate(1.22)" },
];

export const FONT_OPTIONS: Array<{ id: CanvasFontId; label: string; css: string }> = [
  { id: "outfit", label: "Outfit (Modern)", css: '"Outfit", "Plus Jakarta Sans", sans-serif' },
  { id: "plus-jakarta", label: "Plus Jakarta (Temiz)", css: '"Plus Jakarta Sans", sans-serif' },
  { id: "mono", label: "JetBrains Mono", css: '"JetBrains Mono", monospace' },
];

export const MOTION_LABELS: Record<MotionPreset, string> = {
  "zoom-in": "Yakınlaş",
  "zoom-out": "Uzaklaş",
  "pan-left": "Sola Kaydır",
  "pan-right": "Sağa Kaydır",
  static: "Sabit",
};

export const TONE_OPTIONS = [
  "Doğal ve güven veren",
  "Enerjik ve samimi",
  "Profesyonel ve kurumsal",
  "Kısa, net ve vurucu",
  "İlham verici ve hikaye odaklı",
  "Eğitici ve açıklayıcı",
];

export const GOAL_OPTIONS = [
  "Etkileşim ve yorum almak",
  "Kaydedilme ve paylaşım",
  "Web sitesine trafik",
  "Ürün veya hizmet tanıtımı",
  "Topluluk büyütmek",
];

export const DEFAULT_BRAND_KIT: BrandKit = {
  brandName: "SoMuT",
  handle: "@somut",
  sector: "Dijital Tasarım & İçerik",
  tone: "Doğal ve güven veren",
  audience: "Markalar, girişimciler ve içerik üreticileri",
  voiceNotes: "Kısa cümleler kullan, abartılı pazarlama kalıplarından kaçın, somut değer sun.",
  primaryColor: "#111315",
  accentColor: "#2563EB",
  defaultFont: "outfit",
  defaultHashtags: "#sosyalmedya #içeriküretimi #dijitalpazarlama #tasarım",
};

export const INITIAL_POST_CONTENT: PostDraftContent = {
  topic: "Sosyal medya içeriklerinde tutarlılık neden takipçi kazanmaktan daha önemlidir?",
  tone: "Doğal ve güven veren",
  audience: "Girişimciler ve küçük marka sahipleri",
  goal: "Kaydedilme ve paylaşım",
  length: "Orta",
  hook: "Herkesin her gün paylaşım yapması gerekmiyor; hatırlanması gerekiyor.",
  caption:
    "Algoritma değişebilir ama net bir görsel dil ve düzenli yayın ritmi her zaman çalışır.\n\nHaftada 3 güçlü içerik, her gün aceleyle hazırlanan 7 gönderiden daha fazla güven inşa eder. Bugün kendi içerik planında tek bir format belirle ve önümüzdeki 4 hafta boyunca o çizgide kal.",
  hashtags: ["#sosyalmedya", "#içerikstratejisi", "#markabilinirliği", "#üretkenlik", "#dijital"],
  visualNote: "Doğal gün ışıklı sade masa kompozisyonu; başlık orta-alt alanda yüksek kontrastla.",
  bestTime: "Salı veya Perşembe, 19:00 – 21:00",
  variations: [
    {
      label: "Kısa ve net",
      caption:
        "Her gün paylaşım yapmak zorunda değilsin. Okuyucunun seni ilk bakışta tanıyacağı sade bir ritim ve net bir mesaj çok daha etkili.",
    },
    {
      label: "Sohbet başlatan",
      caption:
        "Sence içerik üretiminde en çok hangisi zorluyor: fikir bulmak mı, yoksa düzenli devam edebilmek mi? Yorumlarda paylaş.",
    },
  ],
};

export const INITIAL_POST_CANVAS: PostCanvasConfig = {
  aspectRatio: "4:5",
  backgroundId: "bg_workspace",
  customImageUrl: null,
  imageZoom: 1,
  layers: [],
  filter: "normal",
  scrimOpacity: 0.5,
  scrimColor: "#0D0F12",
  kicker: "İçerik Notları",
  headline: "Tutarlılık, her gün paylaşmaktan değerlidir.",
  subheadline: "Haftada 3 güçlü gönderi ile tanınan bir görsel dil kur.",
  cta: "Kaydet & Uygula",
  handle: "@somut",
  showHandle: false,
  showCta: false,
  font: "outfit",
  headlineSize: 58,
  textColor: "#FFFFFF",
  accentColor: "#2563EB",
  textAlign: "left",
  verticalAlign: "bottom",
};

export const INITIAL_REEL_PROJECT: ReelProject = {
  title: "3 Saniyede Dikkat Çeken Reels Yapısı",
  platform: "instagram_reels",
  aspectRatio: "9:16",
  concept: "İlk 3 saniyede net kanca, ortada 3 somut adım ve sade bir kapanış çağrısı.",
  hookLine: "İzleyicilerin %70'i videonun ilk 3 saniyesinde karar veriyor.",
  musicMood: "Sade, ritmik lo-fi veya modern enstrümantal",
  caption:
    "Reels izlenmelerini artırmak için daha fazla efekt değil, daha net bir ilk sahne gerekir. Bu 4 adımlık şablonu bir sonraki çekiminde dene.",
  hashtags: ["#reelsipuçları", "#kısavideo", "#içeriküretimi", "#instagramreels"],
  cta: "Bu akışı kaydet ve bir sonraki videoda dene.",
  tone: "Enerjik ve akıcı",
  audience: "İçerik üreticileri ve markalar",
  targetDuration: 18,
  scenes: [
    {
      id: "scene_1",
      role: "Kanca",
      durationSec: 3.5,
      headline: "İlk 3 saniyede yakala",
      subtitle: "İzleyici kaydırmadan önce net bir vaat sun.",
      voiceover: "İzleyicilerin çoğu videonun ilk üç saniyesinde karar veriyor.",
      bRollNote: "Hızlı açılış veya şehir hareketli plan",
      motion: "zoom-in",
      backgroundId: "bg_cobalt",
      customMediaUrl: null,
      customMediaType: null,
      scrimOpacity: 0.35,
      accentColor: "#2563EB",
    },
    {
      id: "scene_2",
      role: "Sorun",
      durationSec: 4.5,
      headline: "Uzun girişleri kes",
      subtitle: "Merhaba diyerek başlama, doğrudan konuya gir.",
      voiceover: "Uzun girişleri çıkarıp doğrudan izleyicinin merak ettiği cümleyle başla.",
      bRollNote: "Doğal ışıklı çalışma masası, yakın plan",
      motion: "pan-right",
      backgroundId: "bg_urban",
      customMediaUrl: null,
      customMediaType: null,
      scrimOpacity: 0.55,
      accentColor: "#2563EB",
    },
    {
      id: "scene_3",
      role: "Çözüm",
      durationSec: 5,
      headline: "Tek fikir, sade ekran",
      subtitle: "Her sahnede en fazla 6-8 kelimelik başlık kullan.",
      voiceover: "Her sahnede tek bir fikir ver ve ekranda kolay okunan kısa başlıklar kullan.",
      bRollNote: "Sade tasarım stüdyosu veya ürün pozu",
      motion: "zoom-out",
      backgroundId: "bg_workspace",
      customMediaUrl: null,
      customMediaType: null,
      scrimOpacity: 0.55,
      accentColor: "#2563EB",
    },
    {
      id: "scene_4",
      role: "Çağrı",
      durationSec: 4,
      headline: "Kaydet ve uygula",
      subtitle: "Bir sonraki Reels kurgunda bu yapıyı dene.",
      voiceover: "Bu yapıyı kaydet ve bir sonraki videonda hemen dene.",
      bRollNote: "Minimal kapanış karesi",
      motion: "zoom-in",
      backgroundId: "bg_studio",
      customMediaUrl: null,
      customMediaType: null,
      scrimOpacity: 0.52,
      accentColor: "#2563EB",
    },
  ],
};

export const INITIAL_SAVED_DRAFTS: SavedDraft[] = [
  {
    id: "draft_welcome_post",
    type: "post",
    title: "Tutarlılık, her gün paylaşmaktan değerlidir.",
    platform: "instagram_post",
    status: "ready",
    updatedAt: "2026-12-26T08:00:00.000Z",
    thumbnailUrl: "/src/assets/images/bg_minimal_workspace_1798303625496.jpg",
    postData: {
      platform: "instagram_post",
      content: INITIAL_POST_CONTENT,
      canvas: INITIAL_POST_CANVAS,
    },
  },
  {
    id: "draft_welcome_reel",
    type: "reels",
    title: "3 Saniyede Dikkat Çeken Reels Yapısı",
    platform: "instagram_reels",
    status: "draft",
    updatedAt: "2026-12-25T16:30:00.000Z",
    thumbnailUrl: "/src/assets/images/bg_abstract_cobalt_1798303627866.jpg",
    reelData: INITIAL_REEL_PROJECT,
  },
];
