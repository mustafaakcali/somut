import { useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import {
  ASPECT_RATIO_DIMENSIONS,
  FONT_OPTIONS,
  STUDIO_BACKGROUNDS,
  buildImageFilterCss,
  computeLayerBaseBoxPct,
  resolveImageTransform,
} from "../constants";
import { CanvasPhotoLayer, ImageTransformConfig, PostCanvasConfig } from "../types";
import { StudioImage } from "./StudioImage";

export type CanvasTextFieldId =
  | "kicker"
  | "headline"
  | "subheadline"
  | "cta"
  | "handle"
  | "caption";

interface PostCanvasPreviewProps {
  config: PostCanvasConfig;
  className?: string;
  interactive?: boolean;
  photoSelected?: boolean;
  onSelectPhoto?: (selected: boolean) => void;
  onTransformChange?: (patch: Partial<ImageTransformConfig>) => void;
  selectedLayerId?: string | null;
  onSelectLayer?: (layerId: string | null) => void;
  onLayerTransformChange?: (layerId: string, patch: Partial<ImageTransformConfig>) => void;
  onSelectText?: (field: CanvasTextFieldId) => void;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(13, 15, 18, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

type DragMode =
  | {
      type: "move";
      targetId: string; // "background" or layer.id
      startX: number;
      startY: number;
      originX: number;
      originY: number;
    }
  | {
      type: "resize";
      targetId: string;
      centerX: number;
      centerY: number;
      startDist: number;
      startScale: number;
    }
  | {
      type: "rotate";
      targetId: string;
      centerX: number;
      centerY: number;
      startAngle: number;
      startRotation: number;
    };

export function PostCanvasPreview({
  config,
  className = "",
  interactive = false,
  photoSelected = false,
  onSelectPhoto,
  onTransformChange,
  selectedLayerId,
  onSelectLayer,
  onLayerTransformChange,
  onSelectText,
}: PostCanvasPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragMode | null>(null);
  const [dragLabel, setDragLabel] = useState<string | null>(null);

  const dims = ASPECT_RATIO_DIMENSIONS[config.aspectRatio];
  const bg =
    STUDIO_BACKGROUNDS.find((b) => b.id === config.backgroundId) || STUDIO_BACKGROUNDS[0];
  const fontDef = FONT_OPTIONS.find((f) => f.id === config.font) || FONT_OPTIONS[0];

  const bgTransform = resolveImageTransform(config.imageTransform, config.imageZoom || 1);
  const bgFilterCss = buildImageFilterCss(
    config.imageTransform,
    config.imageTransform ? undefined : config.filter
  );
  const bgScaleX = (bgTransform.flipX ? -1 : 1) * bgTransform.scale;
  const bgScaleY = (bgTransform.flipY ? -1 : 1) * bgTransform.scale;

  const imgSrc = config.customImageUrl || (bg.type === "image" ? bg.src : null);
  const layers: CanvasPhotoLayer[] = config.layers || [];
  const visibleLayers = layers.filter((l) => l.visible);

  const activeSelectionId =
    selectedLayerId !== undefined ? selectedLayerId : photoSelected ? "background" : null;
  const selectedLayer =
    activeSelectionId && activeSelectionId !== "background"
      ? visibleLayers.find((l) => l.id === activeSelectionId) || null
      : null;
  const bgSelected = activeSelectionId === "background" && Boolean(imgSrc);

  const canInteractBg = interactive && Boolean(imgSrc) && Boolean(onTransformChange);
  const canInteractLayers = interactive && Boolean(onLayerTransformChange || onTransformChange);

  const selectTarget = (targetId: string | null) => {
    if (onSelectLayer) {
      onSelectLayer(targetId);
    } else {
      onSelectPhoto?.(targetId !== null);
    }
  };

  const applyTransformPatch = (targetId: string, patch: Partial<ImageTransformConfig>) => {
    if (targetId === "background") {
      onTransformChange?.(patch);
    } else {
      onLayerTransformChange?.(targetId, patch);
    }
  };

  const getTargetTransform = (targetId: string): ImageTransformConfig => {
    if (targetId === "background") return bgTransform;
    const found = layers.find((l) => l.id === targetId);
    return resolveImageTransform(found?.transform, 1);
  };

  const getCenterScreen = (offsetX: number, offsetY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { cx: 0, cy: 0, rect: null };
    const cx = rect.left + rect.width * (0.5 + offsetX / 100);
    const cy = rect.top + rect.height * (0.5 + offsetY / 100);
    return { cx, cy, rect };
  };

  const startMove = (e: React.PointerEvent<HTMLElement>, targetId: string) => {
    if (!interactive) return;
    if (targetId === "background" && !canInteractBg) return;
    if (targetId !== "background" && !canInteractLayers) return;

    e.stopPropagation();
    selectTarget(targetId);
    const t = getTargetTransform(targetId);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      type: "move",
      targetId,
      startX: e.clientX,
      startY: e.clientY,
      originX: t.offsetX,
      originY: t.offsetY,
    };
  };

  const startResize = (e: React.PointerEvent<HTMLButtonElement>, targetId: string) => {
    e.stopPropagation();
    e.preventDefault();
    const t = getTargetTransform(targetId);
    const { cx, cy } = getCenterScreen(t.offsetX, t.offsetY);
    const startDist = Math.max(10, Math.hypot(e.clientX - cx, e.clientY - cy));
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      type: "resize",
      targetId,
      centerX: cx,
      centerY: cy,
      startDist,
      startScale: t.scale,
    };
    setDragLabel(`${Math.round(t.scale * 100)}%`);
  };

  const startRotate = (e: React.PointerEvent<HTMLButtonElement>, targetId: string) => {
    e.stopPropagation();
    e.preventDefault();
    const t = getTargetTransform(targetId);
    const { cx, cy } = getCenterScreen(t.offsetX, t.offsetY);
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      type: "rotate",
      targetId,
      centerX: cx,
      centerY: cy,
      startAngle,
      startRotation: t.rotation,
    };
    setDragLabel(`${Math.round(t.rotation)}°`);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const mode = dragRef.current;
    if (!mode) return;

    if (mode.type === "move") {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const dxPct = ((e.clientX - mode.startX) / rect.width) * 100;
      const dyPct = ((e.clientY - mode.startY) / rect.height) * 100;
      const nextX = Math.max(-100, Math.min(100, Math.round((mode.originX + dxPct) * 10) / 10));
      const nextY = Math.max(-100, Math.min(100, Math.round((mode.originY + dyPct) * 10) / 10));
      applyTransformPatch(mode.targetId, { offsetX: nextX, offsetY: nextY });
      setDragLabel(`X:${Math.round(nextX)}% Y:${Math.round(nextY)}%`);
      return;
    }

    if (mode.type === "resize") {
      const curDist = Math.hypot(e.clientX - mode.centerX, e.clientY - mode.centerY);
      const raw = mode.startScale * (curDist / mode.startDist);
      const nextScale = Math.max(0.15, Math.min(3.0, Math.round(raw * 100) / 100));
      applyTransformPatch(mode.targetId, { scale: nextScale });
      setDragLabel(`${Math.round(nextScale * 100)}%`);
      return;
    }

    if (mode.type === "rotate") {
      const curAngle = Math.atan2(e.clientY - mode.centerY, e.clientX - mode.centerX);
      const deltaDeg = ((curAngle - mode.startAngle) * 180) / Math.PI;
      let nextRot = ((Math.round(mode.startRotation + deltaDeg) % 360) + 360) % 360;
      if (!e.shiftKey) {
        for (const snap of [0, 90, 180, 270]) {
          if (Math.abs(nextRot - snap) <= 2 || Math.abs(nextRot - 360) <= 2) {
            nextRot = Math.abs(nextRot - 360) <= 2 ? 0 : snap;
            break;
          }
        }
      }
      applyTransformPatch(mode.targetId, { rotation: nextRot });
      setDragLabel(`${nextRot}°`);
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    setDragLabel(null);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!interactive || !activeSelectionId) return;
    if (activeSelectionId === "background" && !canInteractBg) return;
    if (activeSelectionId !== "background" && !canInteractLayers) return;
    e.preventDefault();
    e.stopPropagation();
    const t = getTargetTransform(activeSelectionId);
    const delta = e.deltaY < 0 ? 0.05 : -0.05;
    const nextScale = Math.max(0.15, Math.min(3.0, Math.round((t.scale + delta) * 100) / 100));
    applyTransformPatch(activeSelectionId, { scale: nextScale });
  };

  const alignItemsClass =
    config.textAlign === "center"
      ? "items-center text-center"
      : config.textAlign === "right"
        ? "items-end text-right"
        : "items-start text-left";

  const justifyClass =
    config.verticalAlign === "top"
      ? "justify-start pt-14"
      : config.verticalAlign === "center"
        ? "justify-center"
        : "justify-end pb-9";

  const baseOpacity = Math.min(0.92, Math.max(0, config.scrimOpacity));
  const scrimBackground =
    baseOpacity <= 0
      ? "none"
      : config.verticalAlign === "top"
        ? `linear-gradient(to bottom, ${hexToRgba(config.scrimColor, Math.min(0.92, baseOpacity + 0.25))} 0%, ${hexToRgba(config.scrimColor, baseOpacity * 0.7)} 55%, ${hexToRgba(config.scrimColor, baseOpacity * 0.14)} 100%)`
        : config.verticalAlign === "bottom"
          ? `linear-gradient(to top, ${hexToRgba(config.scrimColor, Math.min(0.92, baseOpacity + 0.25))} 0%, ${hexToRgba(config.scrimColor, baseOpacity * 0.7)} 55%, ${hexToRgba(config.scrimColor, baseOpacity * 0.14)} 100%)`
          : hexToRgba(config.scrimColor, baseOpacity);

  const headlineSizeCss = `clamp(16px, ${(config.headlineSize * 0.155).toFixed(2)}cqw, 64px)`;

  // Selection box geometry for whichever layer is currently selected
  const activeOverlay = (() => {
    if (!interactive) return null;
    if (selectedLayer) {
      const lt = resolveImageTransform(selectedLayer.transform, 1);
      const box = computeLayerBaseBoxPct(
        selectedLayer.naturalWidth,
        selectedLayer.naturalHeight,
        dims.width,
        dims.height,
        lt.fitMode || "contain"
      );
      return {
        targetId: selectedLayer.id,
        widthPct: box.widthPct,
        heightPct: box.heightPct,
        offsetX: lt.offsetX,
        offsetY: lt.offsetY,
        rotation: lt.rotation,
        scale: Math.max(0.15, lt.scale),
      };
    }
    if (bgSelected) {
      return {
        targetId: "background",
        widthPct: 100,
        heightPct: 100,
        offsetX: bgTransform.offsetX,
        offsetY: bgTransform.offsetY,
        rotation: bgTransform.rotation,
        scale: Math.max(0.15, bgTransform.scale),
      };
    }
    return null;
  })();

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onClick={(e) => {
        if (interactive) {
          e.stopPropagation();
        }
      }}
      className={`relative select-none ${className}`}
      style={{
        aspectRatio: `${dims.width} / ${dims.height}`,
        containerType: "inline-size",
      }}
    >
      {/* Clipped artwork surface */}
      <div
        onPointerDown={(e) => startMove(e, "background")}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handlePointerUp}
        onClick={(e) => {
          if (interactive) {
            e.stopPropagation();
            if (canInteractBg) {
              selectTarget("background");
            }
          }
        }}
        className={`relative w-full h-full overflow-hidden rounded-[inherit] shadow-[0_18px_45px_rgba(0,0,0,0.22)] ${
          canInteractBg
            ? bgSelected
              ? "cursor-move touch-none"
              : "cursor-pointer hover:ring-2 hover:ring-[#2563EB]/60 transition-shadow"
            : ""
        }`}
        style={{
          background: imgSrc ? bgTransform.bgFill || "#111315" : bg.gradientCss || "#111315",
        }}
      >
        {/* 1. Background image layer */}
        {imgSrc && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ opacity: Math.max(0.05, Math.min(1, bgTransform.opacity / 100)) }}
          >
            <StudioImage
              src={imgSrc}
              alt={config.headline || "Gönderi arka plan görseli"}
              fallbackLabel={bg.name}
              className={`h-full w-full ${
                bgTransform.fitMode === "contain" ? "object-contain" : "object-cover"
              }`}
              style={{
                transform: `translate3d(${bgTransform.offsetX}%, ${bgTransform.offsetY}%, 0) rotate(${bgTransform.rotation}deg) scale(${bgScaleX}, ${bgScaleY})`,
                filter: bgFilterCss,
              }}
            />
          </div>
        )}

        {imgSrc && bgTransform.vignette > 0 && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle, rgba(0,0,0,0) 45%, rgba(0,0,0,${(bgTransform.vignette / 100) * 0.85}) 100%)`,
            }}
          />
        )}

        {/* 2. Readability scrim (below foreground photo layers so stacked photos stay vibrant) */}
        {baseOpacity > 0 && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: scrimBackground }}
          />
        )}

        {/* 3. Stacked foreground photo layers */}
        {visibleLayers.map((layer) => {
          const lt = resolveImageTransform(layer.transform, 1);
          const box = computeLayerBaseBoxPct(
            layer.naturalWidth,
            layer.naturalHeight,
            dims.width,
            dims.height,
            lt.fitMode || "contain"
          );
          const layerFilter = buildImageFilterCss(lt);
          const flipScaleX = lt.flipX ? -1 : 1;
          const flipScaleY = lt.flipY ? -1 : 1;
          const isSelected = selectedLayer?.id === layer.id;

          return (
            <div
              key={layer.id}
              onPointerDown={(e) => startMove(e, layer.id)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onLostPointerCapture={handlePointerUp}
              onClick={(e) => {
                if (interactive) {
                  e.stopPropagation();
                  selectTarget(layer.id);
                }
              }}
              className={`absolute ${
                canInteractLayers
                  ? isSelected
                    ? "cursor-move touch-none"
                    : "cursor-pointer hover:outline-2 hover:outline-[#2563EB]/60"
                  : "pointer-events-none"
              }`}
              style={{
                left: `calc(50% + ${lt.offsetX}%)`,
                top: `calc(50% + ${lt.offsetY}%)`,
                width: `${box.widthPct}%`,
                height: `${box.heightPct}%`,
                transform: `translate(-50%, -50%) rotate(${lt.rotation}deg) scale(${lt.scale})`,
                transformOrigin: "center center",
                opacity: Math.max(0.05, Math.min(1, lt.opacity / 100)),
              }}
            >
              <StudioImage
                src={layer.src}
                alt={layer.name}
                fallbackLabel={layer.name}
                className={`w-full h-full pointer-events-none ${
                  lt.fitMode === "cover" ? "object-cover" : "object-contain"
                }`}
                style={{
                  transform: `scale(${flipScaleX}, ${flipScaleY})`,
                  filter: layerFilter,
                }}
              />
              {lt.vignette > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle, rgba(0,0,0,0) 45%, rgba(0,0,0,${(lt.vignette / 100) * 0.85}) 100%)`,
                  }}
                />
              )}
            </div>
          );
        })}

        {/* 4. Text overlay */}
        {config.showHandle && config.handle.trim() && (
          <div
            onPointerDown={(e) => {
              if (interactive && onSelectText) e.stopPropagation();
            }}
            onClick={(e) => {
              if (interactive && onSelectText) {
                e.stopPropagation();
                onSelectText("handle");
              }
            }}
            title={interactive && onSelectText ? "Düzenlemek için tıklayın" : undefined}
            className={`absolute top-[7%] left-[8%] text-[clamp(10px,2.7cqw,16px)] font-medium opacity-85 z-10 ${
              interactive && onSelectText
                ? "pointer-events-auto cursor-text rounded-[3px] px-1 -mx-1 hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#2563EB] hover:bg-black/15 transition-colors"
                : "pointer-events-none"
            }`}
            style={{ color: config.textColor }}
          >
            {config.handle}
          </div>
        )}

        <div
          className={`absolute inset-0 flex flex-col px-[8%] ${justifyClass} ${alignItemsClass} pointer-events-none z-10`}
        >
          {config.kicker.trim() && (
            <p
              onPointerDown={(e) => {
                if (interactive && onSelectText) e.stopPropagation();
              }}
              onClick={(e) => {
                if (interactive && onSelectText) {
                  e.stopPropagation();
                  onSelectText("kicker");
                }
              }}
              title={interactive && onSelectText ? "Üst başlığı düzenlemek için tıklayın" : undefined}
              className={`text-[clamp(10px,2.4cqw,14px)] font-semibold tracking-wide opacity-85 mb-[2.5%] ${
                interactive && onSelectText
                  ? "pointer-events-auto cursor-text rounded-[3px] px-1 -mx-1 hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#2563EB] hover:bg-black/15 transition-colors"
                  : ""
              }`}
              style={{ color: config.textColor }}
            >
              {config.kicker}
            </p>
          )}

          {config.headline.trim() && (
            <h3
              onPointerDown={(e) => {
                if (interactive && onSelectText) e.stopPropagation();
              }}
              onClick={(e) => {
                if (interactive && onSelectText) {
                  e.stopPropagation();
                  onSelectText("headline");
                }
              }}
              title={interactive && onSelectText ? "Ana başlığı düzenlemek için tıklayın" : undefined}
              className={`font-bold leading-[1.1] tracking-tight break-words max-w-full ${
                interactive && onSelectText
                  ? "pointer-events-auto cursor-text rounded-[4px] px-1.5 -mx-1.5 hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#2563EB] hover:bg-black/15 transition-colors"
                  : ""
              }`}
              style={{
                color: config.textColor,
                fontFamily: fontDef.css,
                fontSize: headlineSizeCss,
                textWrap: "balance",
              }}
            >
              {config.headline}
            </h3>
          )}

          {config.subheadline.trim() && (
            <p
              onPointerDown={(e) => {
                if (interactive && onSelectText) e.stopPropagation();
              }}
              onClick={(e) => {
                if (interactive && onSelectText) {
                  e.stopPropagation();
                  onSelectText("subheadline");
                }
              }}
              title={interactive && onSelectText ? "Alt başlığı düzenlemek için tıklayın" : undefined}
              className={`mt-[3%] text-[clamp(11px,3.3cqw,20px)] leading-[1.4] opacity-90 max-w-full break-words ${
                interactive && onSelectText
                  ? "pointer-events-auto cursor-text rounded-[3px] px-1 -mx-1 hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#2563EB] hover:bg-black/15 transition-colors"
                  : ""
              }`}
              style={{ color: config.textColor }}
            >
              {config.subheadline}
            </p>
          )}

          {config.showCta && config.cta.trim() && (
            <div
              onPointerDown={(e) => {
                if (interactive && onSelectText) e.stopPropagation();
              }}
              onClick={(e) => {
                if (interactive && onSelectText) {
                  e.stopPropagation();
                  onSelectText("cta");
                }
              }}
              title={interactive && onSelectText ? "Buton metnini düzenlemek için tıklayın" : undefined}
              className={`mt-[4.5%] inline-flex items-center justify-center rounded-md px-[4.2%] py-[2%] text-[clamp(10px,2.7cqw,15px)] font-semibold text-white whitespace-nowrap ${
                interactive && onSelectText
                  ? "pointer-events-auto cursor-pointer hover:ring-2 hover:ring-white/80 transition-shadow"
                  : ""
              }`}
              style={{ backgroundColor: config.accentColor }}
            >
              {config.cta}
            </div>
          )}
        </div>
      </div>

      {/* 5. Unclipped interactive selection handles (tightly hugs active layer OR background) */}
      {activeOverlay && (
        <div
          className="absolute pointer-events-none z-30 border-2 border-[#2563EB] shadow-[0_0_0_1px_rgba(255,255,255,0.65)]"
          style={{
            left: `calc(50% + ${activeOverlay.offsetX}%)`,
            top: `calc(50% + ${activeOverlay.offsetY}%)`,
            width: `${activeOverlay.widthPct}%`,
            height: `${activeOverlay.heightPct}%`,
            transform: `translate(-50%, -50%) rotate(${activeOverlay.rotation}deg) scale(${activeOverlay.scale})`,
            transformOrigin: "center center",
          }}
        >
          {/* Top rotation stem + knob */}
          <div
            className="absolute left-1/2 -top-9 flex flex-col items-center pointer-events-none"
            style={{
              transform: `translateX(-50%) scale(${1 / activeOverlay.scale})`,
              transformOrigin: "bottom center",
            }}
          >
            <button
              type="button"
              aria-label="Fotoğrafı döndür"
              title="Sürükleyerek 360° döndür"
              onPointerDown={(e) => startRotate(e, activeOverlay.targetId)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onLostPointerCapture={handlePointerUp}
              onClick={(e) => e.stopPropagation()}
              className="pointer-events-auto h-7 w-7 rounded-full bg-white border-2 border-[#2563EB] text-[#2563EB] shadow-md flex items-center justify-center cursor-grab active:cursor-grabbing hover:bg-[#2563EB] hover:text-white transition-colors touch-none"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
            <div className="w-0.5 h-3.5 bg-[#2563EB]" />
          </div>

          {/* 4 Corner Resize Handles */}
          {(
            [
              { pos: "-top-2 -left-2", cursor: "cursor-nwse-resize", label: "Sol üst köşeden boyutlandır" },
              { pos: "-top-2 -right-2", cursor: "cursor-nesw-resize", label: "Sağ üst köşeden boyutlandır" },
              { pos: "-bottom-2 -left-2", cursor: "cursor-nesw-resize", label: "Sol alt köşeden boyutlandır" },
              { pos: "-bottom-2 -right-2", cursor: "cursor-nwse-resize", label: "Sağ alt köşeden boyutlandır" },
            ] as const
          ).map((handle) => (
            <button
              key={handle.pos}
              type="button"
              aria-label={handle.label}
              title="Sürükleyerek büyüt / küçült"
              onPointerDown={(e) => startResize(e, activeOverlay.targetId)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onLostPointerCapture={handlePointerUp}
              onClick={(e) => e.stopPropagation()}
              className={`pointer-events-auto absolute ${handle.pos} h-4 w-4 rounded-sm bg-white border-2 border-[#2563EB] shadow-md hover:scale-125 transition-transform touch-none ${handle.cursor}`}
              style={{
                transform: `scale(${1 / activeOverlay.scale})`,
              }}
            />
          ))}
        </div>
      )}

      {/* Live drag feedback badge */}
      {interactive && activeOverlay && dragLabel && (
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-40 px-2.5 py-1 rounded-md bg-[#111315]/90 text-white text-xs font-mono-tabular shadow-md pointer-events-none whitespace-nowrap">
          {dragLabel}
        </div>
      )}
    </div>
  );
}
