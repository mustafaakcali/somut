import {
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  ThumbsUp,
  Repeat2,
  Share,
} from "lucide-react";
import {
  BrandKit,
  ImageTransformConfig,
  PlatformId,
  PostCanvasConfig,
  PostDraftContent,
} from "../types";
import { CanvasTextFieldId, PostCanvasPreview } from "./PostCanvasPreview";

interface SocialPreviewFrameProps {
  platform: PlatformId;
  brandKit: BrandKit;
  canvas: PostCanvasConfig;
  content: PostDraftContent;
  interactive?: boolean;
  photoSelected?: boolean;
  onSelectPhoto?: (selected: boolean) => void;
  onTransformChange?: (patch: Partial<ImageTransformConfig>) => void;
  selectedLayerId?: string | null;
  onSelectLayer?: (layerId: string | null) => void;
  onLayerTransformChange?: (layerId: string, patch: Partial<ImageTransformConfig>) => void;
  onSelectText?: (field: CanvasTextFieldId) => void;
}

export function SocialPreviewFrame({
  platform,
  brandKit,
  canvas,
  content,
  interactive = false,
  photoSelected = false,
  onSelectPhoto,
  onTransformChange,
  selectedLayerId,
  onSelectLayer,
  onLayerTransformChange,
  onSelectText,
}: SocialPreviewFrameProps) {
  const fullCaption = [
    content.caption.trim(),
    content.hashtags.length > 0 ? content.hashtags.join(" ") : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const avatarLetter = (brandKit.brandName || "S").slice(0, 1).toUpperCase();

  // Vertical full-screen social preview for Story / Reels / TikTok / Shorts
  if (
    platform === "instagram_story" ||
    platform === "instagram_reels" ||
    platform === "tiktok" ||
    platform === "youtube_shorts"
  ) {
    return (
      <div className="mx-auto w-full max-w-[330px] relative rounded-[26px] border border-white/15 bg-black shadow-2xl">
        <PostCanvasPreview
          config={canvas}
          className="w-full rounded-[26px]"
          interactive={interactive}
          photoSelected={photoSelected}
          onSelectPhoto={onSelectPhoto}
          onTransformChange={onTransformChange}
          selectedLayerId={selectedLayerId}
          onSelectLayer={onSelectLayer}
          onLayerTransformChange={onLayerTransformChange}
          onSelectText={onSelectText}
        />
        <div className="absolute right-3 bottom-20 flex flex-col items-center gap-4 text-white/90 pointer-events-none z-10">
          <div className="flex flex-col items-center gap-1">
            <Heart className="h-5 w-5" />
            <span className="text-[11px] font-mono-tabular">1,4B</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <MessageCircle className="h-5 w-5" />
            <span className="text-[11px] font-mono-tabular">84</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Send className="h-5 w-5" />
          </div>
        </div>
        <div
          onClick={(e) => {
            if (interactive && onSelectText) {
              e.stopPropagation();
              onSelectText("caption");
            }
          }}
          title={interactive && onSelectText ? "Açıklamayı düzenlemek için tıklayın" : undefined}
          className={`absolute left-3 right-14 bottom-4 text-white z-10 ${
            interactive && onSelectText
              ? "pointer-events-auto cursor-text rounded-md px-1.5 py-1 -mx-1.5 hover:bg-white/15 transition-colors"
              : "pointer-events-none"
          }`}
        >
          <p className="text-xs font-semibold">{brandKit.handle || "@somut"}</p>
          <p className="text-[11px] text-white/85 line-clamp-2 mt-0.5 leading-snug">
            {content.hook || content.caption}
          </p>
        </div>
      </div>
    );
  }

  // Feed Card chrome (Instagram, Facebook, X, LinkedIn)
  return (
    <div className="mx-auto w-full max-w-[440px] rounded-xl bg-white border border-[#E5E7EB] shadow-lg text-[#111315]">
      <div className="flex items-center gap-3 px-4 py-3">
        <div
          className="h-9 w-9 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
          style={{ backgroundColor: brandKit.accentColor || "#2563EB" }}
        >
          {avatarLetter}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-tight truncate">
            {brandKit.brandName || "Markanız"}
          </p>
          <p className="text-xs text-[#6B7280] leading-tight truncate">
            {platform === "x"
              ? `${brandKit.handle || "@marka"} · Şimdi`
              : platform === "linkedin"
                ? `${brandKit.sector || "Marka Sayfası"} · Şimdi`
                : `${brandKit.handle || "@marka"} · Önizleme`}
          </p>
        </div>
      </div>

      {platform !== "instagram_post" && (
        <div
          onClick={(e) => {
            if (interactive && onSelectText) {
              e.stopPropagation();
              onSelectText("caption");
            }
          }}
          title={interactive && onSelectText ? "Açıklamayı düzenlemek için tıklayın" : undefined}
          className={`px-4 pb-3 ${
            interactive && onSelectText
              ? "cursor-text rounded hover:bg-[#F7F7F5] transition-colors"
              : ""
          }`}
        >
          <p className="text-[13.5px] leading-relaxed whitespace-pre-line text-[#1F242B]">
            {fullCaption.slice(0, platform === "x" ? 320 : 480)}
            {fullCaption.length > (platform === "x" ? 320 : 480) ? "…" : ""}
          </p>
        </div>
      )}

      <div className={platform === "x" ? "px-4 pb-3" : ""}>
        <PostCanvasPreview
          config={canvas}
          interactive={interactive}
          photoSelected={photoSelected}
          onSelectPhoto={onSelectPhoto}
          onTransformChange={onTransformChange}
          selectedLayerId={selectedLayerId}
          onSelectLayer={onSelectLayer}
          onLayerTransformChange={onLayerTransformChange}
          onSelectText={onSelectText}
          className={platform === "x" ? "w-full rounded-xl shadow-none border border-[#E5E7EB]" : "w-full shadow-none"}
        />
      </div>

      <div className="flex items-center justify-between px-4 py-2.5 border-t border-[#F1F2F4] text-[#4B5563]">
        {platform === "instagram_post" ? (
          <>
            <div className="flex items-center gap-4">
              <Heart className="h-5 w-5" strokeWidth={1.7} />
              <MessageCircle className="h-5 w-5" strokeWidth={1.7} />
              <Send className="h-5 w-5" strokeWidth={1.7} />
            </div>
            <Bookmark className="h-5 w-5" strokeWidth={1.7} />
          </>
        ) : platform === "x" ? (
          <>
            <MessageCircle className="h-4 w-4" strokeWidth={1.7} />
            <Repeat2 className="h-4 w-4" strokeWidth={1.7} />
            <Heart className="h-4 w-4" strokeWidth={1.7} />
            <Share className="h-4 w-4" strokeWidth={1.7} />
          </>
        ) : (
          <>
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <ThumbsUp className="h-4 w-4" strokeWidth={1.7} />
              <span>Beğen</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <MessageCircle className="h-4 w-4" strokeWidth={1.7} />
              <span>Yorum Yap</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <Share className="h-4 w-4" strokeWidth={1.7} />
              <span>Paylaş</span>
            </div>
          </>
        )}
      </div>

      {platform === "instagram_post" && (
        <div
          onClick={(e) => {
            if (interactive && onSelectText) {
              e.stopPropagation();
              onSelectText("caption");
            }
          }}
          title={interactive && onSelectText ? "Açıklamayı düzenlemek için tıklayın" : undefined}
          className={`px-4 pb-4 text-[13px] leading-relaxed text-[#1F242B] ${
            interactive && onSelectText
              ? "cursor-text rounded-b-xl hover:bg-[#F7F7F5] transition-colors"
              : ""
          }`}
        >
          <p className="whitespace-pre-line line-clamp-5">
            <span className="font-semibold mr-1.5">
              {(brandKit.handle || "marka").replace(/^@/, "")}
            </span>
            {fullCaption}
          </p>
        </div>
      )}
    </div>
  );
}
