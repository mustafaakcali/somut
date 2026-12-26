export type WorkspaceView = "post" | "reels" | "adapt" | "library" | "brand";

export type PlatformId =
  | "instagram_post"
  | "instagram_reels"
  | "instagram_story"
  | "facebook"
  | "x"
  | "linkedin"
  | "tiktok"
  | "youtube_shorts";

export type AspectRatioId = "1:1" | "4:5" | "9:16" | "16:9" | "4:3";

export type MotionPreset = "zoom-in" | "zoom-out" | "pan-left" | "pan-right" | "static";

export type ImageFilterId = "normal" | "warm" | "cool" | "cinematic" | "mono" | "contrast";

export type CanvasFontId = "outfit" | "plus-jakarta" | "mono";

export type TextAlignId = "left" | "center" | "right";

export type VerticalAlignId = "top" | "center" | "bottom";

export type DraftStatus = "draft" | "ready" | "scheduled";

export interface PlatformSpec {
  id: PlatformId;
  label: string;
  shortLabel: string;
  defaultRatio: AspectRatioId;
  supportedRatios: AspectRatioId[];
  maxChars: number;
  recommendedHashtags: string;
  category: "post" | "video";
}

export interface StudioBackground {
  id: string;
  name: string;
  type: "image" | "gradient";
  src?: string;
  gradientCss?: string;
  gradientStops?: [string, string];
  defaultTextColor: string;
  defaultScrimOpacity: number;
  tag: string;
}

export interface ImageTransformConfig {
  scale: number; // 0.3 to 2.5
  rotation: number; // 0 to 360 degrees
  offsetX: number; // -100 to 100 (% of width)
  offsetY: number; // -100 to 100 (% of height)
  flipX: boolean;
  flipY: boolean;
  fitMode?: "contain" | "cover";
  brightness: number; // 50 to 180
  contrast: number; // 50 to 180
  saturation: number; // 0 to 200
  sepia: number; // 0 to 100
  grayscale: number; // 0 to 100
  blur: number; // 0 to 12 px
  hueRotate: number; // -180 to 180 deg
  vignette: number; // 0 to 100 %
  opacity: number; // 10 to 100 %
  bgFill: string;
}

export interface CanvasPhotoLayer {
  id: string;
  name: string;
  src: string;
  visible: boolean;
  naturalWidth?: number;
  naturalHeight?: number;
  transform: ImageTransformConfig;
  filter?: ImageFilterId;
}

export interface PostCanvasConfig {
  aspectRatio: AspectRatioId;
  backgroundId: string;
  customImageUrl: string | null;
  imageZoom: number;
  imageTransform?: ImageTransformConfig;
  layers?: CanvasPhotoLayer[];
  filter: ImageFilterId;
  scrimOpacity: number;
  scrimColor: string;
  kicker: string;
  headline: string;
  subheadline: string;
  cta: string;
  handle: string;
  showHandle: boolean;
  showCta: boolean;
  font: CanvasFontId;
  headlineSize: number;
  textColor: string;
  accentColor: string;
  textAlign: TextAlignId;
  verticalAlign: VerticalAlignId;
}

export interface PostDraftContent {
  topic: string;
  tone: string;
  audience: string;
  goal: string;
  length: string;
  hook: string;
  caption: string;
  hashtags: string[];
  visualNote: string;
  bestTime: string;
  variations: Array<{ label: string; caption: string }>;
}

export interface ReelScene {
  id: string;
  role: string;
  durationSec: number;
  headline: string;
  subtitle: string;
  voiceover: string;
  bRollNote: string;
  motion: MotionPreset;
  backgroundId: string;
  customMediaUrl: string | null;
  customMediaType: "image" | "video" | null;
  imageTransform?: ImageTransformConfig;
  scrimOpacity: number;
  accentColor: string;
}

export interface ReelProject {
  title: string;
  platform: PlatformId;
  aspectRatio: AspectRatioId;
  concept: string;
  hookLine: string;
  musicMood: string;
  caption: string;
  hashtags: string[];
  cta: string;
  tone: string;
  audience: string;
  targetDuration: number;
  scenes: ReelScene[];
}

export interface AdaptedPostItem {
  platform: string;
  headline: string;
  caption: string;
  hashtags: string[];
  cta: string;
  formatTip: string;
}

export interface BrandKit {
  brandName: string;
  handle: string;
  sector: string;
  tone: string;
  audience: string;
  voiceNotes: string;
  primaryColor: string;
  accentColor: string;
  defaultFont: CanvasFontId;
  defaultHashtags: string;
}

export interface SavedDraft {
  id: string;
  type: "post" | "reels" | "adapt";
  title: string;
  platform: PlatformId;
  status: DraftStatus;
  updatedAt: string;
  thumbnailUrl?: string;
  postData?: {
    platform: PlatformId;
    content: PostDraftContent;
    canvas: PostCanvasConfig;
  };
  reelData?: ReelProject;
  adaptData?: {
    idea: string;
    tone: string;
    items: AdaptedPostItem[];
  };
}
