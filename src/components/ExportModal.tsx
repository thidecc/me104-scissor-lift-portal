"use client";

import React, { useMemo, useState } from "react";
import { Check, ClipboardCopy, Download, FileText, Image as ImageIcon, X } from "lucide-react";
import type { NotePageGroup } from "@/lib/helpers";
import { parsePageRange } from "@/lib/helpers";
import {
  copySelectedPagesAsImageToClipboard,
  copySelectedPagesAsMarkdown,
  exportSelectedPagesToPdf,
} from "@/lib/exportUtils";

interface ExportModalProps {
  open: boolean;
  courseName: string;
  pages: NotePageGroup[];
  onClose: () => void;
}

export default function ExportModal({
  open,
  courseName,
  pages,
  onClose,
}: ExportModalProps) {
  const [rangeInput, setRangeInput] = useState("");
  const [selectedSet, setSelectedSet] = useState<number[]>(() =>
    pages.map((p) => p.pageNumber)
  );
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(
    null
  );

  const effectivePages = useMemo(() => {
    if (rangeInput.trim()) {
      return parsePageRange(rangeInput, pages.length);
    }
    return selectedSet.filter((n) => n >= 1 && n <= pages.length).sort((a, b) => a - b);
  }, [rangeInput, selectedSet, pages.length]);

  if (!open) return null;

  const togglePage = (num: number) => {
    setRangeInput("");
    setSelectedSet((prev) =>
      prev.includes(num) ? prev.filter((p) => p !== num) : [...prev, num].sort((a, b) => a - b)
    );
  };

  const selectAll = () => {
    setRangeInput("");
    setSelectedSet(pages.map((p) => p.pageNumber));
  };

  const runAction = async (kind: "pdf" | "image" | "text") => {
    if (effectivePages.length === 0) {
      setFeedback({ type: "err", msg: "En az bir sayfa seçmelisin." });
      return;
    }
    setBusyAction(kind);
    setFeedback(null);
    try {
      if (kind === "pdf") {
        await exportSelectedPagesToPdf(courseName, pages, effectivePages);
        setFeedback({
          type: "ok",
          msg: `Seçilen ${effectivePages.length} sayfa PDF olarak indirildi!`,
        });
      } else if (kind === "image") {
        await copySelectedPagesAsImageToClipboard(courseName, pages, effectivePages);
        setFeedback({
          type: "ok",
          msg: "Seçilen sayfalar yüksek çözünürlüklü görsel olarak panoya kopyalandı! ChatGPT / Gemini'ye doğrudan Ctrl+V ile yapıştırabilirsin.",
        });
      } else {
        await copySelectedPagesAsMarkdown(courseName, pages, effectivePages);
        setFeedback({
          type: "ok",
          msg: "Seçilen sayfalardaki tüm metin notları panoya kopyalandı!",
        });
      }
    } catch (err) {
      setFeedback({
        type: "err",
        msg: err instanceof Error ? err.message : "İşlem sırasında hata oluştu.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-stone-900">
              Kaydet &amp; Panoya Kopyala
            </h2>
            <p className="text-xs text-stone-500">
              {courseName} • Toplam {pages.length} sayfa
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Page selection */}
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-stone-700">
              Sayfa Seçimi
            </label>
            <button
              type="button"
              onClick={selectAll}
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              Tümünü Seç
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {pages.map((p) => {
              const active = effectivePages.includes(p.pageNumber);
              return (
                <button
                  key={p.pageNumber}
                  type="button"
                  onClick={() => togglePage(p.pageNumber)}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  {active && <Check className="h-3.5 w-3.5" />}
                  <span>Sayfa {p.pageNumber}</span>
                  <span className="text-[10px] opacity-70">({p.blocks.length})</span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">
              veya Sayfa Aralığı Yaz (örn: 1-2, 4)
            </label>
            <input
              type="text"
              value={rangeInput}
              onChange={(e) => setRangeInput(e.target.value)}
              placeholder={`Örn: 1-${pages.length} veya 1, 3`}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:bg-white"
            />
          </div>
        </div>

        {/* Feedback */}
        {feedback && (
          <div
            className={`mt-4 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
              feedback.type === "ok"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction("pdf")}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            <span>
              {busyAction === "pdf"
                ? "PDF Hazırlanıyor..."
                : `PDF Olarak Kaydet (${effectivePages.length} sayfa)`}
            </span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction("image")}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-800 transition hover:bg-blue-100 disabled:opacity-60"
          >
            <ImageIcon className="h-4 w-4" />
            <span>
              {busyAction === "image"
                ? "Kopyalanıyor..."
                : "Kaydetmeden Panoya Kopyala (AI'ya Ctrl+V)"}
            </span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction("text")}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 disabled:opacity-60"
          >
            <ClipboardCopy className="h-3.5 w-3.5" />
            <span>Sadece Metin Notlarını Kopyala (Markdown)</span>
          </button>
        </div>

        <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-stone-400">
          <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            İpucu: Tarayıcılar güvenlik gereği doğrudan ham PDF dosyasını panoya kopyalamaya izin vermez; bunun yerine seçili sayfaları çizim ve notlarınla birlikte tek parça HD görsel olarak panoya kopyalıyoruz — ChatGPT/Gemini&apos;ye anında yapıştırabilirsin.
          </span>
        </p>
      </div>
    </div>
  );
}
