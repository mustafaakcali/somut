import { useMemo, useState } from "react";
import { Search, Trash2, Copy, ArrowUpRight, Plus } from "lucide-react";
import { PLATFORM_MAP } from "../constants";
import { DraftStatus, SavedDraft } from "../types";
import { formatRelativeDate } from "../utils/storage";
import { StudioImage } from "./StudioImage";

interface LibraryViewProps {
  drafts: SavedDraft[];
  onOpenDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
  onDuplicateDraft: (draft: SavedDraft) => void;
  onUpdateStatus: (id: string, status: DraftStatus) => void;
  onCreateNewPost: () => void;
}

const STATUS_LABELS: Record<DraftStatus, string> = {
  draft: "Taslak",
  ready: "Hazır",
  scheduled: "Planlandı",
};

const TYPE_LABELS: Record<SavedDraft["type"], string> = {
  post: "Gönderi",
  reels: "Reels / Video",
  adapt: "Çoklu Platform",
};

export function LibraryView({
  drafts,
  onOpenDraft,
  onDeleteDraft,
  onDuplicateDraft,
  onUpdateStatus,
  onCreateNewPost,
}: LibraryViewProps) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | SavedDraft["type"]>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return drafts.filter((d) => {
      if (typeFilter !== "all" && d.type !== typeFilter) return false;
      if (!q) return true;
      const platformLabel = PLATFORM_MAP[d.platform]?.label.toLowerCase() || "";
      return (
        d.title.toLowerCase().includes(q) ||
        platformLabel.includes(q) ||
        TYPE_LABELS[d.type].toLowerCase().includes(q)
      );
    });
  }, [drafts, query, typeFilter]);

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#ECECE7] rounded-lg w-fit">
          {(
            [
              { id: "all", label: "Tümü" },
              { id: "post", label: "Gönderi" },
              { id: "reels", label: "Reels & Video" },
              { id: "adapt", label: "Çoklu Paket" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                typeFilter === tab.id
                  ? "bg-white text-[#111315] shadow-xs"
                  : "text-[#5C616A] hover:text-[#111315]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="h-4 w-4 text-[#7C828B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Taslaklarda ara..."
              className="w-full rounded-lg border border-[#DCDCD6] bg-white pl-9 pr-3 py-2 text-sm text-[#111315]"
            />
          </div>
          <button
            type="button"
            onClick={onCreateNewPost}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#111315] hover:bg-[#23272D] text-white px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Yeni Gönderi
          </button>
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="bg-white border border-[#E6E6E2] rounded-xl overflow-hidden divide-y divide-[#EFEFEB]">
          {filtered.map((draft) => {
            const spec = PLATFORM_MAP[draft.platform];
            return (
              <div
                key={draft.id}
                className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 hover:bg-[#FAFAF8] transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <div className="h-14 w-14 rounded-lg overflow-hidden bg-[#1D2026] shrink-0 border border-[#E6E6E2]">
                    {draft.thumbnailUrl ? (
                      <StudioImage
                        src={draft.thumbnailUrl}
                        alt={draft.title}
                        fallbackLabel={TYPE_LABELS[draft.type]}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-[11px] font-semibold text-white/75">
                        {draft.type === "adapt" ? "Çoklu" : "SoMuT"}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onOpenDraft(draft)}
                      className="text-sm font-semibold text-[#111315] hover:text-[#2563EB] truncate block text-left max-w-full cursor-pointer"
                    >
                      {draft.title || "Başlıksız Taslak"}
                    </button>
                    <p className="mt-1 text-xs text-[#6E737B] truncate">
                      <span>{TYPE_LABELS[draft.type]}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{spec?.label || draft.platform}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatRelativeDate(draft.updatedAt)}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <select
                    aria-label="Taslak durumu"
                    value={draft.status}
                    onChange={(e) => onUpdateStatus(draft.id, e.target.value as DraftStatus)}
                    className="rounded-md border border-[#DCDCD6] bg-white px-2.5 py-1.5 text-xs font-medium text-[#2F343C]"
                  >
                    {(Object.keys(STATUS_LABELS) as DraftStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1">
                    {draft.type !== "adapt" && (
                      <button
                        type="button"
                        onClick={() => onOpenDraft(draft)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold text-[#2563EB] hover:bg-[#EFF6FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Aç
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Taslağı çoğalt"
                      onClick={() => onDuplicateDraft(draft)}
                      className="p-1.5 rounded-md text-[#6E737B] hover:text-[#111315] hover:bg-[#EFEFEA] transition-colors cursor-pointer"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Taslağı sil"
                      onClick={() => onDeleteDraft(draft.id)}
                      className="p-1.5 rounded-md text-[#6E737B] hover:text-[#DC2626] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-dashed border-[#D6D6D0] rounded-xl py-16 px-6 text-center">
          <p className="text-sm font-semibold text-[#111315]">Aramanızla eşleşen taslak yok</p>
          <p className="mt-1 text-sm text-[#6B7078]">
            Gönderi Editörü veya Reels Stüdyosu üzerinden kaydettiğiniz çalışmalar burada listelenir.
          </p>
        </div>
      )}
    </div>
  );
}
