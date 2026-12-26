import { useMemo, useState } from "react";
import { ArrowUpRight, Check, Copy, Save } from "lucide-react";
import { TONE_OPTIONS } from "../constants";
import { AdaptedPostItem, BrandKit, PlatformId } from "../types";

interface MultiPlatformViewProps {
  brandKit: BrandKit;
  onOpenInEditor: (item: AdaptedPostItem, platformId: PlatformId) => void;
  onSaveAdaptPack: (idea: string, tone: string, items: AdaptedPostItem[]) => void;
  onNotify: (type: "success" | "error", text: string) => void;
}

const TARGET_PLATFORMS: Array<{
  id: PlatformId;
  label: string;
  limit: number;
  ratio: string;
  formatTip: string;
  recommendedTags: number;
}> = [
  {
    id: "instagram_post",
    label: "Instagram",
    limit: 2200,
    ratio: "4:5",
    formatTip: "Dikey 4:5 görsel önerilir · İlk 125 karakter görünür.",
    recommendedTags: 5,
  },
  {
    id: "x",
    label: "X",
    limit: 280,
    ratio: "16:9",
    formatTip: "16:9 görsel önerilir · Kısa ve net tek mesaj.",
    recommendedTags: 2,
  },
  {
    id: "facebook",
    label: "Facebook",
    limit: 5000,
    ratio: "1:1",
    formatTip: "1:1 veya 16:9 görsel önerilir.",
    recommendedTags: 3,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    limit: 3000,
    ratio: "1:1",
    formatTip: "1:1 görsel önerilir · Paragraflar arası boşluk bırakın.",
    recommendedTags: 4,
  },
  {
    id: "tiktok",
    label: "TikTok",
    limit: 2200,
    ratio: "9:16",
    formatTip: "9:16 dikey format · İlk satır dikkat çekici olmalı.",
    recommendedTags: 4,
  },
  {
    id: "youtube_shorts",
    label: "YouTube Shorts",
    limit: 500,
    ratio: "9:16",
    formatTip: "9:16 dikey video · Başlık ve açıklama kısa tutulmalı.",
    recommendedTags: 3,
  },
];

function parseHashtags(raw: string): string[] {
  return raw
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => (s.startsWith("#") ? s : `#${s}`));
}

export function MultiPlatformView({
  brandKit,
  onOpenInEditor,
  onSaveAdaptPack,
  onNotify,
}: MultiPlatformViewProps) {
  const [headline, setHeadline] = useState("Yeni koleksiyon şimdi yayında");
  const [caption, setCaption] = useState(
    "Günlük kullanımda sade tasarım ve uzun ömürlü kalite arayanlar için hazırladığımız yeni parçalarla tanışın."
  );
  const [hashtagInput, setHashtagInput] = useState(
    brandKit.defaultHashtags || "#tasarım #marka #yeni"
  );
  const [cta, setCta] = useState("Detayları incele");
  const [selectedIds, setSelectedIds] = useState<PlatformId[]>([
    "instagram_post",
    "x",
    "facebook",
    "linkedin",
  ]);
  const [copiedId, setCopiedId] = useState<PlatformId | null>(null);

  const hashtags = useMemo(() => parseHashtags(hashtagInput), [hashtagInput]);

  const togglePlatform = (id: PlatformId) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const formattedCards = useMemo(() => {
    return TARGET_PLATFORMS.filter((p) => selectedIds.includes(p.id)).map((platform) => {
      const scopedTags = hashtags.slice(0, platform.recommendedTags);
      const tagBlock = scopedTags.join(" ");
      const baseText = caption.trim();
      const combinedLength = [baseText, tagBlock].filter(Boolean).join("\n\n").length;
      const isOverLimit = combinedLength > platform.limit;
      const ratioPct = Math.min(100, Math.round((combinedLength / platform.limit) * 100));

      const item: AdaptedPostItem = {
        platform: platform.label,
        headline: headline.trim(),
        caption: baseText,
        hashtags: scopedTags,
        cta: cta.trim(),
        formatTip: platform.formatTip,
      };

      return {
        spec: platform,
        item,
        combinedLength,
        isOverLimit,
        ratioPct,
        fullCopyText: [baseText, tagBlock].filter(Boolean).join("\n\n"),
      };
    });
  }, [selectedIds, caption, hashtags, headline, cta]);

  const handleCopy = async (id: PlatformId, label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onNotify("success", `${label} metni kopyalandı.`);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      onNotify("error", "Panoya kopyalanamadı.");
    }
  };

  const handleSavePack = () => {
    if (formattedCards.length === 0) {
      onNotify("error", "Kaydetmek için en az bir platform seçin.");
      return;
    }
    if (!caption.trim() && !headline.trim()) {
      onNotify("error", "Lütfen en az bir başlık veya açıklama girin.");
      return;
    }
    onSaveAdaptPack(
      headline.trim() || caption.trim().slice(0, 60),
      brandKit.tone || TONE_OPTIONS[0],
      formattedCards.map((c) => c.item)
    );
    onNotify("success", `${formattedCards.length} platformluk paket taslaklara kaydedildi.`);
  };

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 space-y-8">
      <div className="bg-white border border-[#E6E6E2] rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#111315] tracking-tight">
              Çoklu platform format hazırlayıcı
            </h2>
            <p className="mt-1 text-sm text-[#5F646D]">
              Tek bir metin hazırlayın; her platformun karakter sınırına ve önerilen etiket sayısına göre anında kontrol edip editöre aktarın.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSavePack}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#111315] hover:bg-[#23272D] text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Paketi Kaydet
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
              Görsel başlığı
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Görselin üzerinde görünecek kısa başlık"
              className="w-full rounded-lg border border-[#DCDCD6] px-3.5 py-2 text-sm text-[#111315]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
              Harekete geçirici not (CTA)
            </label>
            <input
              type="text"
              value={cta}
              onChange={(e) => setCta(e.target.value)}
              placeholder="Örn: Profildeki bağlantıya göz at"
              className="w-full rounded-lg border border-[#DCDCD6] px-3.5 py-2 text-sm text-[#111315]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
            Gönderi açıklaması
          </label>
          <textarea
            rows={4}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Tüm platformlarda kullanmak istediğiniz ana açıklama metni..."
            className="w-full rounded-lg border border-[#DCDCD6] px-4 py-3 text-sm leading-relaxed text-[#111315] placeholder:text-[#989DA5] resize-y"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
              Etiketler (Hashtag)
            </label>
            <input
              type="text"
              value={hashtagInput}
              onChange={(e) => setHashtagInput(e.target.value)}
              placeholder="#sosyalmedya #marka #tasarım"
              className="w-full rounded-lg border border-[#DCDCD6] px-3.5 py-2 text-xs font-mono text-[#111315]"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#3B4048]">Hedef platformlar</p>
            <div className="flex flex-wrap gap-2">
              {TARGET_PLATFORMS.map((p) => {
                const active = selectedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => togglePlatform(p.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "bg-[#111315] text-white border-[#111315]"
                        : "bg-[#F7F7F5] text-[#4C515A] border-[#E0E0DA] hover:border-[#111315]"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {formattedCards.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {formattedCards.map(({ spec, item, combinedLength, isOverLimit, ratioPct, fullCopyText }) => (
            <article
              key={spec.id}
              className="bg-white border border-[#E6E6E2] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 border-b border-[#EFEFEB] pb-3">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-semibold text-[#111315]">{spec.label}</span>
                    <span className="text-[#9CA3AF]" aria-hidden="true">·</span>
                    <span className="text-xs font-mono-tabular text-[#6E737B]">{spec.ratio}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(spec.id, spec.label, fullCopyText)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5058] hover:text-[#111315] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedId === spec.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Kopyalandı
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Kopyala
                      </>
                    )}
                  </button>
                </div>

                {/* Live character limit bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={isOverLimit ? "text-[#DC2626] font-semibold" : "text-[#6E737B]"}>
                      {isOverLimit
                        ? `Limit ${combinedLength - spec.limit} karakter aşıldı`
                        : "Karakter limiti uygun"}
                    </span>
                    <span
                      className={`font-mono-tabular ${
                        isOverLimit ? "text-[#DC2626] font-semibold" : "text-[#4B5058]"
                      }`}
                    >
                      {combinedLength} / {spec.limit}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#EFEFEB] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isOverLimit
                          ? "bg-[#DC2626]"
                          : ratioPct > 85
                            ? "bg-[#D97706]"
                            : "bg-[#111315]"
                      }`}
                      style={{ width: `${ratioPct}%` }}
                    />
                  </div>
                </div>

                {item.headline && (
                  <h3 className="text-base font-bold text-[#111315] leading-snug">
                    {item.headline}
                  </h3>
                )}

                {item.caption && (
                  <p className="text-sm leading-relaxed whitespace-pre-line text-[#2F343C]">
                    {item.caption}
                  </p>
                )}

                {item.hashtags.length > 0 && (
                  <p className="text-xs font-mono text-[#5B626D]">
                    {item.hashtags.join(" ")}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[#EFEFEB] flex items-center justify-between gap-3">
                <p className="text-xs text-[#6E737B] truncate">{spec.formatTip}</p>
                <button
                  type="button"
                  onClick={() => onOpenInEditor(item, spec.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Editörde Aç
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="border border-dashed border-[#D6D6D0] rounded-xl py-16 px-6 text-center bg-white/50">
          <p className="text-sm font-semibold text-[#111315]">
            En az bir platform seçin
          </p>
          <p className="mt-1 text-sm text-[#6B7078] max-w-md mx-auto">
            Yukarıdaki platform butonlarından paylaşım yapacağınız kanalları işaretleyin.
          </p>
        </div>
      )}
    </div>
  );
}
