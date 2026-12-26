import { useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Plus,
  Trash2,
  Copy,
  Loader2,
  Upload,
  Download,
  FileText,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import {
  ASPECT_RATIO_DIMENSIONS,
  DEFAULT_IMAGE_TRANSFORM,
  MOTION_LABELS,
  STUDIO_BACKGROUNDS,
  buildImageFilterCss,
  resolveImageTransform,
} from "../constants";
import {
  AspectRatioId,
  BrandKit,
  ImageTransformConfig,
  MotionPreset,
  PlatformId,
  ReelProject,
  ReelScene,
} from "../types";
import { downloadBlob, downloadTextFile, exportReelToWebm } from "../utils/canvasExport";
import { formatTimeSeconds, generateId } from "../utils/storage";
import { ImageTransformModal } from "./ImageTransformModal";
import { StudioImage } from "./StudioImage";

interface ReelsStudioViewProps {
  project: ReelProject;
  onChangeProject: (project: ReelProject) => void;
  brandKit: BrandKit;
  onNotify: (type: "success" | "error", text: string) => void;
}

const VIDEO_PLATFORMS: Array<{ id: PlatformId; label: string; ratio: AspectRatioId }> = [
  { id: "instagram_reels", label: "Instagram Reels", ratio: "9:16" },
  { id: "tiktok", label: "TikTok Video", ratio: "9:16" },
  { id: "youtube_shorts", label: "YouTube Shorts", ratio: "9:16" },
  { id: "facebook", label: "Facebook Video", ratio: "16:9" },
];

export function ReelsStudioView({
  project,
  onChangeProject,
  brandKit,
  onNotify,
}: ReelsStudioViewProps) {
  const [leftTab, setLeftTab] = useState<"scene" | "meta">("scene");
  const [selectedSceneId, setSelectedSceneId] = useState<string>(
    project.scenes[0]?.id || ""
  );
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [sceneEditorOpen, setSceneEditorOpen] = useState(false);
  const [sceneModalUrl, setSceneModalUrl] = useState<string | null>(null);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const sceneHeadlineRef = useRef<HTMLInputElement>(null);
  const sceneSubtitleRef = useRef<HTMLTextAreaElement>(null);
  const [pendingTextFocus, setPendingTextFocus] = useState<{
    field: "headline" | "subtitle";
    seq: number;
  } | null>(null);

  const schedule = useMemo(() => {
    let cursor = 0;
    return project.scenes.map((scene) => {
      const duration = Math.max(1.5, Number(scene.durationSec) || 3);
      const item = { scene, start: cursor, end: cursor + duration, duration };
      cursor += duration;
      return item;
    });
  }, [project.scenes]);

  const totalDuration = useMemo(
    () => schedule.reduce((sum, item) => sum + item.duration, 0),
    [schedule]
  );

  const selectedScene =
    project.scenes.find((s) => s.id === selectedSceneId) || project.scenes[0];

  const activePlayback =
    schedule.find((item) => elapsedSec >= item.start && elapsedSec < item.end) ||
    schedule[schedule.length - 1];

  const activeScene = activePlayback?.scene || selectedScene;

  useEffect(() => {
    if (!project.scenes.some((s) => s.id === selectedSceneId) && project.scenes[0]) {
      setSelectedSceneId(project.scenes[0].id);
    }
  }, [project.scenes, selectedSceneId]);

  useEffect(() => {
    if (!pendingTextFocus) return;
    const el =
      pendingTextFocus.field === "headline"
        ? sceneHeadlineRef.current
        : sceneSubtitleRef.current;
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.focus({ preventScroll: true });
      const len = el.value.length;
      if (typeof el.setSelectionRange === "function") {
        el.setSelectionRange(len, len);
      }
      setPendingTextFocus(null);
    }
  }, [pendingTextFocus, leftTab, selectedSceneId]);

  const handleSelectSceneText = (field: "headline" | "subtitle") => {
    if (!activeScene) return;
    setIsPlaying(false);
    setSelectedSceneId(activeScene.id);
    setLeftTab("scene");
    setPendingTextFocus({ field, seq: Date.now() });
  };

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const startTs = performance.now() - elapsedSec * 1000;

    const tick = () => {
      const next = (performance.now() - startTs) / 1000;
      if (next >= totalDuration) {
        setElapsedSec(0);
        setIsPlaying(false);
        return;
      }
      setElapsedSec(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [isPlaying, totalDuration]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (elapsedSec >= totalDuration - 0.1) setElapsedSec(0);
    setIsPlaying(true);
  };

  const handleSelectScene = (sceneId: string) => {
    setSelectedSceneId(sceneId);
    setIsPlaying(false);
    const slot = schedule.find((i) => i.scene.id === sceneId);
    if (slot) setElapsedSec(slot.start + 0.01);
  };

  const updateScene = (id: string, patch: Partial<ReelScene>) => {
    onChangeProject({
      ...project,
      scenes: project.scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const handleAddScene = () => {
    const newScene: ReelScene = {
      id: generateId("scene"),
      role: "Sahne",
      durationSec: 4,
      headline: "Yeni sahne başlığı",
      subtitle: "Buraya kısa ekran alt yazısı ekleyin.",
      voiceover: "Bu sahne için kısa konuşma notu.",
      bRollNote: "Doğal ışıklı destekleyici plan",
      motion: "zoom-in",
      backgroundId: STUDIO_BACKGROUNDS[project.scenes.length % 5].id,
      customMediaUrl: null,
      customMediaType: null,
      scrimOpacity: 0.48,
      accentColor: brandKit.accentColor || "#2563EB",
    };
    onChangeProject({ ...project, scenes: [...project.scenes, newScene] });
    setSelectedSceneId(newScene.id);
    setLeftTab("scene");
    onNotify("success", "Yeni sahne zaman çizelgesine eklendi.");
  };

  const handleDuplicateScene = (scene: ReelScene) => {
    const copy: ReelScene = { ...scene, id: generateId("scene") };
    const idx = project.scenes.findIndex((s) => s.id === scene.id);
    const next = [...project.scenes];
    next.splice(idx + 1, 0, copy);
    onChangeProject({ ...project, scenes: next });
    setSelectedSceneId(copy.id);
  };

  const handleDeleteScene = (id: string) => {
    if (project.scenes.length <= 1) {
      onNotify("error", "Projede en az bir sahne kalmalıdır.");
      return;
    }
    const next = project.scenes.filter((s) => s.id !== id);
    onChangeProject({ ...project, scenes: next });
    if (selectedSceneId === id) {
      setSelectedSceneId(next[0].id);
      setElapsedSec(0);
    }
  };

  const handleMoveScene = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= project.scenes.length) return;
    const next = [...project.scenes];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChangeProject({ ...project, scenes: next });
  };

  const handleExportVideo = async () => {
    setIsPlaying(false);
    setIsExportingVideo(true);
    setExportProgress(0);
    try {
      const blob = await exportReelToWebm(
        project,
        brandKit.handle || "@somut",
        (pct) => setExportProgress(pct)
      );
      const safeName = (project.title || "somut-reels")
        .toLowerCase()
        .replace(/[^a-z0-9ğüşıöç]+/gi, "-")
        .slice(0, 40);
      downloadBlob(blob, `${safeName}.webm`);
      onNotify("success", "Video dosyası (.webm) başarıyla indirildi.");
    } catch (error) {
      onNotify("error", error instanceof Error ? error.message : "Video dışa aktarılamadı.");
    } finally {
      setIsExportingVideo(false);
      setExportProgress(0);
    }
  };

  const handleDownloadScript = () => {
    const lines: string[] = [
      `Başlık: ${project.title}`,
      `Konsept: ${project.concept}`,
      `Müzik atmosferi: ${project.musicMood}`,
      `Toplam süre: ${totalDuration.toFixed(1)} saniye`,
      "",
      "--- SAHNELER ---",
      "",
    ];
    project.scenes.forEach((s, idx) => {
      lines.push(`[Sahne ${idx + 1} · ${s.role} · ${s.durationSec}sn]`);
      lines.push(`Ekran Başlığı: ${s.headline}`);
      lines.push(`Alt Yazı: ${s.subtitle}`);
      lines.push(`Konuşma Notu: ${s.voiceover}`);
      lines.push(`Çekim / B-Roll Notu: ${s.bRollNote}`);
      lines.push("");
    });
    lines.push("--- PAYLAŞIM AÇIKLAMASI ---");
    lines.push(project.caption);
    lines.push(project.hashtags.join(" "));
    downloadTextFile(lines.join("\n"), "somut-reels-senaryo.txt");
    onNotify("success", "Senaryo metni indirildi.");
  };

  const handleUploadSceneMedia = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file || !selectedScene) return;
    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");
    if (!isVideo && !isImage) {
      onNotify("error", "Lütfen görsel veya video dosyası seçin.");
      return;
    }
    if (isVideo) {
      const url = URL.createObjectURL(file);
      updateScene(selectedScene.id, { customMediaUrl: url, customMediaType: "video" });
      onNotify("success", "Sahneye video klibi eklendi (önizlemede oynatılır).");
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          const uploadedUrl = reader.result;
          updateScene(selectedScene.id, {
            customMediaUrl: uploadedUrl,
            customMediaType: "image",
            imageTransform: { ...DEFAULT_IMAGE_TRANSFORM, fitMode: "contain" },
          });
          setSceneModalUrl(uploadedUrl);
          setSceneEditorOpen(true);
        }
      };
      reader.readAsDataURL(file);
    }
    ev.target.value = "";
  };

  const selectedSceneBg =
    STUDIO_BACKGROUNDS.find((b) => b.id === selectedScene?.backgroundId) || STUDIO_BACKGROUNDS[0];
  const selectedSceneImageUrl =
    selectedScene?.customMediaType === "image"
      ? selectedScene.customMediaUrl
      : selectedSceneBg.type === "image"
        ? selectedSceneBg.src || null
        : null;

  const handleApplySceneTransform = (nextTransform: ImageTransformConfig) => {
    if (!selectedScene) return;
    updateScene(selectedScene.id, { imageTransform: nextTransform });
    setSceneEditorOpen(false);
    onNotify("success", "Sahne görseli güncellendi.");
  };

  const motionClass =
    !isPlaying || !activeScene
      ? ""
      : activeScene.motion === "zoom-in"
        ? "animate-kb-zoom-in"
        : activeScene.motion === "zoom-out"
          ? "animate-kb-zoom-out"
          : activeScene.motion === "pan-left"
            ? "animate-kb-pan-left"
            : activeScene.motion === "pan-right"
              ? "animate-kb-pan-right"
              : "";

  const activeBg =
    STUDIO_BACKGROUNDS.find((b) => b.id === activeScene?.backgroundId) || STUDIO_BACKGROUNDS[0];
  const dims = ASPECT_RATIO_DIMENSIONS[project.aspectRatio || "9:16"];

  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)] bg-[#F6F6F4]">
      {/* Main Split Stage */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-[540px]">
        {/* Left Controls */}
        <section className="w-full lg:w-[388px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#E6E6E2] flex flex-col">
          <div className="p-4 border-b border-[#EFEFEB]">
            <div className="flex items-center gap-1 p-1 bg-[#F2F2EE] rounded-lg">
              {(
                [
                  { id: "scene", label: "Seçili Sahne" },
                  { id: "meta", label: "Video & Metin" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLeftTab(tab.id)}
                  className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    leftTab === tab.id
                      ? "bg-white text-[#111315] shadow-xs"
                      : "text-[#5C616A] hover:text-[#111315]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">

            {leftTab === "scene" && selectedScene && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4048] mb-1">
                      Sahne etiketi
                    </label>
                    <input
                      type="text"
                      value={selectedScene.role}
                      onChange={(e) => updateScene(selectedScene.id, { role: e.target.value })}
                      className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4048] mb-1">
                      Süre (sn)
                    </label>
                    <input
                      type="number"
                      min={1.5}
                      max={15}
                      step={0.5}
                      value={selectedScene.durationSec}
                      onChange={(e) =>
                        updateScene(selectedScene.id, {
                          durationSec: Math.max(1.5, Number(e.target.value) || 3),
                        })
                      }
                      className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm font-mono-tabular"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1">
                    Ekran başlığı
                  </label>
                  <input
                    ref={sceneHeadlineRef}
                    type="text"
                    value={selectedScene.headline}
                    onChange={(e) => updateScene(selectedScene.id, { headline: e.target.value })}
                    className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm font-semibold focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1">
                    Ekran alt yazısı
                  </label>
                  <textarea
                    ref={sceneSubtitleRef}
                    rows={2}
                    value={selectedScene.subtitle}
                    onChange={(e) => updateScene(selectedScene.id, { subtitle: e.target.value })}
                    className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm resize-none focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1">
                    Konuşma / sahne notu
                  </label>
                  <textarea
                    rows={2}
                    value={selectedScene.voiceover}
                    onChange={(e) => updateScene(selectedScene.id, { voiceover: e.target.value })}
                    className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1">
                    Kamera / B-Roll notu
                  </label>
                  <input
                    type="text"
                    value={selectedScene.bRollNote}
                    onChange={(e) => updateScene(selectedScene.id, { bRollNote: e.target.value })}
                    className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-xs text-[#4B5058]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
                    Hareket efekti
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(Object.keys(MOTION_LABELS) as MotionPreset[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => updateScene(selectedScene.id, { motion: m })}
                        className={`py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                          selectedScene.motion === m
                            ? "bg-[#111315] text-white border-[#111315]"
                            : "bg-white text-[#4B5058] border-[#E0E0DA] hover:border-[#111315]"
                        }`}
                      >
                        {MOTION_LABELS[m]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#EFEFEB] space-y-2.5">
                  <input
                    ref={mediaInputRef}
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleUploadSceneMedia}
                    className="hidden"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => mediaInputRef.current?.click()}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-[#DCDCD6] hover:border-[#111315] bg-[#FAF9F7] px-3 py-2 text-xs font-semibold text-[#111315] transition-colors cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Görsel / Video Yükle
                    </button>
                    {selectedScene.customMediaUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          updateScene(selectedScene.id, {
                            customMediaUrl: null,
                            customMediaType: null,
                            imageTransform: undefined,
                          })
                        }
                        title="Özel medyayı kaldır"
                        className="px-2.5 rounded-lg border border-[#DCDCD6] hover:text-[#DC2626] hover:border-[#DC2626] text-[#5C616A] cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {selectedSceneImageUrl && selectedScene.customMediaType !== "video" && (
                    <button
                      type="button"
                      onClick={() => {
                        setSceneModalUrl(selectedSceneImageUrl);
                        setSceneEditorOpen(true);
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#111315] hover:bg-[#23272D] text-white px-3 py-2 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Boyutlandır, 360° Çevir & Düzenle
                    </button>
                  )}

                  <div className="grid grid-cols-4 gap-1.5">
                    {STUDIO_BACKGROUNDS.slice(0, 8).map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() =>
                          updateScene(selectedScene.id, {
                            backgroundId: bg.id,
                            customMediaUrl: null,
                            customMediaType: null,
                          })
                        }
                        title={bg.name}
                        className={`h-11 rounded-md overflow-hidden border transition-all cursor-pointer ${
                          !selectedScene.customMediaUrl && selectedScene.backgroundId === bg.id
                            ? "border-[#2563EB] ring-2 ring-[#2563EB]/25"
                            : "border-[#E0E0DA]"
                        }`}
                        style={{ background: bg.gradientCss || "#111315" }}
                      >
                        {bg.type === "image" && bg.src && (
                          <StudioImage src={bg.src} alt={bg.name} className="h-full w-full object-cover" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {leftTab === "meta" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
                    Platform ve format
                  </label>
                  <select
                    value={project.platform}
                    onChange={(e) => {
                      const nextId = e.target.value as PlatformId;
                      const found = VIDEO_PLATFORMS.find((p) => p.id === nextId);
                      onChangeProject({
                        ...project,
                        platform: nextId,
                        aspectRatio: found?.ratio || "9:16",
                      });
                    }}
                    className="w-full rounded-lg border border-[#DCDCD6] bg-white px-3 py-2 text-sm text-[#111315]"
                  >
                    {VIDEO_PLATFORMS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label} ({p.ratio})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1">
                    Video başlığı
                  </label>
                  <input
                    type="text"
                    value={project.title}
                    onChange={(e) => onChangeProject({ ...project, title: e.target.value })}
                    className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1">
                    Müzik / atmosfer notu
                  </label>
                  <input
                    type="text"
                    value={project.musicMood}
                    onChange={(e) => onChangeProject({ ...project, musicMood: e.target.value })}
                    placeholder="Örn: Hafif ritimli akustik"
                    className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1">
                    Paylaşım açıklaması
                  </label>
                  <textarea
                    rows={5}
                    value={project.caption}
                    onChange={(e) => onChangeProject({ ...project, caption: e.target.value })}
                    className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm resize-y"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4048] mb-1">
                    Etiketler (Hashtag)
                  </label>
                  <input
                    type="text"
                    value={project.hashtags.join(" ")}
                    onChange={(e) =>
                      onChangeProject({
                        ...project,
                        hashtags: e.target.value
                          .split(/[\s,]+/)
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .map((s) => (s.startsWith("#") ? s : `#${s}`)),
                      })
                    }
                    placeholder="#reels #video"
                    className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-xs font-mono"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `${project.caption}\n\n${project.hashtags.join(" ")}`
                      );
                      onNotify("success", "Video açıklaması kopyalandı.");
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DCDCD6] hover:border-[#111315] py-2 text-xs font-semibold text-[#111315] cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Açıklamayı Kopyala
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadScript}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DCDCD6] hover:border-[#111315] py-2 text-xs font-semibold text-[#111315] cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Senaryo (.txt)
                  </button>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Right Monitor Stage */}
        <section className="flex-1 min-w-0 flex flex-col bg-[#121418] text-white">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-white/10">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-sm font-semibold truncate">{project.title}</span>
              <span className="text-xs text-white/50 font-mono-tabular shrink-0">
                {project.aspectRatio} · {project.scenes.length} sahne · {totalDuration.toFixed(1)}s
              </span>
            </div>

            <button
              type="button"
              onClick={handleExportVideo}
              disabled={isExportingVideo}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-70 text-white px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isExportingVideo ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Kaydediliyor %{exportProgress}
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  Videoyu İndir (.webm)
                </>
              )}
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center p-6">
            {activeScene && (
              <div
                className={`relative overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl w-full ${
                  project.aspectRatio === "16:9" ? "max-w-[660px]" : "max-w-[290px] sm:max-w-[310px]"
                }`}
                style={{
                  aspectRatio: `${dims.width} / ${dims.height}`,
                  containerType: "inline-size",
                }}
              >
                {/* Media Layer */}
                <div
                  key={`${activeScene.id}-${isPlaying ? "play" : "pause"}`}
                  className={`absolute inset-0 ${motionClass}`}
                  style={{
                    animationDuration: `${activePlayback?.duration || 4}s`,
                  }}
                >
                  {activeScene.customMediaType === "video" && activeScene.customMediaUrl ? (
                    <video
                      src={activeScene.customMediaUrl}
                      autoPlay={isPlaying}
                      muted
                      loop
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : (() => {
                    const imgSrc =
                      activeScene.customMediaType === "image" && activeScene.customMediaUrl
                        ? activeScene.customMediaUrl
                        : activeBg.type === "image"
                          ? activeBg.src || null
                          : null;
                    if (!imgSrc) {
                      return (
                        <div
                          className="h-full w-full"
                          style={{ background: activeBg.gradientCss || "#111315" }}
                        />
                      );
                    }
                    const st = resolveImageTransform(activeScene.imageTransform, 1);
                    const sx = (st.flipX ? -1 : 1) * st.scale;
                    const sy = (st.flipY ? -1 : 1) * st.scale;
                    return (
                      <div
                        className="h-full w-full relative"
                        style={{
                          backgroundColor: st.bgFill || "#111315",
                          opacity: Math.max(0.05, Math.min(1, st.opacity / 100)),
                        }}
                      >
                        <StudioImage
                          src={imgSrc}
                          alt={activeScene.headline}
                          className={`h-full w-full ${st.fitMode === "contain" ? "object-contain" : "object-cover"}`}
                          style={{
                            transform: `translate3d(${st.offsetX}%, ${st.offsetY}%, 0) rotate(${st.rotation}deg) scale(${sx}, ${sy})`,
                            filter: buildImageFilterCss(activeScene.imageTransform),
                          }}
                        />
                        {st.vignette > 0 && (
                          <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              background: `radial-gradient(circle, rgba(0,0,0,0) 45%, rgba(0,0,0,${(st.vignette / 100) * 0.85}) 100%)`,
                            }}
                          />
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Scrim */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `linear-gradient(to top, rgba(10,12,16,${Math.min(0.92, activeScene.scrimOpacity + 0.3)}) 0%, rgba(10,12,16,${activeScene.scrimOpacity * 0.45}) 55%, rgba(10,12,16,${activeScene.scrimOpacity * 0.3}) 100%)`,
                  }}
                />

                {/* Segmented Top Story Progress */}
                <div className="absolute top-3.5 left-3.5 right-3.5 flex gap-1 pointer-events-none">
                  {schedule.map((slot) => {
                    const pct =
                      elapsedSec >= slot.end
                        ? 100
                        : elapsedSec <= slot.start
                          ? 0
                          : ((elapsedSec - slot.start) / slot.duration) * 100;
                    return (
                      <div key={slot.scene.id} className="h-[3px] flex-1 bg-white/30 rounded-full overflow-hidden">
                        <div className="h-full bg-white" style={{ width: `${pct}%` }} />
                      </div>
                    );
                  })}
                </div>

                {/* Header inside monitor */}
                <div className="absolute top-7 left-4 right-4 flex items-center justify-end text-[11px] font-medium text-white/85 pointer-events-none">
                  <span>{activeScene.role}</span>
                </div>

                {/* Captions */}
                <div
                  key={activeScene.id}
                  className="absolute inset-x-5 bottom-[20%] text-center pointer-events-none animate-caption-in z-10"
                >
                  <h3
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectSceneText("headline");
                    }}
                    title="Başlığı düzenlemek için tıklayın"
                    className="pointer-events-auto cursor-text font-display font-bold text-white leading-[1.12] tracking-tight drop-shadow-md rounded px-1 hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#2563EB] hover:bg-black/20 transition-colors"
                    style={{
                      fontSize:
                        project.aspectRatio === "16:9"
                          ? "clamp(20px, 5.2cqw, 38px)"
                          : "clamp(20px, 7.6cqw, 30px)",
                      textWrap: "balance",
                    }}
                  >
                    {activeScene.headline}
                  </h3>
                  {activeScene.subtitle && (
                    <p
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectSceneText("subtitle");
                      }}
                      title="Alt yazıyı düzenlemek için tıklayın"
                      className="pointer-events-auto cursor-text mt-2.5 text-white/90 leading-snug drop-shadow rounded px-1 hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#2563EB] hover:bg-black/20 transition-colors"
                      style={{
                        fontSize:
                          project.aspectRatio === "16:9"
                            ? "clamp(12px, 2.4cqw, 18px)"
                            : "clamp(12px, 3.8cqw, 15px)",
                      }}
                    >
                      {activeScene.subtitle}
                    </p>
                  )}
                </div>

                {isExportingVideo && (
                  <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center p-6 text-center z-20">
                    <Loader2 className="h-7 w-7 animate-spin text-white mb-3" />
                    <p className="text-sm font-semibold text-white">Video hazırlanıyor...</p>
                    <p className="text-xs text-white/70 mt-1 font-mono-tabular">
                      %{exportProgress} tamamlandı
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Transport Controls */}
          <div className="px-5 py-3.5 border-t border-white/10 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Önceki sahne"
                onClick={() => {
                  const idx = project.scenes.findIndex((s) => s.id === activeScene?.id);
                  if (idx > 0) handleSelectScene(project.scenes[idx - 1].id);
                  else setElapsedSec(0);
                }}
                className="p-2 rounded-md text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <SkipBack className="h-4 w-4" />
              </button>

              <button
                type="button"
                aria-label={isPlaying ? "Duraklat" : "Oynat"}
                onClick={handleTogglePlay}
                className="h-9 w-9 rounded-full bg-white text-[#111315] hover:bg-white/90 flex items-center justify-center transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                aria-label="Sonraki sahne"
                onClick={() => {
                  const idx = project.scenes.findIndex((s) => s.id === activeScene?.id);
                  if (idx < project.scenes.length - 1) {
                    handleSelectScene(project.scenes[idx + 1].id);
                  }
                }}
                className="p-2 rounded-md text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 min-w-[160px] flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={Math.max(1, totalDuration)}
                step={0.05}
                value={elapsedSec}
                onChange={(e) => {
                  setIsPlaying(false);
                  setElapsedSec(Number(e.target.value));
                }}
                className="w-full accent-white"
              />
              <span className="text-xs font-mono-tabular text-white/75 whitespace-nowrap shrink-0">
                {formatTimeSeconds(elapsedSec)} / {formatTimeSeconds(totalDuration)}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Timeline Filmstrip */}
      <section className="bg-white border-t border-[#E6E6E2] px-5 py-4">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 text-xs text-[#5A6069]">
            <span className="font-semibold text-[#111315]">Sahne Akışı</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{project.scenes.length} sahne</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">Toplam {totalDuration.toFixed(1)} sn</span>
          </div>
          <button
            type="button"
            onClick={handleAddScene}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCDCD6] hover:border-[#111315] px-3 py-1.5 text-xs font-semibold text-[#111315] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Sahne Ekle
          </button>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1">
          {project.scenes.map((scene, idx) => {
            const bg =
              STUDIO_BACKGROUNDS.find((b) => b.id === scene.backgroundId) || STUDIO_BACKGROUNDS[0];
            const isSelected = scene.id === selectedScene?.id;
            return (
              <div
                key={scene.id}
                onClick={() => handleSelectScene(scene.id)}
                className={`group shrink-0 w-[205px] rounded-xl border overflow-hidden cursor-pointer transition-all ${
                  isSelected
                    ? "border-[#2563EB] ring-2 ring-[#2563EB]/20 bg-white"
                    : "border-[#E3E3DE] bg-[#FAF9F7] hover:border-[#A8ADB5]"
                }`}
              >
                <div
                  className="relative h-20 w-full overflow-hidden"
                  style={{ background: bg.gradientCss || "#111315" }}
                >
                  {scene.customMediaType === "image" && scene.customMediaUrl ? (
                    <StudioImage
                      src={scene.customMediaUrl}
                      alt={scene.headline}
                      className="h-full w-full object-cover"
                    />
                  ) : scene.customMediaType === "video" && scene.customMediaUrl ? (
                    <video
                      src={scene.customMediaUrl}
                      muted
                      className="h-full w-full object-cover"
                    />
                  ) : bg.type === "image" && bg.src ? (
                    <StudioImage
                      src={bg.src}
                      alt={bg.name}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                  <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-medium text-white">
                    <span className="truncate">
                      {idx + 1}. {scene.role}
                    </span>
                    <span className="font-mono-tabular shrink-0">{scene.durationSec}s</span>
                  </div>
                </div>

                <div className="p-2.5">
                  <p className="text-xs font-semibold text-[#111315] truncate">
                    {scene.headline || "Başlıksız sahne"}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[#6E737B]">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        aria-label="Sola taşı"
                        disabled={idx === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveScene(idx, -1);
                        }}
                        className="p-1 rounded hover:bg-[#EFEFEA] disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Sağa taşı"
                        disabled={idx === project.scenes.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveScene(idx, 1);
                        }}
                        className="p-1 rounded hover:bg-[#EFEFEA] disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        aria-label="Sahneyi çoğalt"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDuplicateScene(scene);
                        }}
                        className="p-1 rounded hover:bg-[#EFEFEA] hover:text-[#111315] cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Sahneyi sil"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteScene(scene.id);
                        }}
                        className="p-1 rounded hover:bg-[#FEE2E2] hover:text-[#DC2626] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {sceneModalUrl && selectedScene && (
        <ImageTransformModal
          key={`${selectedScene.id}-${sceneModalUrl}-${sceneEditorOpen ? "open" : "closed"}`}
          open={sceneEditorOpen}
          imageUrl={sceneModalUrl}
          aspectRatio={project.aspectRatio || "9:16"}
          initialTransform={resolveImageTransform(selectedScene.imageTransform, 1)}
          onApply={(t) => handleApplySceneTransform(t)}
          onClose={() => setSceneEditorOpen(false)}
        />
      )}
    </div>
  );
}
