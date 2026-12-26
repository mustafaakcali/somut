import { DEFAULT_BRAND_KIT, INITIAL_SAVED_DRAFTS } from "../constants";
import { BrandKit, SavedDraft } from "../types";

const DRAFTS_KEY = "kare_studio_drafts_v1";
const BRAND_KEY = "kare_studio_brand_v1";
const PHOTOS_KEY = "kare_studio_photos_v1";

export interface UploadedPhoto {
  id: string;
  name: string;
  dataUrl: string;
  createdAt: string;
  naturalWidth?: number;
  naturalHeight?: number;
}

export function measureImageDimensions(
  src: string
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      } else {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function loadUploadedPhotos(): UploadedPhoto[] {
  try {
    const raw = localStorage.getItem(PHOTOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as UploadedPhoto[];
  } catch {
    return [];
  }
}

export function saveUploadedPhotos(photos: UploadedPhoto[]): void {
  try {
    localStorage.setItem(PHOTOS_KEY, JSON.stringify(photos));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadDrafts(): SavedDraft[] {
  try {
    const raw = localStorage.getItem(DRAFTS_KEY);
    if (!raw) return INITIAL_SAVED_DRAFTS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return INITIAL_SAVED_DRAFTS;
    return parsed as SavedDraft[];
  } catch {
    return INITIAL_SAVED_DRAFTS;
  }
}

export function saveDrafts(drafts: SavedDraft[]): void {
  try {
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadBrandKit(): BrandKit {
  try {
    const raw = localStorage.getItem(BRAND_KEY);
    if (!raw) return DEFAULT_BRAND_KIT;
    const parsed = JSON.parse(raw);
    const merged = { ...DEFAULT_BRAND_KIT, ...parsed } as BrandKit;
    if (merged.brandName === "Kare Stüdyo") merged.brandName = "SoMuT";
    if (merged.handle === "@karestudio") merged.handle = "@somut";
    return merged;
  } catch {
    return DEFAULT_BRAND_KIT;
  }
}

export function saveBrandKit(kit: BrandKit): void {
  try {
    localStorage.setItem(BRAND_KEY, JSON.stringify(kit));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function formatTimeSeconds(totalSec: number): string {
  const safe = Math.max(0, totalSec);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe - Math.floor(safe)) * 10);
  if (mins > 0) {
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `00:${String(secs).padStart(2, "0")}.${tenths}`;
}

export function formatRelativeDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
