import type { CardTone, NoteBlock, NoteTag } from "@/types/study";

export function uid(prefix = "id"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateShort(ts: number): string {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ts));
}

export function readImageBlob(
  blob: Blob
): Promise<{ dataUrl: string; aspectRatio: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || 800;
        const h = img.naturalHeight || 600;
        resolve({
          dataUrl,
          aspectRatio: w / h,
          width: w,
          height: h,
        });
      };
      img.onerror = () => reject(new Error("Görsel yüklenemedi."));
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error("Dosya okunamadı."));
    reader.readAsDataURL(blob);
  });
}

export interface NotePageGroup {
  pageNumber: number;
  blocks: NoteBlock[];
}

export function splitBlocksIntoPages(blocks: NoteBlock[]): NotePageGroup[] {
  const sorted = [...blocks].sort((a, b) => a.order - b.order);
  const pages: NotePageGroup[] = [];
  let current: NoteBlock[] = [];
  let pageNum = 1;

  for (const block of sorted) {
    if (block.type === "page_break") {
      pages.push({ pageNumber: pageNum, blocks: current });
      pageNum += 1;
      current = [];
    } else {
      current.push(block);
    }
  }
  pages.push({ pageNumber: pageNum, blocks: current });
  return pages;
}

export function parsePageRange(input: string, totalPages: number): number[] {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed || trimmed === "all" || trimmed === "hepsi" || trimmed === "tümü") {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const result = new Set<number>();
  const parts = trimmed.split(",");
  for (const raw of parts) {
    const part = raw.trim();
    if (!part) continue;
    if (part.includes("-")) {
      const [startStr, endStr] = part.split("-");
      const start = Math.max(1, parseInt(startStr.trim(), 10));
      const end = Math.min(totalPages, parseInt(endStr.trim(), 10));
      if (!isNaN(start) && !isNaN(end) && start <= end) {
        for (let p = start; p <= end; p++) result.add(p);
      }
    } else {
      const num = parseInt(part, 10);
      if (!isNaN(num) && num >= 1 && num <= totalPages) {
        result.add(num);
      }
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

export const COURSE_COLORS = [
  "#2563eb", // Mavi
  "#059669", // Zümrüt
  "#d97706", // Kehribar
  "#dc2626", // Kırmızı
  "#7c3aed", // Mor
  "#0891b2", // Camgöbeği
  "#db2777", // Pembe
  "#475569", // Arduvaz
];

export const PEN_COLORS = [
  { name: "Kırmızı", value: "#ef4444" },
  { name: "Mavi", value: "#2563eb" },
  { name: "Siyah", value: "#111827" },
  { name: "Yeşil", value: "#16a34a" },
  { name: "Turuncu", value: "#f97316" },
  { name: "Mor", value: "#9333ea" },
  { name: "Sarı", value: "#eab308" },
];

export const TEXT_BG_OPTIONS = [
  { name: "Sarı Not", value: "rgba(254, 243, 199, 0.94)" },
  { name: "Beyaz", value: "rgba(255, 255, 255, 0.94)" },
  { name: "Açık Mavi", value: "rgba(219, 234, 254, 0.94)" },
  { name: "Açık Pembe", value: "rgba(255, 228, 230, 0.94)" },
  { name: "Şeffaf", value: "transparent" },
];

export const TAG_META: Record<
  NoteTag,
  { label: string; bg: string; text: string; border: string }
> = {
  genel: {
    label: "Not",
    bg: "bg-stone-100",
    text: "text-stone-700",
    border: "border-stone-200",
  },
  onemli: {
    label: "Önemli",
    bg: "bg-amber-100",
    text: "text-amber-800",
    border: "border-amber-200",
  },
  formul: {
    label: "Formül",
    bg: "bg-blue-100",
    text: "text-blue-800",
    border: "border-blue-200",
  },
  hata: {
    label: "Hata / Tuzak",
    bg: "bg-rose-100",
    text: "text-rose-800",
    border: "border-rose-200",
  },
  ezber: {
    label: "Ezber",
    bg: "bg-purple-100",
    text: "text-purple-800",
    border: "border-purple-200",
  },
};

export const CARD_TONE_STYLES: Record<CardTone, string> = {
  white: "bg-white border-stone-200",
  amber: "bg-amber-50/80 border-amber-200/80",
  blue: "bg-blue-50/75 border-blue-200/80",
  rose: "bg-rose-50/75 border-rose-200/80",
  emerald: "bg-emerald-50/75 border-emerald-200/80",
};
