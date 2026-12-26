import {
  LayoutTemplate,
  Film,
  Share2,
  FolderOpen,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { BrandKit, WorkspaceView } from "../types";

interface SidebarProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  draftCount: number;
  brandKit: BrandKit;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  desc: string;
  icon: typeof LayoutTemplate;
}> = [
  { id: "post", label: "Gönderi Editörü", desc: "Metin ve görsel", icon: LayoutTemplate },
  { id: "reels", label: "Reels & Video", desc: "Senaryo ve kurgu", icon: Film },
  { id: "adapt", label: "Çoklu Platform", desc: "Tek fikri uyarla", icon: Share2 },
  { id: "library", label: "Kütüphane", desc: "Kayıtlı taslaklar", icon: FolderOpen },
  { id: "brand", label: "Marka Kiti", desc: "Ton, renk ve font", icon: SlidersHorizontal },
];

export function Sidebar({
  activeView,
  onSelectView,
  draftCount,
  brandKit,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const content = (
    <div className="flex h-full flex-col bg-white border-r border-[#E6E6E2] w-[248px]">
      <div className="flex items-center justify-between h-16 px-5 border-b border-[#EFEFEB]">
        <button
          type="button"
          onClick={() => {
            onSelectView("post");
            onCloseMobile();
          }}
          className="flex flex-col items-start text-left min-w-0 cursor-pointer"
        >
          <span className="font-display text-[22px] font-bold leading-none tracking-tight text-[#111315] whitespace-nowrap">
            SoMuT
          </span>
          <span className="mt-1 text-[10px] font-medium leading-tight tracking-[-0.01em] text-[#6E737B] whitespace-normal lg:whitespace-nowrap">
            Sosyal Medya Uygulama ve Tasarım
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Menüyü kapat"
          className="lg:hidden p-1.5 rounded-md text-[#5B6068] hover:bg-[#F3F3F0] transition-colors shrink-0"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Çalışma alanları">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                active
                  ? "bg-[#111315] text-white"
                  : "text-[#3B4048] hover:bg-[#F4F4F1] hover:text-[#111315]"
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 ${active ? "text-white" : "text-[#6B7078]"}`}
                strokeWidth={1.8}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold whitespace-nowrap truncate">
                    {item.label}
                  </span>
                  {item.id === "library" && draftCount > 0 && (
                    <span
                      className={`text-xs font-mono-tabular ${
                        active ? "text-white/75" : "text-[#7A8088]"
                      }`}
                    >
                      {draftCount}
                    </span>
                  )}
                </div>
                <p
                  className={`text-xs truncate ${
                    active ? "text-white/65" : "text-[#7A8088]"
                  }`}
                >
                  {item.desc}
                </p>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-[#EFEFEB]">
        <button
          type="button"
          onClick={() => {
            onSelectView("brand");
            onCloseMobile();
          }}
          className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-[#F4F4F1] transition-colors text-left cursor-pointer"
        >
          <div
            className="h-9 w-9 rounded-md shrink-0 flex items-center justify-center text-white text-sm font-semibold font-display"
            style={{ backgroundColor: brandKit.accentColor || "#2563EB" }}
          >
            {(brandKit.brandName || "S").slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#111315] truncate">
              {brandKit.brandName || "Markanız"}
            </p>
            <p className="text-xs text-[#6E737B] truncate">
              {brandKit.handle || "@marka"}
            </p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block h-screen sticky top-0 shrink-0">{content}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
