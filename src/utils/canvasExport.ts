import {
  ASPECT_RATIO_DIMENSIONS,
  DEFAULT_IMAGE_TRANSFORM,
  FONT_OPTIONS,
  buildImageFilterCss,
  computeLayerBaseBoxPct,
  resolveImageTransform,
  STUDIO_BACKGROUNDS,
} from "../constants";
import {
  AspectRatioId,
  CanvasPhotoLayer,
  ImageTransformConfig,
  PostCanvasConfig,
  ReelProject,
} from "../types";

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(13, 15, 18, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.referrerPolicy = "no-referrer";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasW: number,
  canvasH: number,
  zoom = 1,
  offsetXRatio = 0,
  offsetYRatio = 0
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasRatio = canvasW / Math.max(1, canvasH);
  let drawW = canvasW;
  let drawH = canvasH;

  if (imgRatio > canvasRatio) {
    drawH = canvasH * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = canvasW * zoom;
    drawH = drawW / imgRatio;
  }

  const dx = (canvasW - drawW) / 2 + canvasW * offsetXRatio;
  const dy = (canvasH - drawH) / 2 + canvasH * offsetYRatio;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawTransformedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasW: number,
  canvasH: number,
  transform: ImageTransformConfig,
  filterCss: string,
  extraZoom = 1,
  extraPanXRatio = 0
) {
  ctx.fillStyle = transform.bgFill || "#111315";
  ctx.fillRect(0, 0, canvasW, canvasH);

  ctx.save();
  ctx.filter = filterCss;
  ctx.globalAlpha = Math.max(0.05, Math.min(1, transform.opacity / 100));
  ctx.translate(
    canvasW / 2 + (transform.offsetX / 100 + extraPanXRatio) * canvasW,
    canvasH / 2 + (transform.offsetY / 100) * canvasH
  );
  ctx.rotate((transform.rotation * Math.PI) / 180);
  const sx = (transform.flipX ? -1 : 1) * transform.scale * extraZoom;
  const sy = (transform.flipY ? -1 : 1) * transform.scale * extraZoom;
  ctx.scale(sx, sy);

  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasRatio = canvasW / Math.max(1, canvasH);
  let drawW = canvasW;
  let drawH = canvasH;
  const isContain = transform.fitMode === "contain";
  if (isContain) {
    if (imgRatio > canvasRatio) {
      drawW = canvasW;
      drawH = drawW / imgRatio;
    } else {
      drawH = canvasH;
      drawW = drawH * imgRatio;
    }
  } else {
    if (imgRatio > canvasRatio) {
      drawH = canvasH;
      drawW = drawH * imgRatio;
    } else {
      drawW = canvasW;
      drawH = drawW / imgRatio;
    }
  }
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  if (transform.vignette > 0) {
    const grad = ctx.createRadialGradient(
      canvasW / 2,
      canvasH / 2,
      Math.min(canvasW, canvasH) * 0.28,
      canvasW / 2,
      canvasH / 2,
      Math.max(canvasW, canvasH) * 0.72
    );
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, `rgba(0,0,0,${(transform.vignette / 100) * 0.85})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);
  }
}

function drawOverlayLayer(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasW: number,
  canvasH: number,
  layer: CanvasPhotoLayer
) {
  const lt = resolveImageTransform(layer.transform, 1);
  const box = computeLayerBaseBoxPct(
    img.naturalWidth || layer.naturalWidth,
    img.naturalHeight || layer.naturalHeight,
    canvasW,
    canvasH,
    lt.fitMode || "contain"
  );
  const drawW = (canvasW * box.widthPct) / 100;
  const drawH = (canvasH * box.heightPct) / 100;

  ctx.save();
  ctx.filter = buildImageFilterCss(lt);
  ctx.globalAlpha = Math.max(0.05, Math.min(1, lt.opacity / 100));
  ctx.translate(
    canvasW * (0.5 + lt.offsetX / 100),
    canvasH * (0.5 + lt.offsetY / 100)
  );
  ctx.rotate((lt.rotation * Math.PI) / 180);
  ctx.scale(
    (lt.flipX ? -1 : 1) * lt.scale,
    (lt.flipY ? -1 : 1) * lt.scale
  );
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);

  if (lt.vignette > 0) {
    const grad = ctx.createRadialGradient(
      0,
      0,
      Math.min(drawW, drawH) * 0.25,
      0,
      0,
      Math.max(drawW, drawH) * 0.72
    );
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, `rgba(0,0,0,${(lt.vignette / 100) * 0.85})`);
    ctx.fillStyle = grad;
    ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
  }
  ctx.restore();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 6
): string[] {
  const paragraphs = text.split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const next = `${current} ${words[i]}`;
      if (ctx.measureText(next).width <= maxWidth) {
        current = next;
      } else {
        lines.push(current);
        current = words[i];
        if (lines.length >= maxLines) break;
      }
    }
    lines.push(current);
    if (lines.length >= maxLines) break;
  }

  return lines.slice(0, maxLines);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export async function renderPostCanvasToDataUrl(config: PostCanvasConfig): Promise<string> {
  const dims = ASPECT_RATIO_DIMENSIONS[config.aspectRatio];
  const width = dims.exportW;
  const height = dims.exportH;

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas oluşturulamadı.");

  const bg =
    STUDIO_BACKGROUNDS.find((b) => b.id === config.backgroundId) || STUDIO_BACKGROUNDS[0];
  const transform = resolveImageTransform(config.imageTransform, config.imageZoom || 1);
  const filterCss = buildImageFilterCss(
    config.imageTransform,
    config.imageTransform ? undefined : config.filter
  );
  const fontDef = FONT_OPTIONS.find((f) => f.id === config.font) || FONT_OPTIONS[0];

  // Background layer
  const imgSrc = config.customImageUrl || (bg.type === "image" ? bg.src : null);
  if (imgSrc) {
    const img = await loadImageElement(imgSrc);
    if (img) {
      drawTransformedImage(ctx, img, width, height, transform, filterCss);
    } else {
      ctx.fillStyle = transform.bgFill || "#1E2228";
      ctx.fillRect(0, 0, width, height);
    }
  } else if (bg.gradientStops) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, bg.gradientStops[0]);
    grad.addColorStop(1, bg.gradientStops[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = "#111315";
    ctx.fillRect(0, 0, width, height);
  }

  // Directional scrim for guaranteed legibility
  if (config.scrimOpacity > 0) {
    const baseOpacity = Math.min(0.92, Math.max(0, config.scrimOpacity));
    const grad =
      config.verticalAlign === "top"
        ? ctx.createLinearGradient(0, 0, 0, height)
        : config.verticalAlign === "bottom"
          ? ctx.createLinearGradient(0, height, 0, 0)
          : null;

    if (grad) {
      grad.addColorStop(0, hexToRgba(config.scrimColor, Math.min(0.92, baseOpacity + 0.25)));
      grad.addColorStop(0.55, hexToRgba(config.scrimColor, baseOpacity * 0.72));
      grad.addColorStop(1, hexToRgba(config.scrimColor, baseOpacity * 0.16));
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = hexToRgba(config.scrimColor, baseOpacity);
    }
    ctx.fillRect(0, 0, width, height);
  }

  // Stacked foreground photo layers
  const visibleLayers = (config.layers || []).filter((l) => l.visible);
  for (const layer of visibleLayers) {
    const layerImg = await loadImageElement(layer.src);
    if (layerImg) {
      drawOverlayLayer(ctx, layerImg, width, height, layer);
    }
  }

  // Layout math proportional to canvas
  const scale = width / 540;
  const padX = Math.round(44 * scale);
  const padY = Math.round(46 * scale);
  const maxTextW = width - padX * 2;
  const textX =
    config.textAlign === "left"
      ? padX
      : config.textAlign === "right"
        ? width - padX
        : width / 2;

  ctx.textAlign = config.textAlign;
  ctx.textBaseline = "top";

  // Top handle if visible
  if (config.showHandle && config.handle.trim()) {
    ctx.save();
    ctx.font = `500 ${Math.round(14 * scale)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = config.textColor;
    ctx.globalAlpha = 0.85;
    ctx.textAlign = "left";
    ctx.fillText(config.handle.trim(), padX, padY);
    ctx.restore();
  }

  // Measure text stack
  const kickerFontPx = Math.round(13 * scale);
  const headlineFontPx = Math.round(config.headlineSize * scale * 0.82);
  const headlineLineH = Math.round(headlineFontPx * 1.12);
  const subFontPx = Math.round(18 * scale);
  const subLineH = Math.round(subFontPx * 1.42);
  const ctaFontPx = Math.round(14 * scale);

  ctx.font = `700 ${headlineFontPx}px ${fontDef.css}`;
  const headlineLines = config.headline.trim()
    ? wrapLines(ctx, config.headline.trim(), maxTextW, 5)
    : [];

  ctx.font = `400 ${subFontPx}px "Plus Jakarta Sans", sans-serif`;
  const subLines = config.subheadline.trim()
    ? wrapLines(ctx, config.subheadline.trim(), maxTextW, 3)
    : [];

  const kickerH = config.kicker.trim() ? kickerFontPx + Math.round(16 * scale) : 0;
  const headlineH = headlineLines.length * headlineLineH;
  const subGap = subLines.length > 0 ? Math.round(14 * scale) : 0;
  const subH = subLines.length * subLineH;
  const ctaGap = config.showCta && config.cta.trim() ? Math.round(24 * scale) : 0;
  const ctaH = config.showCta && config.cta.trim() ? Math.round(40 * scale) : 0;

  const totalBlockH = kickerH + headlineH + subGap + subH + ctaGap + ctaH;

  let cursorY = padY + Math.round(52 * scale);
  if (config.verticalAlign === "center") {
    cursorY = Math.round((height - totalBlockH) / 2);
  } else if (config.verticalAlign === "bottom") {
    cursorY = height - padY - totalBlockH;
  }

  ctx.textAlign = config.textAlign;

  // Kicker
  if (config.kicker.trim()) {
    ctx.save();
    ctx.font = `600 ${kickerFontPx}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = config.textColor;
    ctx.globalAlpha = 0.82;
    ctx.fillText(config.kicker.trim(), textX, cursorY);
    ctx.restore();
    cursorY += kickerH;
  }

  // Headline
  if (headlineLines.length > 0) {
    ctx.save();
    ctx.font = `700 ${headlineFontPx}px ${fontDef.css}`;
    ctx.fillStyle = config.textColor;
    for (const line of headlineLines) {
      ctx.fillText(line, textX, cursorY);
      cursorY += headlineLineH;
    }
    ctx.restore();
  }

  // Subheadline
  if (subLines.length > 0) {
    cursorY += subGap;
    ctx.save();
    ctx.font = `400 ${subFontPx}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = config.textColor;
    ctx.globalAlpha = 0.9;
    for (const line of subLines) {
      ctx.fillText(line, textX, cursorY);
      cursorY += subLineH;
    }
    ctx.restore();
  }

  // CTA Button
  if (config.showCta && config.cta.trim()) {
    cursorY += ctaGap;
    ctx.save();
    ctx.font = `600 ${ctaFontPx}px "Plus Jakarta Sans", sans-serif`;
    const ctaText = config.cta.trim();
    const textW = ctx.measureText(ctaText).width;
    const btnPadX = Math.round(20 * scale);
    const btnW = textW + btnPadX * 2;
    const btnH = ctaH;

    let btnX = textX;
    if (config.textAlign === "center") {
      btnX = width / 2 - btnW / 2;
    } else if (config.textAlign === "right") {
      btnX = width - padX - btnW;
    }

    drawRoundedRect(ctx, btnX, cursorY, btnW, btnH, Math.round(8 * scale));
    ctx.fillStyle = config.accentColor;
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ctaText, btnX + btnW / 2, cursorY + btnH / 2 + 1);
    ctx.restore();
  }

  return canvas.toDataURL("image/png", 1.0);
}

export async function downloadPostPng(config: PostCanvasConfig, filename = "somut-gonderi.png") {
  const dataUrl = await renderPostCanvasToDataUrl(config);
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function getPreferredVideoMime(): string {
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9",
    "video/webm",
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return "";
}

export async function exportReelToWebm(
  project: ReelProject,
  brandHandle: string,
  onProgress: (percent: number) => void
): Promise<Blob> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Tarayıcınız video kaydını (MediaRecorder) desteklemiyor.");
  }
  if (project.scenes.length === 0) {
    throw new Error("Dışa aktarmak için en az bir sahne gereklidir.");
  }

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const ratio: AspectRatioId = project.aspectRatio || "9:16";
  const dims = ASPECT_RATIO_DIMENSIONS[ratio];
  // Use crisp 720p-class resolution for smooth real-time encoding in browser
  const outW = ratio === "9:16" ? 720 : ratio === "16:9" ? 1280 : 720;
  const outH = Math.round((outW * dims.height) / dims.width);

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Video tuvali başlatılamadı.");

  // Preload scene images
  const sceneImages = new Map<string, HTMLImageElement | null>();
  for (const scene of project.scenes) {
    const bg =
      STUDIO_BACKGROUNDS.find((b) => b.id === scene.backgroundId) || STUDIO_BACKGROUNDS[0];
    const src =
      scene.customMediaType === "image" && scene.customMediaUrl
        ? scene.customMediaUrl
        : bg.type === "image"
          ? bg.src || null
          : null;
    if (src) {
      sceneImages.set(scene.id, await loadImageElement(src));
    } else {
      sceneImages.set(scene.id, null);
    }
  }

  const totalDurationSec = project.scenes.reduce(
    (sum, s) => sum + Math.max(1.5, Number(s.durationSec) || 3),
    0
  );

  // Build scene start/end schedule
  const schedule: Array<{
    start: number;
    end: number;
    duration: number;
    scene: ReelProject["scenes"][number];
  }> = [];
  let acc = 0;
  for (const scene of project.scenes) {
    const dur = Math.max(1.5, Number(scene.durationSec) || 3);
    schedule.push({ start: acc, end: acc + dur, duration: dur, scene });
    acc += dur;
  }

  const canvasStream = canvas.captureStream(30);
  const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  const stream = new MediaStream(combinedTracks);
  const mimeType = getPreferredVideoMime();
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_200_000 })
    : new MediaRecorder(stream);

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const recordingFinished = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType || "video/webm" });
      if (blob.size === 0) {
        reject(new Error("Video dosyası boş oluşturuldu."));
      } else {
        resolve(blob);
      }
    };
    recorder.onerror = () => reject(new Error("Video kaydı sırasında hata oluştu."));
  });

  const drawFrameAt = (elapsedSec: number) => {
    const active =
      schedule.find((item) => elapsedSec >= item.start && elapsedSec < item.end) ||
      schedule[schedule.length - 1];
    const scene = active.scene;
    const localProgress = Math.min(1, Math.max(0, (elapsedSec - active.start) / active.duration));

    // Motion math (Ken Burns)
    let zoom = 1.03;
    let panX = 0;
    if (scene.motion === "zoom-in") zoom = 1.0 + localProgress * 0.12;
    if (scene.motion === "zoom-out") zoom = 1.12 - localProgress * 0.12;
    if (scene.motion === "pan-left") {
      zoom = 1.1;
      panX = 0.03 - localProgress * 0.06;
    }
    if (scene.motion === "pan-right") {
      zoom = 1.1;
      panX = -0.03 + localProgress * 0.06;
    }

    const bg =
      STUDIO_BACKGROUNDS.find((b) => b.id === scene.backgroundId) || STUDIO_BACKGROUNDS[0];
    const img = sceneImages.get(scene.id);

    ctx.fillStyle = "#0F1115";
    ctx.fillRect(0, 0, outW, outH);

    if (img) {
      const sceneTransform = scene.imageTransform || DEFAULT_IMAGE_TRANSFORM;
      const sceneFilter = buildImageFilterCss(scene.imageTransform);
      drawTransformedImage(ctx, img, outW, outH, sceneTransform, sceneFilter, zoom, panX);
    } else if (bg.gradientStops) {
      const grad = ctx.createLinearGradient(0, 0, outW, outH);
      grad.addColorStop(0, bg.gradientStops[0]);
      grad.addColorStop(1, bg.gradientStops[1]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, outW, outH);
    }

    // Readability scrim
    const scrimGrad = ctx.createLinearGradient(0, outH, 0, 0);
    const scrimBase = Math.max(0.25, Math.min(0.88, scene.scrimOpacity));
    scrimGrad.addColorStop(0, `rgba(10, 12, 16, ${Math.min(0.92, scrimBase + 0.3)})`);
    scrimGrad.addColorStop(0.55, `rgba(10, 12, 16, ${scrimBase * 0.5})`);
    scrimGrad.addColorStop(1, `rgba(10, 12, 16, ${scrimBase * 0.35})`);
    ctx.fillStyle = scrimGrad;
    ctx.fillRect(0, 0, outW, outH);

    // Subtle top progress bar
    const padX = Math.round(outW * 0.08);
    const barY = Math.round(outH * 0.045);
    const barW = outW - padX * 2;
    const barH = 4;
    const overallProgress = Math.min(1, elapsedSec / totalDurationSec);
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    drawRoundedRect(ctx, padX, barY, barW, barH, 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    drawRoundedRect(ctx, padX, barY, Math.max(4, barW * overallProgress), barH, 2);
    ctx.fill();

    // Scene role label
    ctx.save();
    ctx.font = `500 ${Math.round(outW * 0.032)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.fillText(scene.role, outW - padX, barY + 20);
    ctx.restore();

    // Fade-in motion for text within first 0.25s of scene
    const textAlpha = Math.min(1, localProgress / 0.12);
    const textLift = (1 - textAlpha) * 20;

    ctx.save();
    ctx.globalAlpha = textAlpha;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    const headlinePx = Math.round(outW * (ratio === "16:9" ? 0.055 : 0.076));
    const subPx = Math.round(outW * (ratio === "16:9" ? 0.026 : 0.038));

    ctx.font = `700 ${headlinePx}px "Outfit", "Plus Jakarta Sans", sans-serif`;
    const headLines = wrapLines(ctx, scene.headline || "", outW - padX * 2, 3);
    ctx.font = `400 ${subPx}px "Plus Jakarta Sans", sans-serif`;
    const subLines = wrapLines(ctx, scene.subtitle || "", outW - padX * 2, 3);

    const headLH = Math.round(headlinePx * 1.15);
    const subLH = Math.round(subPx * 1.42);
    const totalTextH = headLines.length * headLH + (subLines.length > 0 ? 18 + subLines.length * subLH : 0);
    let ty = Math.round(outH * (ratio === "9:16" ? 0.62 : 0.56) - totalTextH / 2 + textLift);

    ctx.font = `700 ${headlinePx}px "Outfit", "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = "#FFFFFF";
    for (const line of headLines) {
      ctx.fillText(line, outW / 2, ty);
      ty += headLH;
    }

    if (subLines.length > 0) {
      ty += 18;
      ctx.font = `400 ${subPx}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      for (const line of subLines) {
        ctx.fillText(line, outW / 2, ty);
        ty += subLH;
      }
    }
    ctx.restore();

    // Subtle fade transition near scene start/end
    if (localProgress < 0.08 && active !== schedule[0]) {
      ctx.fillStyle = `rgba(10,12,16,${(1 - localProgress / 0.08) * 0.45})`;
      ctx.fillRect(0, 0, outW, outH);
    }
  };

  drawFrameAt(0);
  recorder.start(200);

  const startMs = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsedSec = (performance.now() - startMs) / 1000;
      const clamped = Math.min(totalDurationSec, elapsedSec);
      drawFrameAt(clamped);
      onProgress(Math.round((clamped / totalDurationSec) * 100));
      if (elapsedSec < totalDurationSec) {
        requestAnimationFrame(tick);
      } else {
        resolve();
      }
    };
    requestAnimationFrame(tick);
  });

  recorder.stop();
  onProgress(100);
  return recordingFinished;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadTextFile(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  downloadBlob(blob, filename);
}
