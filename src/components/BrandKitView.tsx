import { useState } from "react";
import { Check } from "lucide-react";
import { FONT_OPTIONS, TONE_OPTIONS } from "../constants";
import { BrandKit, CanvasFontId } from "../types";

interface BrandKitViewProps {
  brandKit: BrandKit;
  onSave: (kit: BrandKit) => void;
}

const ACCENT_PRESETS = ["#2563EB", "#111315", "#059669", "#D97706", "#DC2626", "#4F46E5"];

export function BrandKitView({ brandKit, onSave }: BrandKitViewProps) {
  const [form, setForm] = useState<BrandKit>(brandKit);
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="max-w-[780px] mx-auto px-5 sm:px-8 py-8">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E6E6E2] rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div>
          <h2 className="font-display text-xl font-bold text-[#111315] tracking-tight">
            Marka Kiti
          </h2>
          <p className="mt-1 text-sm text-[#5F646D]">
            Buradaki bilgiler yeni gönderi ve görsel şablonlarına otomatik olarak aktarılır.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
              Marka veya hesap adı
            </label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
              Kullanıcı adı
            </label>
            <input
              type="text"
              value={form.handle}
              onChange={(e) => setForm({ ...form, handle: e.target.value })}
              placeholder="@markaniz"
              className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm font-mono text-[#111315]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
              Sektör
            </label>
            <input
              type="text"
              value={form.sector}
              onChange={(e) => setForm({ ...form, sector: e.target.value })}
              className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
              Varsayılan ses tonu
            </label>
            <select
              value={form.tone}
              onChange={(e) => setForm({ ...form, tone: e.target.value })}
              className="w-full rounded-lg border border-[#DCDCD6] bg-white px-3 py-2 text-sm text-[#111315]"
            >
              {TONE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
            Hedef kitle
          </label>
          <input
            type="text"
            value={form.audience}
            onChange={(e) => setForm({ ...form, audience: e.target.value })}
            className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
            Marka notları
          </label>
          <textarea
            rows={3}
            value={form.voiceNotes}
            onChange={(e) => setForm({ ...form, voiceNotes: e.target.value })}
            placeholder="Örn: Sade ve anlaşılır cümleler kur, aşırı ünlem kullanma..."
            className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2.5 text-sm leading-relaxed text-[#111315] resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#EFEFEB]">
          <div>
            <label className="block text-xs font-semibold text-[#3B4048] mb-2">
              Vurgu rengi
            </label>
            <div className="flex items-center gap-2.5">
              {ACCENT_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setForm({ ...form, accentColor: hex })}
                  aria-label={`Renk ${hex}`}
                  className={`h-8 w-8 rounded-full border transition-transform cursor-pointer ${
                    form.accentColor === hex
                      ? "border-[#111315] scale-110 ring-2 ring-black/15"
                      : "border-transparent"
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
              Varsayılan yazı tipi
            </label>
            <select
              value={form.defaultFont}
              onChange={(e) =>
                setForm({ ...form, defaultFont: e.target.value as CanvasFontId })
              }
              className="w-full rounded-lg border border-[#DCDCD6] bg-white px-3 py-2 text-sm text-[#111315]"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3B4048] mb-1.5">
            Varsayılan etiketler
          </label>
          <input
            type="text"
            value={form.defaultHashtags}
            onChange={(e) => setForm({ ...form, defaultHashtags: e.target.value })}
            className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-xs font-mono text-[#111315]"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#111315] hover:bg-[#23272D] text-white px-6 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
          >
            {saved ? (
              <>
                <Check className="h-4 w-4" />
                Kaydedildi
              </>
            ) : (
              "Marka Kitini Kaydet"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
