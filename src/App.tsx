import { useCallback, useEffect, useState } from "react";
import { Menu, Save, Download, Loader2 } from "lucide-react";
import {
  INITIAL_POST_CANVAS,
  INITIAL_POST_CONTENT,
  INITIAL_REEL_PROJECT,
  PLATFORM_MAP,
  STUDIO_BACKGROUNDS,
} from "./constants";
import {
  AdaptedPostItem,
  BrandKit,
  DraftStatus,
  PlatformId,
  PostCanvasConfig,
  PostDraftContent,
  ReelProject,
  SavedDraft,
  WorkspaceView,
} from "./types";
import { downloadPostPng } from "./utils/canvasExport";
import {
  generateId,
  loadBrandKit,
  loadDrafts,
  saveBrandKit,
  saveDrafts,
} from "./utils/storage";
import { BrandKitView } from "./components/BrandKitView";
import { LibraryView } from "./components/LibraryView";
import { MultiPlatformView } from "./components/MultiPlatformView";
import { PostEditorView } from "./components/PostEditorView";
import { ReelsStudioView } from "./components/ReelsStudioView";
import { Sidebar } from "./components/Sidebar";
import { Toast, ToastMessage } from "./components/Toast";

const VIEW_TITLES: Record<WorkspaceView, string> = {
  post: "Gönderi Editörü",
  reels: "Reels & Video Stüdyosu",
  adapt: "Çoklu Platform",
  library: "Taslak Kütüphanesi",
  brand: "Marka Kiti",
};

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>("post");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [brandKit, setBrandKit] = useState<BrandKit>(() => loadBrandKit());
  const [drafts, setDrafts] = useState<SavedDraft[]>(() => loadDrafts());

  // Post Editor state
  const [postPlatform, setPostPlatform] = useState<PlatformId>("instagram_post");
  const [postContent, setPostContent] = useState<PostDraftContent>(INITIAL_POST_CONTENT);
  const [postCanvas, setPostCanvas] = useState<PostCanvasConfig>({
    ...INITIAL_POST_CANVAS,
    handle: brandKit.handle,
    accentColor: brandKit.accentColor,
    font: brandKit.defaultFont,
  });

  // Reels / Video Studio state
  const [reelProject, setReelProject] = useState<ReelProject>(INITIAL_REEL_PROJECT);

  const [isExportingPng, setIsExportingPng] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: "success" | "error", text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    saveDrafts(drafts);
  }, [drafts]);

  useEffect(() => {
    saveBrandKit(brandKit);
  }, [brandKit]);

  const handleSaveBrandKit = (next: BrandKit) => {
    setBrandKit(next);
    setPostCanvas((prev) => ({
      ...prev,
      handle: next.handle,
      accentColor: next.accentColor,
      font: next.defaultFont,
    }));
    notify("success", "Marka kiti güncellendi ve şablonlara uygulandı.");
  };

  const handleSaveCurrentDraft = () => {
    if (activeView === "post") {
      const bg = STUDIO_BACKGROUNDS.find((b) => b.id === postCanvas.backgroundId);
      const thumb = postCanvas.customImageUrl || (bg?.type === "image" ? bg.src : undefined);
      const draft: SavedDraft = {
        id: generateId("post"),
        type: "post",
        title: postCanvas.headline || postContent.topic.slice(0, 60) || "Yeni Gönderi",
        platform: postPlatform,
        status: "draft",
        updatedAt: new Date().toISOString(),
        thumbnailUrl: thumb,
        postData: {
          platform: postPlatform,
          content: postContent,
          canvas: postCanvas,
        },
      };
      setDrafts((prev) => [draft, ...prev]);
      notify("success", "Gönderi kütüphaneye taslak olarak kaydedildi.");
      return;
    }

    if (activeView === "reels") {
      const firstScene = reelProject.scenes[0];
      const bg = STUDIO_BACKGROUNDS.find((b) => b.id === firstScene?.backgroundId);
      const thumb =
        firstScene?.customMediaType === "image"
          ? firstScene.customMediaUrl || undefined
          : bg?.type === "image"
            ? bg.src
            : undefined;
      const draft: SavedDraft = {
        id: generateId("reel"),
        type: "reels",
        title: reelProject.title || "Yeni Reels Projesi",
        platform: reelProject.platform,
        status: "draft",
        updatedAt: new Date().toISOString(),
        thumbnailUrl: thumb,
        reelData: reelProject,
      };
      setDrafts((prev) => [draft, ...prev]);
      notify("success", "Reels projesi kütüphaneye kaydedildi.");
    }
  };

  const handleExportPng = async () => {
    setIsExportingPng(true);
    try {
      const safeName = (postCanvas.headline || "somut-gonderi")
        .toLowerCase()
        .replace(/[^a-z0-9ğüşıöç]+/gi, "-")
        .slice(0, 36);
      await downloadPostPng(postCanvas, `${safeName}.png`);
      notify("success", "Yüksek çözünürlüklü PNG görseli indirildi.");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Görsel indirilemedi.");
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleOpenAdaptedInEditor = (item: AdaptedPostItem, platformId: PlatformId) => {
    const spec = PLATFORM_MAP[platformId];
    setPostPlatform(platformId);
    setPostContent((prev) => ({
      ...prev,
      topic: item.headline || prev.topic,
      caption: item.caption,
      hashtags: item.hashtags || [],
      hook: item.caption.split("\n")[0] || prev.hook,
    }));
    setPostCanvas((prev) => ({
      ...prev,
      aspectRatio: spec.defaultRatio,
      headline: item.headline || prev.headline,
      cta: item.cta || prev.cta,
    }));
    setActiveView("post");
    notify("success", `${item.platform} taslağı Gönderi Editörü'ne aktarıldı.`);
  };

  const handleSaveAdaptPack = (idea: string, tone: string, items: AdaptedPostItem[]) => {
    const draft: SavedDraft = {
      id: generateId("adapt"),
      type: "adapt",
      title: idea.slice(0, 65) + (idea.length > 65 ? "…" : ""),
      platform: "instagram_post",
      status: "ready",
      updatedAt: new Date().toISOString(),
      adaptData: { idea, tone, items },
    };
    setDrafts((prev) => [draft, ...prev]);
  };

  const handleOpenDraft = (draft: SavedDraft) => {
    if (draft.type === "post" && draft.postData) {
      setPostPlatform(draft.postData.platform);
      setPostContent(draft.postData.content);
      setPostCanvas(draft.postData.canvas);
      setActiveView("post");
      notify("success", "Gönderi taslağı editörde açıldı.");
    } else if (draft.type === "reels" && draft.reelData) {
      setReelProject(draft.reelData);
      setActiveView("reels");
      notify("success", "Reels projesi stüdyoda açıldı.");
    }
  };

  const handleDuplicateDraft = (draft: SavedDraft) => {
    const copy: SavedDraft = {
      ...draft,
      id: generateId(draft.type),
      title: `${draft.title} (Kopya)`,
      updatedAt: new Date().toISOString(),
    };
    setDrafts((prev) => [copy, ...prev]);
    notify("success", "Taslak çoğaltıldı.");
  };

  const handleDeleteDraft = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
    notify("success", "Taslak silindi.");
  };

  const handleUpdateDraftStatus = (id: string, status: DraftStatus) => {
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)));
  };

  return (
    <div className="min-h-screen flex bg-[#F6F6F4] text-[#111315]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        draftCount={drafts.length}
        brandKit={brandKit}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header */}
        <header className="h-16 sticky top-0 z-30 bg-white border-b border-[#E6E6E2] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Menüyü aç"
              className="lg:hidden p-2 rounded-lg text-[#4B5058] hover:bg-[#F3F3F0] transition-colors shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg font-bold tracking-tight text-[#111315] whitespace-nowrap truncate">
              {VIEW_TITLES[activeView]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(activeView === "post" || activeView === "reels") && (
              <button
                type="button"
                onClick={handleSaveCurrentDraft}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCDCD6] hover:border-[#111315] bg-white px-3.5 py-2 text-xs font-semibold text-[#111315] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Taslağı Kaydet</span>
                <span className="sm:hidden">Kaydet</span>
              </button>
            )}

            {activeView === "post" && (
              <button
                type="button"
                onClick={handleExportPng}
                disabled={isExportingPng}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#111315] hover:bg-[#23272D] disabled:opacity-60 text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isExportingPng ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    İndiriliyor...
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    PNG İndir
                  </>
                )}
              </button>
            )}
          </div>
        </header>

        {/* Active Workspace */}
        <main className="flex-1 min-w-0">
          {activeView === "post" && (
            <PostEditorView
              platform={postPlatform}
              onChangePlatform={setPostPlatform}
              content={postContent}
              onChangeContent={setPostContent}
              canvas={postCanvas}
              onChangeCanvas={setPostCanvas}
              brandKit={brandKit}
              onNotify={notify}
            />
          )}

          {activeView === "reels" && (
            <ReelsStudioView
              project={reelProject}
              onChangeProject={setReelProject}
              brandKit={brandKit}
              onNotify={notify}
            />
          )}

          {activeView === "adapt" && (
            <MultiPlatformView
              brandKit={brandKit}
              onOpenInEditor={handleOpenAdaptedInEditor}
              onSaveAdaptPack={handleSaveAdaptPack}
              onNotify={notify}
            />
          )}

          {activeView === "library" && (
            <LibraryView
              drafts={drafts}
              onOpenDraft={handleOpenDraft}
              onDeleteDraft={handleDeleteDraft}
              onDuplicateDraft={handleDuplicateDraft}
              onUpdateStatus={handleUpdateDraftStatus}
              onCreateNewPost={() => setActiveView("post")}
            />
          )}

          {activeView === "brand" && (
            <BrandKitView brandKit={brandKit} onSave={handleSaveBrandKit} />
          )}
        </main>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
