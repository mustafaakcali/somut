import { useRef, useState } from "react";
import {
  X,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  Move,
  RefreshCcw,
  Check,
} from "lucide-react";
import {
  ASPECT_RATIO_DIMENSIONS,
  DEFAULT_IMAGE_TRANSFORM,
  buildImageFilterCss,
} from "../constants";
import { AspectRatioId, ImageFilterId, ImageTransformConfig } from "../types";
import { StudioImage } from "./StudioImage";

interface ImageTransformModalProps {
  open: boolean;
  imageUrl: string;
  aspectRatio: AspectRatioId;
  initialTransform: ImageTransformConfig;
  initialFilter?: ImageFilterId;
  onApply: (transform: ImageTransformConfig, filter?: ImageFilterId) => void;
  onClose: () => void;
}

const FILTER_PRESETS: Array<{
  id: ImageFilterId;
  label: string;
  patch: Partial<ImageTransformConfig>;
}> = [
  {
    id: "normal",
    label: "Doğal",
    patch: { brightness: 100, contrast: 100, saturation: 100, sepia: 0, grayscale: 0, hueRotate: 0 },
  },
  {
    id: "warm",
    label: "Sıcak",
    patch: { brightness: 104, contrast: 104, saturation: 118, sepia: 18, grayscale: 0, hueRotate: 0 },
  },
  {
    id: "cool",
    label: "Soğuk",
    patch: { brightness: 100, contrast: 108, saturation: 90, sepia: 0, grayscale: 0, hueRotate: -10 },
  },
  {
    id: "cinematic",
    label: "Sinematik",
    patch: { brightness: 92, contrast: 122, saturation: 82, sepia: 8, grayscale: 0, vignette: 35 },
  },
  {
    id: "mono",
    label: "Siyah-Beyaz",
    patch: { brightness: 100, contrast: 118, saturation: 0, sepia: 0, grayscale: 100, hueRotate: 0 },
  },
  {
    id: "contrast",
    label: "Canlı",
    patch: { brightness: 104, contrast: 116, saturation: 132, sepia: 0, grayscale: 0, hueRotate: 0 },
  },
];

const BG_FILL_PRESETS = ["#111315", "#FFFFFF", "#1F2937", "#0F172A", "#E5E7EB", "#2563EB"];

export function ImageTransformModal({
  open,
  imageUrl,
  aspectRatio,
  initialTransform,
  initialFilter = "normal",
  onApply,
  onClose,
}: ImageTransformModalProps) {
  const [draft, setDraft] = useState<ImageTransformConfig>({
    ...DEFAULT_IMAGE_TRANSFORM,
    ...initialTransform,
  });
  const [activeTab, setActiveTab] = useState<"transform" | "adjust">("transform");
  const [activePreset, setActivePreset] = useState<ImageFilterId>(initialFilter);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  if (!open) return null;

  const dims = ASPECT_RATIO_DIMENSIONS[aspectRatio];

  const update = <K extends keyof ImageTransformConfig>(
    key: K,
    value: ImageTransformConfig[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleRotateStep = (delta: number) => {
    setDraft((prev) => ({
      ...prev,
      rotation: ((prev.rotation + delta) % 360 + 360) % 360,
    }));
  };

  const handleResetAll = () => {
    setDraft({
      ...DEFAULT_IMAGE_TRANSFORM,
      fitMode: initialTransform.fitMode === "contain" ? "contain" : "cover",
    });
    setActivePreset("normal");
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: draft.offsetX,
      originY: draft.offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dxPct = ((e.clientX - dragStateRef.current.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragStateRef.current.startY) / rect.height) * 100;
    const nextX = Math.max(-100, Math.min(100, Math.round((dragStateRef.current.originX + dxPct) * 10) / 10));
    const nextY = Math.max(-100, Math.min(100, Math.round((dragStateRef.current.originY + dyPct) * 10) / 10));
    setDraft((prev) => ({ ...prev, offsetX: nextX, offsetY: nextY }));
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
  };

  const handleWheelZoom = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.06 : -0.06;
    setDraft((prev) => ({
      ...prev,
      scale: Math.max(0.15, Math.min(3.0, Math.round((prev.scale + delta) * 100) / 100)),
    }));
  };

  const filterCss = buildImageFilterCss(draft);
  const scaleX = (draft.flipX ? -1 : 1) * draft.scale;
  const scaleY = (draft.flipY ? -1 : 1) * draft.scale;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Fotoğraf Düzenleyici"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-3 sm:p-6"
    >
      <div className="w-full max-w-[1040px] max-h-[92vh] rounded-2xl bg-white border border-[#E6E6E2] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#EFEFEB]">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="font-display text-base font-bold text-[#111315] whitespace-nowrap">
              Fotoğrafı Düzenle
            </h2>
            <span className="text-xs font-mono-tabular text-[#6E737B] whitespace-nowrap">
              {dims.label}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-1.5 rounded-lg text-[#5C616A] hover:bg-[#F3F3F0] hover:text-[#111315] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-auto lg:overflow-hidden">
          {/* Interactive Preview Stage */}
          <div className="flex-1 bg-[#121418] flex flex-col items-center justify-center p-5 sm:p-7 gap-4 min-h-[340px]">
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleWheelZoom}
              className="relative overflow-hidden rounded-lg border border-white/15 shadow-2xl cursor-grab active:cursor-grabbing touch-none select-none w-full"
              style={{
                aspectRatio: `${dims.width} / ${dims.height}`,
                maxWidth:
                  aspectRatio === "9:16"
                    ? "260px"
                    : aspectRatio === "16:9"
                      ? "560px"
                      : "380px",
                backgroundColor: draft.bgFill,
              }}
            >
              <div
                className="w-full h-full flex items-center justify-center pointer-events-none"
                style={{
                  opacity: draft.opacity / 100,
                }}
              >
                <StudioImage
                  src={imageUrl}
                  alt="Düzenlenen fotoğraf"
                  className={`w-full h-full ${draft.fitMode === "contain" ? "object-contain" : "object-cover"}`}
                  style={{
                    transform: `translate3d(${draft.offsetX}%, ${draft.offsetY}%, 0) rotate(${draft.rotation}deg) scale(${scaleX}, ${scaleY})`,
                    filter: filterCss,
                  }}
                />
              </div>

              {draft.vignette > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle, rgba(0,0,0,0) 45%, rgba(0,0,0,${(draft.vignette / 100) * 0.85}) 100%)`,
                  }}
                />
              )}

              {/* Rule of thirds guide */}
              <div className="absolute inset-0 pointer-events-none opacity-25">
                <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/70" />
                <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/70" />
                <div className="absolute top-1/3 left-0 right-0 h-px bg-white/70" />
                <div className="absolute top-2/3 left-0 right-0 h-px bg-white/70" />
              </div>
            </div>

            {/* Quick transform toolbar */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => handleRotateStep(-90)}
                title="90° sola çevir"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                -90°
              </button>
              <button
                type="button"
                onClick={() => handleRotateStep(90)}
                title="90° sağa çevir"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" />
                +90°
              </button>
              <button
                type="button"
                onClick={() => update("flipX", !draft.flipX)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  draft.flipX
                    ? "bg-[#2563EB] text-white"
                    : "bg-white/10 hover:bg-white/20 text-white"
                }`}
              >
                <FlipHorizontal2 className="h-3.5 w-3.5" />
                Yatay
              </button>
              <button
                type="button"
                onClick={() => update("flipY", !draft.flipY)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  draft.flipY
                    ? "bg-[#2563EB] text-white"
                    : "bg-white/10 hover:bg-white/20 text-white"
                }`}
              >
                <FlipVertical2 className="h-3.5 w-3.5" />
                Dikey
              </button>
              <button
                type="button"
                onClick={() => {
                  update("offsetX", 0);
                  update("offsetY", 0);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Move className="h-3.5 w-3.5" />
                Merkezle
              </button>
            </div>

            <p className="text-[11px] text-white/55 text-center">
              Konumlandırmak için görseli sürükleyin, yakınlaştırmak için fare tekerleğini kullanın.
            </p>
          </div>

          {/* Right Inspector Controls */}
          <div className="w-full lg:w-[348px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-[#E6E6E2] flex flex-col">
            <div className="p-4 border-b border-[#EFEFEB]">
              <div className="flex items-center gap-1 p-1 bg-[#F2F2EE] rounded-lg">
                <button
                  type="button"
                  onClick={() => setActiveTab("transform")}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === "transform"
                      ? "bg-white text-[#111315] shadow-xs"
                      : "text-[#5C616A] hover:text-[#111315]"
                  }`}
                >
                  Boyut & Açı
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("adjust")}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === "adjust"
                      ? "bg-white text-[#111315] shadow-xs"
                      : "text-[#5C616A] hover:text-[#111315]"
                  }`}
                >
                  Renk & Efekt
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {activeTab === "transform" ? (
                <>
                  {/* Fit Mode */}
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
                      Sığdırma modu
                    </label>
                    <div className="flex items-center gap-1 p-1 bg-[#F2F2EE] rounded-lg">
                      <button
                        type="button"
                        onClick={() => update("fitMode", "contain")}
                        className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          draft.fitMode === "contain"
                            ? "bg-white text-[#111315] shadow-xs"
                            : "text-[#5C616A] hover:text-[#111315]"
                        }`}
                      >
                        Sığdır (Tümü)
                      </button>
                      <button
                        type="button"
                        onClick={() => update("fitMode", "cover")}
                        className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          draft.fitMode !== "contain"
                            ? "bg-white text-[#111315] shadow-xs"
                            : "text-[#5C616A] hover:text-[#111315]"
                        }`}
                      >
                        Doldur
                      </button>
                    </div>
                  </div>

                  {/* Scale */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-[#3B4048]">Boyut (Yakınlaştır / Küçült)</span>
                      <span className="font-mono-tabular text-[#6E737B]">
                        {Math.round(draft.scale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.15}
                      max={3.0}
                      step={0.02}
                      value={draft.scale}
                      onChange={(e) => update("scale", Number(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  {/* 360 Degree Rotation */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-[#3B4048]">Döndürme Açısı (0°–360°)</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          max={360}
                          value={Math.round(draft.rotation)}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val)) {
                              update("rotation", ((val % 360) + 360) % 360);
                            }
                          }}
                          className="w-14 rounded border border-[#DCDCD6] px-1.5 py-0.5 text-right text-xs font-mono-tabular text-[#111315]"
                        />
                        <span className="text-[#6E737B] font-mono">°</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={1}
                      value={draft.rotation}
                      onChange={(e) => update("rotation", Number(e.target.value))}
                      className="w-full"
                    />
                    <div className="mt-1.5 flex justify-between text-[11px] font-mono-tabular text-[#8A9099]">
                      {[0, 90, 180, 270, 360].map((deg) => (
                        <button
                          key={deg}
                          type="button"
                          onClick={() => update("rotation", deg === 360 ? 0 : deg)}
                          className="hover:text-[#111315] transition-colors cursor-pointer"
                        >
                          {deg}°
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* X / Y Position */}
                  <div className="space-y-3 pt-3 border-t border-[#EFEFEB]">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-[#3B4048]">Yatay konum (X)</span>
                        <span className="font-mono-tabular text-[#6E737B]">
                          {Math.round(draft.offsetX)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        step={1}
                        value={draft.offsetX}
                        onChange={(e) => update("offsetX", Number(e.target.value))}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-[#3B4048]">Dikey konum (Y)</span>
                        <span className="font-mono-tabular text-[#6E737B]">
                          {Math.round(draft.offsetY)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        step={1}
                        value={draft.offsetY}
                        onChange={(e) => update("offsetY", Number(e.target.value))}
                        className="w-full"
                      />
                    </div>
                  </div>

                  {/* Opacity & Background fill */}
                  <div className="space-y-3 pt-3 border-t border-[#EFEFEB]">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-[#3B4048]">Görsel şeffaflığı</span>
                        <span className="font-mono-tabular text-[#6E737B]">{draft.opacity}%</span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={100}
                        step={1}
                        value={draft.opacity}
                        onChange={(e) => update("opacity", Number(e.target.value))}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#3B4048] mb-2">
                        Boşluk arka plan rengi
                      </label>
                      <div className="flex items-center gap-2">
                        {BG_FILL_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => update("bgFill", hex)}
                            aria-label={`Arka plan rengi ${hex}`}
                            className={`h-7 w-7 rounded-full border transition-transform cursor-pointer ${
                              draft.bgFill === hex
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
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4048] mb-2">
                      Hazır renk tonları
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {FILTER_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setActivePreset(preset.id);
                            setDraft((prev) => ({
                              ...prev,
                              vignette: preset.id === "cinematic" ? 35 : 0,
                              ...preset.patch,
                            }));
                          }}
                          className={`py-1.5 px-2 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                            activePreset === preset.id
                              ? "bg-[#111315] text-white border-[#111315]"
                              : "bg-white text-[#4A4F57] border-[#E0E0DA] hover:border-[#111315]"
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3.5 pt-2 border-t border-[#EFEFEB]">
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
                      ] as const
                    ).map((ctrl) => (
                      <div key={ctrl.key}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-semibold text-[#3B4048]">{ctrl.label}</span>
                          <span className="font-mono-tabular text-[#6E737B]">
                            {draft[ctrl.key]}
                            {ctrl.unit}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={ctrl.min}
                          max={ctrl.max}
                          step={ctrl.key === "blur" ? 0.5 : 1}
                          value={draft[ctrl.key]}
                          onChange={(e) => {
                            setActivePreset("normal");
                            update(ctrl.key, Number(e.target.value));
                          }}
                          className="w-full"
                        />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-[#EFEFEB] bg-[#FAF9F7]">
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#5C616A] hover:text-[#111315] hover:bg-[#ECECE7] transition-colors cursor-pointer"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            Tümünü Sıfırla
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#DCDCD6] bg-white hover:border-[#111315] text-xs font-semibold text-[#111315] transition-colors cursor-pointer"
            >
              İptal
            </button>
            <button
              type="button"
              onClick={() => onApply(draft, activePreset)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#111315] hover:bg-[#23272D] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              Uygula
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
