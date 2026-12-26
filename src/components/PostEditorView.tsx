import { useEffect, useRef, useState } from "react";
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Copy,
  Upload,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  Move,
  RefreshCcw,
  Check,
  SlidersHorizontal,
  Trash2,
  Plus,
  Layers,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  ASPECT_RATIO_DIMENSIONS,
  DEFAULT_IMAGE_TRANSFORM,
  FONT_OPTIONS,
  IMAGE_FILTERS,
  PLATFORM_MAP,
  PLATFORM_SPECS,
  STUDIO_BACKGROUNDS,
  resolveImageTransform,
} from "../constants";
import {
  AspectRatioId,
  BrandKit,
  CanvasFontId,
  CanvasPhotoLayer,
  ImageFilterId,
  ImageTransformConfig,
  PlatformId,
  PostCanvasConfig,
  PostDraftContent,
  TextAlignId,
  VerticalAlignId,
} from "../types";
import {
  UploadedPhoto,
  generateId,
  loadUploadedPhotos,
  measureImageDimensions,
  saveUploadedPhotos,
} from "../utils/storage";
import { ImageTransformModal } from "./ImageTransformModal";
import { CanvasTextFieldId, PostCanvasPreview } from "./PostCanvasPreview";
import { SocialPreviewFrame } from "./SocialPreviewFrame";
import { StudioImage } from "./StudioImage";

interface PostEditorViewProps {
  platform: PlatformId;
  onChangePlatform: (platform: PlatformId) => void;
  content: PostDraftContent;
  onChangeContent: (content: PostDraftContent) => void;
  canvas: PostCanvasConfig;
  onChangeCanvas: (canvas: PostCanvasConfig) => void;
  brandKit: BrandKit;
  onNotify: (type: "success" | "error", text: string) => void;
}

const TEXT_COLORS = ["#FFFFFF", "#111315", "#F3F4F6", "#FEF3C7"];
const ACCENT_COLORS = ["#2563EB", "#111315", "#059669", "#D97706", "#DC2626", "#4F46E5"];

export function PostEditorView({
  platform,
  onChangePlatform,
  content,
  onChangeContent,
  canvas,
  onChangeCanvas,
  brandKit,
  onNotify,
}: PostEditorViewProps) {
  const [rightTab, setRightTab] = useState<"background" | "photo" | "style">("background");
  const [stageMode, setStageMode] = useState<"canvas" | "preview">("preview");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [hashtagInput, setHashtagInput] = useState(content.hashtags.join(" "));
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [modalImageUrl, setModalImageUrl] = useState<string | null>(null);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [uploadedPhotos, setUploadedPhotos] = useState<UploadedPhoto[]>(() =>
    loadUploadedPhotos()
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const layerFileInputRef = useRef<HTMLInputElement>(null);
  const captionInputRef = useRef<HTMLTextAreaElement>(null);
  const kickerInputRef = useRef<HTMLInputElement>(null);
  const headlineInputRef = useRef<HTMLTextAreaElement>(null);
  const subheadlineInputRef = useRef<HTMLTextAreaElement>(null);
  const ctaInputRef = useRef<HTMLInputElement>(null);
  const handleInputRef = useRef<HTMLInputElement>(null);
  const [pendingFocus, setPendingFocus] = useState<{
    field: CanvasTextFieldId;
    seq: number;
  } | null>(null);

  const layers = canvas.layers || [];
  const activeOverlayLayer =
    selectedLayerId && selectedLayerId !== "background"
      ? layers.find((l) => l.id === selectedLayerId) || null
      : null;

  useEffect(() => {
    saveUploadedPhotos(uploadedPhotos);
  }, [uploadedPhotos]);

  useEffect(() => {
    if (!pendingFocus) return;
    const refMap: Record<CanvasTextFieldId, HTMLInputElement | HTMLTextAreaElement | null> = {
      caption: captionInputRef.current,
      kicker: kickerInputRef.current,
      headline: headlineInputRef.current,
      subheadline: subheadlineInputRef.current,
      cta: ctaInputRef.current,
      handle: handleInputRef.current,
    };
    const el = refMap[pendingFocus.field];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.focus({ preventScroll: true });
      const len = el.value.length;
      if (typeof el.setSelectionRange === "function") {
        el.setSelectionRange(len, len);
      }
      setPendingFocus(null);
    }
  }, [pendingFocus, rightTab]);

  const handleSelectPreviewText = (field: CanvasTextFieldId) => {
    setSelectedLayerId(null);
    if (field !== "caption") {
      setRightTab("style");
    }
    setPendingFocus({ field, seq: Date.now() });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedLayerId(null);
        return;
      }
      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedLayerId &&
        selectedLayerId !== "background"
      ) {
        const tag = (document.activeElement?.tagName || "").toLowerCase();
        if (tag === "input" || tag === "textarea" || tag === "select") return;
        const remaining = (canvas.layers || []).filter((l) => l.id !== selectedLayerId);
        onChangeCanvas({ ...canvas, layers: remaining });
        setSelectedLayerId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedLayerId, canvas, onChangeCanvas]);

  const activeBg =
    STUDIO_BACKGROUNDS.find((b) => b.id === canvas.backgroundId) || STUDIO_BACKGROUNDS[0];
  const bgImageUrl = canvas.customImageUrl || (activeBg.type === "image" ? activeBg.src || null : null);
  const activeImageUrl = activeOverlayLayer ? activeOverlayLayer.src : bgImageUrl;
  const bgTransform = resolveImageTransform(canvas.imageTransform, canvas.imageZoom || 1);
  const currentTransform = activeOverlayLayer
    ? resolveImageTransform(activeOverlayLayer.transform, 1)
    : bgTransform;
  const currentFilter: ImageFilterId = activeOverlayLayer
    ? activeOverlayLayer.filter || "normal"
    : canvas.filter;
  const activeLayerIndex = activeOverlayLayer
    ? layers.findIndex((l) => l.id === activeOverlayLayer.id)
    : -1;

  const spec = PLATFORM_MAP[platform];
  const fullCaption = [content.caption.trim(), content.hashtags.join(" ")].filter(Boolean).join("\n\n");
  const charCount = fullCaption.length;
  const overLimit = charCount > spec.maxChars;
  const nearLimit = !overLimit && charCount > spec.maxChars * 0.85;

  const handleSelectPlatform = (next: PlatformId) => {
    onChangePlatform(next);
    const nextSpec = PLATFORM_MAP[next];
    onChangeCanvas({
      ...canvas,
      aspectRatio: nextSpec.defaultRatio,
    });
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify("success", "Metin panoya kopyalandı.");
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onNotify("error", "Panoya kopyalanamadı.");
    }
  };

  const readImageFiles = async (fileList: File[]): Promise<UploadedPhoto[]> => {
    const imageFiles = fileList.filter((f) => f.type.startsWith("image/"));
    if (imageFiles.length === 0) {
      onNotify("error", "Lütfen geçerli bir görsel dosyası (JPG, PNG, WebP) seçin.");
      return [];
    }

    const readOne = (file: File) =>
      new Promise<UploadedPhoto | null>((resolve) => {
        const reader = new FileReader();
        reader.onload = async () => {
          if (typeof reader.result === "string") {
            const dims = await measureImageDimensions(reader.result);
            resolve({
              id: generateId("photo"),
              name: file.name.replace(/\.[^.]+$/, "") || "Fotoğraf",
              dataUrl: reader.result,
              createdAt: new Date().toISOString(),
              naturalWidth: dims?.width,
              naturalHeight: dims?.height,
            });
          } else {
            resolve(null);
          }
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });

    return (await Promise.all(imageFiles.map(readOne))).filter(
      (item): item is UploadedPhoto => item !== null
    );
  };

  const buildLayerFromPhoto = (photo: UploadedPhoto, stackIndex: number): CanvasPhotoLayer => {
    const cascade = (stackIndex % 5) * 4;
    return {
      id: generateId("layer"),
      name: photo.name,
      src: photo.dataUrl,
      visible: true,
      naturalWidth: photo.naturalWidth,
      naturalHeight: photo.naturalHeight,
      filter: "normal",
      transform: {
        ...DEFAULT_IMAGE_TRANSFORM,
        fitMode: "contain",
        scale: 0.62,
        offsetX: stackIndex === 0 ? 0 : cascade - 6,
        offsetY: stackIndex === 0 ? 0 : cascade - 6,
      },
    };
  };

  const handleUploadBackgroundImage = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(ev.target.files || []);
    ev.target.value = "";
    if (fileList.length === 0) return;

    const added = await readImageFiles(fileList);
    if (added.length === 0) return;

    setUploadedPhotos((prev) => [...added, ...prev]);
    const first = added[0];
    onChangeCanvas({
      ...canvas,
      customImageUrl: first.dataUrl,
      imageZoom: 1,
      imageTransform: { ...DEFAULT_IMAGE_TRANSFORM, fitMode: "contain" },
    });
    setSelectedLayerId("background");
    onNotify(
      "success",
      added.length === 1
        ? "Fotoğraf tam boyutuyla arka plan olarak uygulandı."
        : `${added.length} fotoğraf eklendi; ilki arka plan yapıldı.`
    );
  };

  const handleUploadLayerPhotos = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(ev.target.files || []);
    ev.target.value = "";
    if (fileList.length === 0) return;

    const added = await readImageFiles(fileList);
    if (added.length === 0) return;

    setUploadedPhotos((prev) => [...added, ...prev]);
    const existingLayers = canvas.layers || [];
    const createdLayers = added.map((photo, idx) =>
      buildLayerFromPhoto(photo, existingLayers.length + idx)
    );
    const nextLayers = [...existingLayers, ...createdLayers];
    onChangeCanvas({
      ...canvas,
      layers: nextLayers,
    });
    setSelectedLayerId(createdLayers[createdLayers.length - 1].id);
    setRightTab("photo");
    onNotify(
      "success",
      createdLayers.length === 1
        ? `"${createdLayers[0].name}" yeni katman olarak eklendi.`
        : `${createdLayers.length} fotoğraf üst üste katman olarak eklendi.`
    );
  };

  const handleAddPhotoAsLayer = async (photo: UploadedPhoto) => {
    let enriched = photo;
    if (!photo.naturalWidth || !photo.naturalHeight) {
      const dims = await measureImageDimensions(photo.dataUrl);
      if (dims) {
        enriched = { ...photo, naturalWidth: dims.width, naturalHeight: dims.height };
        setUploadedPhotos((prev) =>
          prev.map((item) => (item.id === photo.id ? enriched : item))
        );
      }
    }
    const existingLayers = canvas.layers || [];
    const newLayer = buildLayerFromPhoto(enriched, existingLayers.length);
    onChangeCanvas({
      ...canvas,
      layers: [...existingLayers, newLayer],
    });
    setSelectedLayerId(newLayer.id);
    setRightTab("photo");
    onNotify("success", `"${photo.name}" üst katman olarak eklendi.`);
  };

  const handleSelectUploadedPhotoAsBg = (photo: UploadedPhoto) => {
    onChangeCanvas({
      ...canvas,
      customImageUrl: photo.dataUrl,
      imageZoom: 1,
      imageTransform: { ...DEFAULT_IMAGE_TRANSFORM, fitMode: "contain" },
    });
    setSelectedLayerId("background");
  };

  const handleDeleteUploadedPhoto = (photo: UploadedPhoto) => {
    setUploadedPhotos((prev) => prev.filter((item) => item.id !== photo.id));
    const filteredLayers = (canvas.layers || []).filter((l) => l.src !== photo.dataUrl);
    const removedActiveLayer =
      activeOverlayLayer && activeOverlayLayer.src === photo.dataUrl;
    const isCurrentBg = canvas.customImageUrl === photo.dataUrl;
    if (isCurrentBg || filteredLayers.length !== (canvas.layers || []).length) {
      onChangeCanvas({
        ...canvas,
        customImageUrl: isCurrentBg ? null : canvas.customImageUrl,
        imageTransform: isCurrentBg ? undefined : canvas.imageTransform,
        imageZoom: isCurrentBg ? 1 : canvas.imageZoom,
        layers: filteredLayers,
      });
    }
    if (removedActiveLayer || (isCurrentBg && selectedLayerId === "background")) {
      setSelectedLayerId(null);
    }
    onNotify("success", `"${photo.name}" silindi.`);
  };

  const handleMoveLayer = (layerId: string, dir: 1 | -1) => {
    const list = [...(canvas.layers || [])];
    const idx = list.findIndex((l) => l.id === layerId);
    if (idx === -1) return;
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(target, 0, moved);
    onChangeCanvas({ ...canvas, layers: list });
  };

  const handleToggleLayerVisibility = (layerId: string) => {
    const list = (canvas.layers || []).map((l) =>
      l.id === layerId ? { ...l, visible: !l.visible } : l
    );
    onChangeCanvas({ ...canvas, layers: list });
  };

  const handleDuplicateLayer = (layer: CanvasPhotoLayer) => {
    const copy: CanvasPhotoLayer = {
      ...layer,
      id: generateId("layer"),
      name: `${layer.name} Kopya`,
      transform: {
        ...layer.transform,
        offsetX: Math.max(-100, Math.min(100, layer.transform.offsetX + 5)),
        offsetY: Math.max(-100, Math.min(100, layer.transform.offsetY + 5)),
      },
    };
    const list = [...(canvas.layers || [])];
    const idx = list.findIndex((l) => l.id === layer.id);
    list.splice(idx + 1, 0, copy);
    onChangeCanvas({ ...canvas, layers: list });
    setSelectedLayerId(copy.id);
    onNotify("success", "Katman çoğaltıldı.");
  };

  const handleDeleteLayer = (layerId: string) => {
    const list = (canvas.layers || []).filter((l) => l.id !== layerId);
    onChangeCanvas({ ...canvas, layers: list });
    if (selectedLayerId === layerId) {
      setSelectedLayerId(list.length > 0 ? list[list.length - 1].id : null);
    }
    onNotify("success", "Katman kaldırıldı.");
  };

  const handleLayerTransformChange = (layerId: string, patch: Partial<ImageTransformConfig>) => {
    const list = (canvas.layers || []).map((l) =>
      l.id === layerId
        ? { ...l, transform: { ...resolveImageTransform(l.transform, 1), ...patch } }
        : l
    );
    onChangeCanvas({ ...canvas, layers: list });
  };

  const handleBgTransformChange = (patch: Partial<ImageTransformConfig>) => {
    const merged: ImageTransformConfig = { ...bgTransform, ...patch };
    onChangeCanvas({
      ...canvas,
      imageZoom: merged.scale,
      imageTransform: merged,
    });
  };

  const patchTransform = (patch: Partial<ImageTransformConfig>) => {
    if (activeOverlayLayer) {
      handleLayerTransformChange(activeOverlayLayer.id, patch);
    } else {
      handleBgTransformChange(patch);
    }
  };

  const handleOpenImageEditor = () => {
    if (!activeImageUrl) {
      onNotify("error", "Düzenlenecek bir fotoğraf veya arka plan görseli seçin.");
      return;
    }
    setModalImageUrl(activeImageUrl);
    setEditorModalOpen(true);
  };

  const handleApplyImageTransform = (
    nextTransform: ImageTransformConfig,
    nextFilter?: ImageFilterId
  ) => {
    if (activeOverlayLayer) {
      const list = (canvas.layers || []).map((l) =>
        l.id === activeOverlayLayer.id
          ? { ...l, transform: nextTransform, filter: nextFilter || l.filter }
          : l
      );
      onChangeCanvas({ ...canvas, layers: list });
    } else {
      onChangeCanvas({
        ...canvas,
        imageZoom: nextTransform.scale,
        imageTransform: nextTransform,
        filter: nextFilter || canvas.filter,
      });
    }
    setEditorModalOpen(false);
    onNotify("success", "Fotoğraf düzenlemeleri uygulandı.");
  };

  const syncHashtags = (raw: string) => {
    setHashtagInput(raw);
    const parsed = raw
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => (s.startsWith("#") ? s : `#${s}`));
    onChangeContent({ ...content, hashtags: parsed });
  };

  return (
    <div className="flex flex-col xl:flex-row xl:h-[calc(100vh-4rem)] xl:overflow-hidden bg-[#F6F6F4]">
      {/* Left Panel: Platform & Copy */}
      <section className="w-full xl:w-[356px] shrink-0 bg-white border-b xl:border-b-0 xl:border-r border-[#E6E6E2] flex flex-col xl:min-h-0 xl:overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFEFEB]">
          <h2 className="text-xs font-semibold text-[#111315]">Platform & Metin</h2>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
              Platform
            </label>
            <select
              value={platform}
              onChange={(e) => handleSelectPlatform(e.target.value as PlatformId)}
              className="w-full rounded-lg border border-[#DCDCD6] bg-white px-3 py-2 text-sm text-[#111315] focus:border-[#2563EB]"
            >
              {PLATFORM_SPECS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} ({item.defaultRatio})
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-[#6E737B]">
              Limit: <span className="font-mono-tabular">{spec.maxChars}</span> karakter · {spec.recommendedHashtags}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
              Kanca (İlk cümle)
            </label>
            <input
              type="text"
              value={content.hook}
              onChange={(e) => onChangeContent({ ...content, hook: e.target.value })}
              className="w-full rounded-lg border border-[#DCDCD6] bg-white px-3 py-2 text-sm text-[#111315]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#3B4048]">
                Gönderi açıklaması
              </label>
              <span
                className={`text-xs font-mono-tabular ${
                  overLimit
                    ? "text-[#DC2626] font-semibold"
                    : nearLimit
                      ? "text-[#D97706]"
                      : "text-[#6E737B]"
                }`}
              >
                {charCount} / {spec.maxChars}
              </span>
            </div>
            <textarea
              ref={captionInputRef}
              rows={8}
              value={content.caption}
              onChange={(e) => onChangeContent({ ...content, caption: e.target.value })}
              className="w-full rounded-lg border border-[#DCDCD6] bg-white px-3 py-2.5 text-sm leading-relaxed text-[#111315] resize-y focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
            {overLimit && (
              <p className="mt-1 text-xs text-[#DC2626]">
                Metin {spec.shortLabel} karakter sınırını aşıyor.
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
              Etiketler (Hashtag)
            </label>
            <textarea
              rows={2}
              value={hashtagInput}
              onChange={(e) => syncHashtags(e.target.value)}
              placeholder="#sosyalmedya #marka"
              className="w-full rounded-lg border border-[#DCDCD6] bg-white px-3 py-2 text-xs font-mono text-[#111315] resize-none"
            />
          </div>

          <button
            type="button"
            onClick={() => handleCopy("full", fullCaption)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#111315] text-[#111315] hover:bg-[#111315] hover:text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer"
          >
            {copiedKey === "full" ? (
              <>
                <Check className="h-4 w-4" />
                Kopyalandı
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Açıklama ve Etiketleri Kopyala
              </>
            )}
          </button>

          {content.variations.length > 0 && (
            <div className="pt-4 border-t border-[#EFEFEB] space-y-2.5">
              <h4 className="text-xs font-semibold text-[#3B4048]">Alternatif metinler</h4>
              {content.variations.map((v, idx) => (
                <div
                  key={`${v.label}_${idx}`}
                  className="p-3 rounded-lg bg-[#F7F7F5] border border-[#E7E7E2] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#111315]">{v.label}</span>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeContent({ ...content, caption: v.caption });
                        onNotify("success", `"${v.label}" metni uygulandı.`);
                      }}
                      className="text-xs font-medium text-[#2563EB] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Kullan
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-[#4E535B]">{v.caption}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Center Stage: Live Canvas / Social Frame */}
      <section className="relative flex-1 min-w-0 flex flex-col xl:min-h-0 xl:overflow-hidden bg-[#16181C]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-white/10">
          <div className="flex items-center gap-1 overflow-x-auto">
            {(Object.keys(ASPECT_RATIO_DIMENSIONS) as AspectRatioId[]).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => onChangeCanvas({ ...canvas, aspectRatio: ratio })}
                className={`px-2.5 py-1.5 text-xs font-mono-tabular font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  canvas.aspectRatio === ratio
                    ? "bg-white text-[#111315]"
                    : "text-white/70 hover:text-white hover:bg-white/10"
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-white/10 rounded-lg">
            <button
              type="button"
              onClick={() => setStageMode("canvas")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                stageMode === "canvas" ? "bg-white text-[#111315]" : "text-white/75 hover:text-white"
              }`}
            >
              Sade Tuval
            </button>
            <button
              type="button"
              onClick={() => setStageMode("preview")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                stageMode === "preview" ? "bg-white text-[#111315]" : "text-white/75 hover:text-white"
              }`}
            >
              {spec.shortLabel} Önizleme
            </button>
          </div>
        </div>

        <div
          data-stage-backdrop="true"
          onClick={(e) => {
            if (
              e.target === e.currentTarget ||
              (e.target as HTMLElement).dataset.stageBackdrop === "true"
            ) {
              setSelectedLayerId(null);
            }
          }}
          className="relative flex-1 min-h-[420px] xl:min-h-0 flex items-center justify-center p-6 lg:p-10 pb-20 overflow-y-auto overflow-x-hidden"
        >
          <div
            data-stage-backdrop="true"
            className="my-auto w-full flex items-center justify-center"
          >
            {stageMode === "canvas" ? (
              <div
                className={`w-full ${
                  canvas.aspectRatio === "9:16"
                    ? "max-w-[310px]"
                    : canvas.aspectRatio === "16:9"
                      ? "max-w-[640px]"
                      : "max-w-[430px]"
                }`}
              >
                <PostCanvasPreview
                  config={canvas}
                  className="w-full rounded-sm"
                  interactive
                  selectedLayerId={selectedLayerId}
                  onSelectLayer={(id) => {
                    setSelectedLayerId(id);
                    if (id && rightTab !== "photo") setRightTab("photo");
                  }}
                  onTransformChange={handleBgTransformChange}
                  onLayerTransformChange={handleLayerTransformChange}
                  onSelectText={handleSelectPreviewText}
                />
              </div>
            ) : (
              <SocialPreviewFrame
                platform={platform}
                brandKit={brandKit}
                canvas={canvas}
                content={content}
                interactive
                selectedLayerId={selectedLayerId}
                onSelectLayer={(id) => {
                  setSelectedLayerId(id);
                  if (id && rightTab !== "photo") setRightTab("photo");
                }}
                onTransformChange={handleBgTransformChange}
                onLayerTransformChange={handleLayerTransformChange}
                onSelectText={handleSelectPreviewText}
              />
            )}
          </div>
        </div>

        {selectedLayerId && activeImageUrl && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-14 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#20232A]/95 backdrop-blur-sm border border-white/15 shadow-2xl text-white max-w-[calc(100%-2rem)] overflow-x-auto"
          >
            <span className="text-[11px] font-semibold text-white/95 max-w-[110px] truncate shrink-0">
              {activeOverlayLayer ? activeOverlayLayer.name : "Arka Plan"}
            </span>
            <span className="text-xs font-mono-tabular text-white/70 px-1 whitespace-nowrap shrink-0">
              {Math.round(currentTransform.scale * 100)}% · {Math.round(currentTransform.rotation)}°
            </span>
            <div className="h-4 w-px bg-white/15 mx-0.5 shrink-0" />
            {activeOverlayLayer && (
              <>
                <button
                  type="button"
                  disabled={activeLayerIndex >= layers.length - 1}
                  onClick={() => handleMoveLayer(activeOverlayLayer.id, 1)}
                  title="Üste al (öne getir)"
                  className="p-1.5 rounded-md hover:bg-white/10 disabled:opacity-35 transition-colors shrink-0 cursor-pointer"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={activeLayerIndex <= 0}
                  onClick={() => handleMoveLayer(activeOverlayLayer.id, -1)}
                  title="Alta al (arkaya gönder)"
                  className="p-1.5 rounded-md hover:bg-white/10 disabled:opacity-35 transition-colors shrink-0 cursor-pointer"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <div className="h-4 w-px bg-white/15 mx-0.5 shrink-0" />
              </>
            )}
            <div className="flex items-center p-0.5 rounded-md bg-white/10 shrink-0">
              <button
                type="button"
                onClick={() => patchTransform({ fitMode: "contain" })}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentTransform.fitMode === "contain"
                    ? "bg-white text-[#111315]"
                    : "text-white/75 hover:text-white"
                }`}
              >
                Sığdır
              </button>
              <button
                type="button"
                onClick={() => patchTransform({ fitMode: "cover" })}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentTransform.fitMode !== "contain"
                    ? "bg-white text-[#111315]"
                    : "text-white/75 hover:text-white"
                }`}
              >
                Doldur
              </button>
            </div>
            <div className="h-4 w-px bg-white/15 mx-0.5 shrink-0" />
            <button
              type="button"
              onClick={() =>
                patchTransform({
                  rotation: ((currentTransform.rotation - 90) % 360 + 360) % 360,
                })
              }
              title="90° sola çevir"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white/10 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              -90°
            </button>
            <button
              type="button"
              onClick={() =>
                patchTransform({
                  rotation: ((currentTransform.rotation + 90) % 360 + 360) % 360,
                })
              }
              title="90° sağa çevir"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white/10 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCw className="h-3.5 w-3.5" />
              +90°
            </button>
            <button
              type="button"
              onClick={() => patchTransform({ flipX: !currentTransform.flipX })}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentTransform.flipX ? "bg-[#2563EB] text-white" : "hover:bg-white/10"
              }`}
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
              Yatay
            </button>
            <button
              type="button"
              onClick={() => patchTransform({ offsetX: 0, offsetY: 0 })}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white/10 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Move className="h-3.5 w-3.5" />
              Ortala
            </button>
            {activeOverlayLayer ? (
              <button
                type="button"
                onClick={() => handleDeleteLayer(activeOverlayLayer.id)}
                title="Seçili katmanı sil"
                className="p-1.5 rounded-md hover:bg-[#DC2626] text-white/85 hover:text-white transition-colors shrink-0 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onChangeCanvas({
                    ...canvas,
                    imageZoom: 1,
                    imageTransform: {
                      ...DEFAULT_IMAGE_TRANSFORM,
                      fitMode: canvas.customImageUrl ? "contain" : "cover",
                    },
                  })
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white/10 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCcw className="h-3.5 w-3.5" />
                Sıfırla
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedLayerId(null)}
              className="px-2.5 py-1 rounded-md bg-white text-[#111315] hover:bg-white/90 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ml-1"
            >
              Bitti
            </button>
          </div>
        )}

        <div className="px-5 py-2.5 border-t border-white/10 flex items-center justify-between text-xs text-white/55 shrink-0">
          <span className="truncate pr-3">
            {selectedLayerId
              ? "Köşelerden boyutlandırın, üst noktadan 360° döndürün veya sürükleyip taşıyın"
              : `${spec.label} · ${layers.length > 0 ? `${layers.length} katman · ` : ""}Düzenlemek için fotoğrafa veya metne tıklayın`}
          </span>
          <span className="font-mono-tabular whitespace-nowrap shrink-0">
            {ASPECT_RATIO_DIMENSIONS[canvas.aspectRatio].exportW}×
            {ASPECT_RATIO_DIMENSIONS[canvas.aspectRatio].exportH}px
          </span>
        </div>
      </section>

      {/* Right Panel: Visual & Typography Inspector */}
      <section className="w-full xl:w-[348px] shrink-0 bg-white border-t xl:border-t-0 xl:border-l border-[#E6E6E2] flex flex-col xl:min-h-0 xl:overflow-hidden">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleUploadBackgroundImage}
          className="hidden"
        />
        <input
          ref={layerFileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleUploadLayerPhotos}
          className="hidden"
        />

        <div className="p-4 border-b border-[#EFEFEB]">
          <div className="flex items-center gap-1 p-1 bg-[#F2F2EE] rounded-lg">
            <button
              type="button"
              onClick={() => setRightTab("background")}
              className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                rightTab === "background"
                  ? "bg-white text-[#111315] shadow-xs"
                  : "text-[#5C616A] hover:text-[#111315]"
              }`}
            >
              Arka Plan
            </button>
            <button
              type="button"
              onClick={() => setRightTab("photo")}
              className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                rightTab === "photo"
                  ? "bg-white text-[#111315] shadow-xs"
                  : "text-[#5C616A] hover:text-[#111315]"
              }`}
            >
              Fotoğraf
            </button>
            <button
              type="button"
              onClick={() => setRightTab("style")}
              className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                rightTab === "style"
                  ? "bg-white text-[#111315] shadow-xs"
                  : "text-[#5C616A] hover:text-[#111315]"
              }`}
            >
              Metin & Stil
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {rightTab === "background" ? (
            <>
              {/* Fotoğraf Yükle & Eklenen Fotoğraflar */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#3B4048]">
                    Kendi fotoğrafların
                  </label>
                  {uploadedPhotos.length > 0 && (
                    <span className="text-[11px] font-mono-tabular text-[#6E737B]">
                      {uploadedPhotos.length} görsel
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#C7C7C0] hover:border-[#111315] bg-[#FAF9F7] hover:bg-[#F2F2EE] px-3 py-2.5 text-xs font-semibold text-[#111315] transition-colors cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Fotoğraf Yükle
                </button>

                {uploadedPhotos.length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {uploadedPhotos.map((photo) => {
                      const selected = canvas.customImageUrl === photo.dataUrl;
                      return (
                        <div
                          key={photo.id}
                          className={`group relative rounded-lg overflow-hidden border bg-white transition-all ${
                            selected
                              ? "border-[#2563EB] ring-2 ring-[#2563EB]/25"
                              : "border-[#E3E3DE] hover:border-[#A8ADB5]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectUploadedPhotoAsBg(photo)}
                            className="block w-full text-left cursor-pointer"
                            title="Arka plan olarak kullan"
                          >
                            <div className="h-16 w-full bg-[#16181C]">
                              <StudioImage
                                src={photo.dataUrl}
                                alt={photo.name}
                                fallbackLabel={photo.name}
                                className="h-full w-full object-contain"
                              />
                            </div>
                            <div className="px-2 py-1.5 bg-white">
                              <p className="text-[11px] font-semibold text-[#111315] truncate">
                                {photo.name}
                              </p>
                            </div>
                          </button>

                          <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddPhotoAsLayer(photo);
                              }}
                              title="Üst katman olarak ekle"
                              aria-label={`${photo.name} fotoğrafını üst katman olarak ekle`}
                              className="h-6 w-6 rounded-md bg-black/65 hover:bg-[#2563EB] text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteUploadedPhoto(photo);
                              }}
                              title="Fotoğrafı sil"
                              aria-label={`${photo.name} fotoğrafını sil`}
                              className="h-6 w-6 rounded-md bg-black/65 hover:bg-[#DC2626] text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-[#EFEFEB]">
                <label className="block text-xs font-semibold text-[#3B4048] mb-2">
                  Stüdyo arka planları
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {STUDIO_BACKGROUNDS.map((bg) => {
                    const selected = !canvas.customImageUrl && canvas.backgroundId === bg.id;
                    return (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() =>
                          onChangeCanvas({
                            ...canvas,
                            backgroundId: bg.id,
                            customImageUrl: null,
                            imageTransform: undefined,
                            imageZoom: 1,
                            textColor: bg.defaultTextColor,
                            scrimOpacity: bg.defaultScrimOpacity,
                          })
                        }
                        className={`group relative rounded-lg overflow-hidden border text-left transition-all cursor-pointer ${
                          selected
                            ? "border-[#2563EB] ring-2 ring-[#2563EB]/25"
                            : "border-[#E3E3DE] hover:border-[#A8ADB5]"
                        }`}
                      >
                        <div
                          className="h-16 w-full"
                          style={{ background: bg.gradientCss || "#111315" }}
                        >
                          {bg.type === "image" && bg.src && (
                            <StudioImage
                              src={bg.src}
                              alt={bg.name}
                              fallbackLabel={bg.name}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="px-2 py-1.5 bg-white">
                          <p className="text-[11px] font-semibold text-[#111315] truncate">
                            {bg.name}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-[#EFEFEB]">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-[#3B4048]">Okunabilirlik perdesi</span>
                    <span className="font-mono-tabular text-[#6E737B]">
                      {Math.round(canvas.scrimOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.88}
                    step={0.02}
                    value={canvas.scrimOpacity}
                    onChange={(e) =>
                      onChangeCanvas({ ...canvas, scrimOpacity: Number(e.target.value) })
                    }
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-2">
                    Boşluk arka plan rengi
                  </label>
                  <div className="flex items-center gap-2">
                    {["#111315", "#FFFFFF", "#1F2937", "#0F172A", "#E5E7EB", "#2563EB"].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => handleBgTransformChange({ bgFill: hex })}
                        aria-label={`Arka plan rengi ${hex}`}
                        className={`h-7 w-7 rounded-full border transition-transform cursor-pointer ${
                          bgTransform.bgFill === hex
                            ? "border-[#2563EB] scale-110 ring-2 ring-[#2563EB]/25"
                            : "border-[#D1D5DB]"
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : rightTab === "photo" ? (
            <>
              {/* Add Stacked Layer Actions */}
              <div className="space-y-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => layerFileInputRef.current?.click()}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#111315] hover:bg-[#23272D] text-white px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Katman Ekle (Fotoğraf)
                  </button>
                  {activeImageUrl && (
                    <button
                      type="button"
                      onClick={handleOpenImageEditor}
                      title="Büyük düzenleyiciyi aç"
                      className="inline-flex items-center justify-center rounded-lg border border-[#DCDCD6] hover:border-[#111315] bg-[#FAF9F7] px-2.5 text-[#111315] transition-colors shrink-0 cursor-pointer"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {uploadedPhotos.length > 0 && (
                  <div className="pt-1">
                    <p className="text-[11px] font-semibold text-[#6E737B] mb-1.5">
                      Galeriden üst katman ekle
                    </p>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {uploadedPhotos.map((photo) => (
                        <div
                          key={photo.id}
                          className="group relative shrink-0 h-14 w-14 rounded-lg overflow-hidden border border-[#E3E3DE] hover:border-[#2563EB] bg-[#16181C] transition-all"
                        >
                          <button
                            type="button"
                            onClick={() => handleAddPhotoAsLayer(photo)}
                            className="block h-full w-full cursor-pointer"
                            title={`"${photo.name}" fotoğrafını katman olarak ekle`}
                          >
                            <StudioImage
                              src={photo.dataUrl}
                              alt={photo.name}
                              className="h-full w-full object-contain"
                            />
                            <span className="absolute bottom-0.5 left-0.5 h-4 w-4 rounded bg-[#2563EB] text-white flex items-center justify-center opacity-90">
                              <Plus className="h-2.5 w-2.5" />
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteUploadedPhoto(photo);
                            }}
                            title="Galeriden sil"
                            aria-label={`${photo.name} fotoğrafını sil`}
                            className="absolute top-0.5 right-0.5 h-4 w-4 rounded bg-black/75 hover:bg-[#DC2626] text-white flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Layer Stack Manager */}
              <div className="space-y-2 pt-3 border-t border-[#EFEFEB]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3B4048]">
                    <Layers className="h-3.5 w-3.5 text-[#5C616A]" />
                    Katmanlar
                  </span>
                  <span className="text-[11px] font-mono-tabular text-[#6E737B]">
                    {layers.length + 1} katman
                  </span>
                </div>

                <div className="space-y-1.5">
                  {/* Top-most overlay layers first */}
                  {[...layers].reverse().map((layer, revIdx) => {
                    const realIdx = layers.length - 1 - revIdx;
                    const isSelected = selectedLayerId === layer.id;
                    return (
                      <div
                        key={layer.id}
                        onClick={() => setSelectedLayerId(layer.id)}
                        className={`flex items-center gap-2 p-1.5 rounded-lg border transition-colors cursor-pointer ${
                          isSelected
                            ? "border-[#2563EB] bg-[#EFF6FF]"
                            : "border-[#E6E6E2] bg-white hover:border-[#B8BDC5]"
                        } ${!layer.visible ? "opacity-55" : ""}`}
                      >
                        <div className="h-9 w-9 rounded overflow-hidden bg-[#16181C] shrink-0 border border-black/10">
                          <StudioImage
                            src={layer.src}
                            alt={layer.name}
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#111315] truncate">
                            {layer.name}
                          </p>
                          <p className="text-[10px] font-mono-tabular text-[#6E737B]">
                            {Math.round(layer.transform.scale * 100)}% · {Math.round(layer.transform.rotation)}°
                          </p>
                        </div>
                        <div
                          className="flex items-center gap-0.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            disabled={realIdx >= layers.length - 1}
                            onClick={() => handleMoveLayer(layer.id, 1)}
                            title="Üste al"
                            className="p-1 rounded hover:bg-black/5 disabled:opacity-30 text-[#4A4F57] cursor-pointer"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={realIdx <= 0}
                            onClick={() => handleMoveLayer(layer.id, -1)}
                            title="Alta al"
                            className="p-1 rounded hover:bg-black/5 disabled:opacity-30 text-[#4A4F57] cursor-pointer"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleLayerVisibility(layer.id)}
                            title={layer.visible ? "Gizle" : "Göster"}
                            className="p-1 rounded hover:bg-black/5 text-[#4A4F57] cursor-pointer"
                          >
                            {layer.visible ? (
                              <Eye className="h-3 w-3" />
                            ) : (
                              <EyeOff className="h-3 w-3" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateLayer(layer)}
                            title="Çoğalt"
                            className="p-1 rounded hover:bg-black/5 text-[#4A4F57] cursor-pointer"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLayer(layer.id)}
                            title="Katmanı sil"
                            className="p-1 rounded hover:bg-[#FEE2E2] text-[#5C616A] hover:text-[#DC2626] cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Base background layer row */}
                  <div
                    onClick={() => {
                      if (bgImageUrl) setSelectedLayerId("background");
                    }}
                    className={`flex items-center gap-2 p-1.5 rounded-lg border transition-colors ${
                      bgImageUrl ? "cursor-pointer" : "cursor-default opacity-75"
                    } ${
                      selectedLayerId === "background" || (!activeOverlayLayer && bgImageUrl && selectedLayerId === null)
                        ? "border-[#2563EB]/70 bg-[#F8FAFC]"
                        : "border-[#E6E6E2] bg-[#FAF9F7] hover:border-[#B8BDC5]"
                    }`}
                  >
                    <div
                      className="h-9 w-9 rounded overflow-hidden shrink-0 border border-black/10"
                      style={{ background: activeBg.gradientCss || "#111315" }}
                    >
                      {bgImageUrl && (
                        <StudioImage
                          src={bgImageUrl}
                          alt="Arka Plan"
                          className="h-full w-full object-contain bg-[#16181C]"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#111315] truncate">
                        Arka Plan
                      </p>
                      <p className="text-[10px] text-[#6E737B] truncate">
                        {canvas.customImageUrl ? "Yüklenen görsel" : activeBg.name}
                      </p>
                    </div>
                    {canvas.customImageUrl && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onChangeCanvas({
                            ...canvas,
                            customImageUrl: null,
                            imageTransform: undefined,
                            imageZoom: 1,
                          });
                          if (selectedLayerId === "background") setSelectedLayerId(null);
                        }}
                        title="Özel arka planı kaldır"
                        className="p-1 rounded hover:bg-[#FEE2E2] text-[#5C616A] hover:text-[#DC2626] shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {activeImageUrl ? (
                <>
                  {/* Active Layer Header + Fit mode toggle */}
                  <div className="pt-3 border-t border-[#EFEFEB]">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-[#3B4048] truncate pr-2">
                        {activeOverlayLayer ? `Katman: ${activeOverlayLayer.name}` : "Arka Plan Ayarları"}
                      </label>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-[#F2F2EE] rounded-lg">
                      <button
                        type="button"
                        onClick={() => patchTransform({ fitMode: "contain" })}
                        className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          currentTransform.fitMode === "contain"
                            ? "bg-white text-[#111315] shadow-xs"
                            : "text-[#5C616A] hover:text-[#111315]"
                        }`}
                      >
                        Sığdır (Tümü)
                      </button>
                      <button
                        type="button"
                        onClick={() => patchTransform({ fitMode: "cover" })}
                        className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          currentTransform.fitMode !== "contain"
                            ? "bg-white text-[#111315] shadow-xs"
                            : "text-[#5C616A] hover:text-[#111315]"
                        }`}
                      >
                        Doldur
                      </button>
                    </div>
                  </div>

                  {/* Quick rotate / flip / center */}
                  <div className="grid grid-cols-5 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        patchTransform({
                          rotation: ((currentTransform.rotation - 90) % 360 + 360) % 360,
                        })
                      }
                      title="90° sola döndür"
                      className="flex flex-col items-center justify-center gap-1 py-2 rounded-lg border border-[#E0E0DA] bg-[#F8F8F6] hover:border-[#111315] text-[10px] font-medium text-[#2C3036] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      -90°
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patchTransform({
                          rotation: ((currentTransform.rotation + 90) % 360 + 360) % 360,
                        })
                      }
                      title="90° sağa döndür"
                      className="flex flex-col items-center justify-center gap-1 py-2 rounded-lg border border-[#E0E0DA] bg-[#F8F8F6] hover:border-[#111315] text-[10px] font-medium text-[#2C3036] cursor-pointer"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      +90°
                    </button>
                    <button
                      type="button"
                      onClick={() => patchTransform({ flipX: !currentTransform.flipX })}
                      title="Yatay çevir"
                      className={`flex flex-col items-center justify-center gap-1 py-2 rounded-lg border text-[10px] font-medium cursor-pointer ${
                        currentTransform.flipX
                          ? "bg-[#111315] text-white border-[#111315]"
                          : "border-[#E0E0DA] bg-[#F8F8F6] hover:border-[#111315] text-[#2C3036]"
                      }`}
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" />
                      Yatay
                    </button>
                    <button
                      type="button"
                      onClick={() => patchTransform({ flipY: !currentTransform.flipY })}
                      title="Dikey çevir"
                      className={`flex flex-col items-center justify-center gap-1 py-2 rounded-lg border text-[10px] font-medium cursor-pointer ${
                        currentTransform.flipY
                          ? "bg-[#111315] text-white border-[#111315]"
                          : "border-[#E0E0DA] bg-[#F8F8F6] hover:border-[#111315] text-[#2C3036]"
                      }`}
                    >
                      <FlipVertical2 className="h-3.5 w-3.5" />
                      Dikey
                    </button>
                    <button
                      type="button"
                      onClick={() => patchTransform({ offsetX: 0, offsetY: 0 })}
                      title="Ortala"
                      className="flex flex-col items-center justify-center gap-1 py-2 rounded-lg border border-[#E0E0DA] bg-[#F8F8F6] hover:border-[#111315] text-[10px] font-medium text-[#2C3036] cursor-pointer"
                    >
                      <Move className="h-3.5 w-3.5" />
                      Ortala
                    </button>
                  </div>

                  {/* Size, 360 Rotation, X, Y */}
                  <div className="space-y-3 pt-2 border-t border-[#EFEFEB]">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-[#3B4048]">Boyut</span>
                        <span className="font-mono-tabular text-[#6E737B]">
                          {Math.round(currentTransform.scale * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.15}
                        max={3.0}
                        step={0.02}
                        value={currentTransform.scale}
                        onChange={(e) => patchTransform({ scale: Number(e.target.value) })}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-[#3B4048]">Döndürme (0°–360°)</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            max={360}
                            value={Math.round(currentTransform.rotation)}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (Number.isFinite(v)) {
                                patchTransform({ rotation: ((v % 360) + 360) % 360 });
                              }
                            }}
                            className="w-12 rounded border border-[#DCDCD6] px-1 py-0.5 text-right text-[11px] font-mono-tabular text-[#111315]"
                          />
                          <span className="text-[#6E737B] font-mono">°</span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        step={1}
                        value={currentTransform.rotation}
                        onChange={(e) => patchTransform({ rotation: Number(e.target.value) })}
                        className="w-full"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="font-semibold text-[#3B4048]">Konum X</span>
                          <span className="font-mono-tabular text-[#6E737B]">
                            {Math.round(currentTransform.offsetX)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-100}
                          max={100}
                          step={1}
                          value={currentTransform.offsetX}
                          onChange={(e) => patchTransform({ offsetX: Number(e.target.value) })}
                          className="w-full"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="font-semibold text-[#3B4048]">Konum Y</span>
                          <span className="font-mono-tabular text-[#6E737B]">
                            {Math.round(currentTransform.offsetY)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-100}
                          max={100}
                          step={1}
                          value={currentTransform.offsetY}
                          onChange={(e) => patchTransform({ offsetY: Number(e.target.value) })}
                          className="w-full"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Filter Presets */}
                  <div className="pt-2 border-t border-[#EFEFEB]">
                    <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
                      Hazır renk tonları
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {IMAGE_FILTERS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            const presetPatch: Partial<ImageTransformConfig> =
                              f.id === "warm"
                                ? { brightness: 104, contrast: 104, saturation: 118, sepia: 18, grayscale: 0, hueRotate: 0 }
                                : f.id === "cool"
                                  ? { brightness: 100, contrast: 108, saturation: 90, sepia: 0, grayscale: 0, hueRotate: -10 }
                                  : f.id === "cinematic"
                                    ? { brightness: 92, contrast: 122, saturation: 82, sepia: 8, grayscale: 0, vignette: 35 }
                                    : f.id === "mono"
                                      ? { brightness: 100, contrast: 118, saturation: 0, sepia: 0, grayscale: 100, hueRotate: 0 }
                                      : f.id === "contrast"
                                        ? { brightness: 104, contrast: 116, saturation: 132, sepia: 0, grayscale: 0, hueRotate: 0 }
                                        : { brightness: 100, contrast: 100, saturation: 100, sepia: 0, grayscale: 0, hueRotate: 0, vignette: 0 };
                            if (activeOverlayLayer) {
                              const list = (canvas.layers || []).map((l) =>
                                l.id === activeOverlayLayer.id
                                  ? {
                                      ...l,
                                      filter: f.id as ImageFilterId,
                                      transform: { ...currentTransform, ...presetPatch },
                                    }
                                  : l
                              );
                              onChangeCanvas({ ...canvas, layers: list });
                            } else {
                              onChangeCanvas({
                                ...canvas,
                                filter: f.id as ImageFilterId,
                                imageTransform: { ...currentTransform, ...presetPatch },
                              });
                            }
                          }}
                          className={`py-1.5 px-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                            currentFilter === f.id
                              ? "bg-[#111315] text-white border-[#111315]"
                              : "bg-white text-[#4A4F57] border-[#E0E0DA] hover:border-[#111315]"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Color & Effects */}
                  <div className="space-y-3 pt-2 border-t border-[#EFEFEB]">
                    {(
                      [
                        { key: "brightness", label: "Parlaklık", min: 50, max: 180, unit: "%" },
                        { key: "contrast", label: "Kontrast", min: 50, max: 180, unit: "%" },
                        { key: "saturation", label: "Doygunluk", min: 0, max: 200, unit: "%" },
                        { key: "hueRotate", label: "Renk tonu", min: -180, max: 180, unit: "°" },
                        { key: "sepia", label: "Sepya", min: 0, max: 100, unit: "%" },
                        { key: "grayscale", label: "Siyah-Beyaz", min: 0, max: 100, unit: "%" },
                        { key: "blur", label: "Bulanıklık", min: 0, max: 12, unit: "px" },
                        { key: "vignette", label: "Köşe karartma", min: 0, max: 100, unit: "%" },
                        { key: "opacity", label: "Şeffaflık", min: 15, max: 100, unit: "%" },
                      ] as const
                    ).map((ctrl) => (
                      <div key={ctrl.key}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-semibold text-[#3B4048]">{ctrl.label}</span>
                          <span className="font-mono-tabular text-[#6E737B]">
                            {currentTransform[ctrl.key]}
                            {ctrl.unit}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={ctrl.min}
                          max={ctrl.max}
                          step={ctrl.key === "blur" ? 0.5 : 1}
                          value={currentTransform[ctrl.key]}
                          onChange={(e) => patchTransform({ [ctrl.key]: Number(e.target.value) })}
                          className="w-full"
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (activeOverlayLayer) {
                        const list = (canvas.layers || []).map((l) =>
                          l.id === activeOverlayLayer.id
                            ? {
                                ...l,
                                filter: "normal" as ImageFilterId,
                                transform: {
                                  ...DEFAULT_IMAGE_TRANSFORM,
                                  fitMode: "contain" as const,
                                  scale: 0.62,
                                },
                              }
                            : l
                        );
                        onChangeCanvas({ ...canvas, layers: list });
                        onNotify("success", "Katman ayarları sıfırlandı.");
                      } else {
                        onChangeCanvas({
                          ...canvas,
                          imageZoom: 1,
                          filter: "normal",
                          imageTransform: {
                            ...DEFAULT_IMAGE_TRANSFORM,
                            fitMode: canvas.customImageUrl ? "contain" : "cover",
                          },
                        });
                        onNotify("success", "Arka plan ayarları sıfırlandı.");
                      }
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DCDCD6] hover:border-[#111315] py-2 text-xs font-semibold text-[#4A4F57] hover:text-[#111315] transition-colors cursor-pointer"
                  >
                    <RefreshCcw className="h-3.5 w-3.5" />
                    {activeOverlayLayer ? "Katman Ayarlarını Sıfırla" : "Arka Plan Ayarlarını Sıfırla"}
                  </button>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-[#D6D6D0] bg-[#FAF9F7] px-4 py-8 text-center">
                  <p className="text-xs font-semibold text-[#111315]">
                    Düzenlenecek fotoğraf yok
                  </p>
                  <p className="mt-1 text-xs text-[#6E737B]">
                    Yukarıdaki “Fotoğraf Yükle” butonuna tıklayın veya Arka Plan sekmesinden görsel seçin.
                  </p>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1">
                    Üst başlık (Kicker)
                  </label>
                  <input
                    ref={kickerInputRef}
                    type="text"
                    value={canvas.kicker}
                    onChange={(e) => onChangeCanvas({ ...canvas, kicker: e.target.value })}
                    className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1">
                    Ana başlık
                  </label>
                  <textarea
                    ref={headlineInputRef}
                    rows={2}
                    value={canvas.headline}
                    onChange={(e) => onChangeCanvas({ ...canvas, headline: e.target.value })}
                    className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315] resize-none focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1">
                    Alt başlık
                  </label>
                  <textarea
                    ref={subheadlineInputRef}
                    rows={2}
                    value={canvas.subheadline}
                    onChange={(e) => onChangeCanvas({ ...canvas, subheadline: e.target.value })}
                    className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315] resize-none focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="text-xs font-semibold text-[#3B4048]">Çağrı butonu (CTA)</label>
                  <button
                    type="button"
                    onClick={() => onChangeCanvas({ ...canvas, showCta: !canvas.showCta })}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      canvas.showCta
                        ? "bg-[#111315] text-white"
                        : "bg-[#F0F0EC] text-[#5C616A]"
                    }`}
                  >
                    {canvas.showCta ? "Açık" : "Kapalı"}
                  </button>
                </div>
                {canvas.showCta && (
                  <input
                    ref={ctaInputRef}
                    type="text"
                    value={canvas.cta}
                    onChange={(e) => onChangeCanvas({ ...canvas, cta: e.target.value })}
                    className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                )}

                <div className="flex items-center justify-between pt-1">
                  <label className="text-xs font-semibold text-[#3B4048]">Marka etiketi</label>
                  <button
                    type="button"
                    onClick={() => onChangeCanvas({ ...canvas, showHandle: !canvas.showHandle })}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      canvas.showHandle
                        ? "bg-[#111315] text-white"
                        : "bg-[#F0F0EC] text-[#5C616A]"
                    }`}
                  >
                    {canvas.showHandle ? "Açık" : "Kapalı"}
                  </button>
                </div>
                {canvas.showHandle && (
                  <input
                    ref={handleInputRef}
                    type="text"
                    value={canvas.handle}
                    onChange={(e) => onChangeCanvas({ ...canvas, handle: e.target.value })}
                    className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                )}
              </div>

              <div className="pt-3 border-t border-[#EFEFEB] space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
                    Yazı tipi
                  </label>
                  <select
                    value={canvas.font}
                    onChange={(e) =>
                      onChangeCanvas({ ...canvas, font: e.target.value as CanvasFontId })
                    }
                    className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315]"
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-[#3B4048]">Başlık boyutu</span>
                    <span className="font-mono-tabular text-[#6E737B]">{canvas.headlineSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={36}
                    max={80}
                    step={1}
                    value={canvas.headlineSize}
                    onChange={(e) =>
                      onChangeCanvas({ ...canvas, headlineSize: Number(e.target.value) })
                    }
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
                    Hizalama ve konum
                  </label>
                  <div className="flex gap-2">
                    <div className="flex flex-1 p-1 bg-[#F2F2EE] rounded-lg">
                      {(
                        [
                          { id: "left", icon: AlignLeft, label: "Sol" },
                          { id: "center", icon: AlignCenter, label: "Orta" },
                          { id: "right", icon: AlignRight, label: "Sağ" },
                        ] as const
                      ).map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              onChangeCanvas({ ...canvas, textAlign: item.id as TextAlignId })
                            }
                            aria-label={item.label}
                            className={`flex-1 flex items-center justify-center py-1.5 rounded-md transition-colors cursor-pointer ${
                              canvas.textAlign === item.id
                                ? "bg-white text-[#111315] shadow-xs"
                                : "text-[#5C616A]"
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-1 p-1 bg-[#F2F2EE] rounded-lg">
                      {(
                        [
                          { id: "top", label: "Üst" },
                          { id: "center", label: "Orta" },
                          { id: "bottom", label: "Alt" },
                        ] as const
                      ).map((pos) => (
                        <button
                          key={pos.id}
                          type="button"
                          onClick={() =>
                            onChangeCanvas({
                              ...canvas,
                              verticalAlign: pos.id as VerticalAlignId,
                            })
                          }
                          className={`flex-1 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                            canvas.verticalAlign === pos.id
                              ? "bg-white text-[#111315] shadow-xs"
                              : "text-[#5C616A]"
                          }`}
                        >
                          {pos.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
                    Metin rengi
                  </label>
                  <div className="flex items-center gap-2">
                    {TEXT_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onChangeCanvas({ ...canvas, textColor: hex })}
                        aria-label={`Metin rengi ${hex}`}
                        className={`h-7 w-7 rounded-full border transition-transform cursor-pointer ${
                          canvas.textColor === hex
                            ? "border-[#2563EB] scale-110 ring-2 ring-[#2563EB]/25"
                            : "border-[#D1D5DB]"
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
                    Vurgu rengi (CTA)
                  </label>
                  <div className="flex items-center gap-2">
                    {ACCENT_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onChangeCanvas({ ...canvas, accentColor: hex })}
                        aria-label={`Vurgu rengi ${hex}`}
                        className={`h-7 w-7 rounded-full border transition-transform cursor-pointer ${
                          canvas.accentColor === hex
                            ? "border-[#111315] scale-110 ring-2 ring-black/15"
                            : "border-transparent"
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {modalImageUrl && (
        <ImageTransformModal
          key={`${selectedLayerId || "bg"}-${modalImageUrl}-${editorModalOpen ? "open" : "closed"}`}
          open={editorModalOpen}
          imageUrl={modalImageUrl}
          aspectRatio={canvas.aspectRatio}
          initialTransform={currentTransform}
          initialFilter={currentFilter}
          onApply={handleApplyImageTransform}
          onClose={() => setEditorModalOpen(false)}
        />
      )}
    </div>
  );
}
