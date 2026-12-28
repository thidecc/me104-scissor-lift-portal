"use client";

import React, { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  FileText,
  GripVertical,
  PenTool,
  Trash2,
  Upload,
} from "lucide-react";
import type { PdfDocumentMeta, PdfDocumentRecord } from "@/types/study";
import { formatBytes, formatDateShort, uid } from "@/lib/helpers";
import {
  deletePdfRecord,
  reorderPdfs,
  savePdfRecord,
  updatePdfMeta,
} from "@/lib/db";

interface PdfSectionProps {
  courseId: string;
  pdfs: PdfDocumentMeta[];
  reviewMode: boolean;
  onRefreshPdfs: () => Promise<void>;
  onOpenPdf: (pdf: PdfDocumentMeta) => void;
}

export default function PdfSection({
  courseId,
  pdfs,
  reviewMode,
  onRefreshPdfs,
  onOpenPdf,
}: PdfSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [draggingPdfId, setDraggingPdfId] = useState<string | null>(null);

  const selectedPdf = pdfs.find((p) => p.id === selectedId) || null;

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      let lastUploadedId: string | null = null;
      let nextOrder = pdfs.length;
      for (const file of Array.from(files)) {
        if (!file.name.toLowerCase().endsWith(".pdf")) continue;
        const buffer = await file.arrayBuffer();
        let pageCount = 1;
        try {
          const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer.slice(0)) })
            .promise;
          pageCount = doc.numPages;
        } catch {
          pageCount = 1;
        }

        const now = Date.now();
        const rec: PdfDocumentRecord = {
          id: uid("pdf"),
          courseId,
          order: nextOrder++,
          name: file.name,
          description: "",
          sizeBytes: file.size,
          pageCount,
          annotationsByPage: {},
          data: buffer,
          createdAt: now,
          updatedAt: now,
        };
        await savePdfRecord(rec);
        lastUploadedId = rec.id;
      }

      await onRefreshPdfs();
      if (lastUploadedId) setSelectedId(lastUploadedId);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDescriptionChange = async (pdfId: string, description: string) => {
    await updatePdfMeta(pdfId, (rec) => ({
      ...rec,
      description,
      updatedAt: Date.now(),
    }));
    await onRefreshPdfs();
  };

  const handleDelete = async (pdfId: string) => {
    await deletePdfRecord(pdfId);
    if (selectedId === pdfId) setSelectedId(null);
    await onRefreshPdfs();
  };

  const handleMovePdf = async (pdfId: string, dir: "up" | "down") => {
    const idx = pdfs.findIndex((p) => p.id === pdfId);
    if (idx === -1) return;
    const target = dir === "up" ? idx - 1 : idx + 1;
    if (target < 0 || target >= pdfs.length) return;
    const next = [...pdfs];
    [next[idx], next[target]] = [next[target], next[idx]];
    await reorderPdfs(next.map((p) => p.id));
    await onRefreshPdfs();
  };

  const handleDropReorder = async (targetPdfId: string) => {
    if (!draggingPdfId || draggingPdfId === targetPdfId) {
      setDraggingPdfId(null);
      return;
    }
    const fromIdx = pdfs.findIndex((p) => p.id === draggingPdfId);
    const toIdx = pdfs.findIndex((p) => p.id === targetPdfId);
    if (fromIdx === -1 || toIdx === -1) {
      setDraggingPdfId(null);
      return;
    }
    const next = [...pdfs];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setDraggingPdfId(null);
    await reorderPdfs(next.map((p) => p.id));
    await onRefreshPdfs();
  };

  const countAnnotations = (pdf: PdfDocumentMeta) => {
    let strokes = 0;
    let texts = 0;
    Object.values(pdf.annotationsByPage || {}).forEach((p) => {
      strokes += p.strokes?.length || 0;
      texts += p.annotations?.length || 0;
    });
    return strokes + texts;
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Upload Dropzone */}
      {!reviewMode && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
            dragActive
              ? "border-blue-500 bg-blue-50/70"
              : "border-stone-300 bg-white hover:border-blue-400 hover:bg-stone-50/70"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Upload className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-stone-800">
            {uploading
              ? "PDF yükleniyor..."
              : "PDF Dosyası Yükle veya Buraya Sürükle"}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Ders slaytları, çıkmış sorular, çalışma PDF&apos;leri — yükledikten sonra sırasını değiştirebilir ve açıklama ekleyebilirsin
          </p>
        </div>
      )}

      {/* Main Split: List + 1-Click Description Preview */}
      {pdfs.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center">
          <FileText className="mx-auto mb-3 h-10 w-10 text-stone-300" />
          <p className="text-sm font-semibold text-stone-700">
            Bu derste henüz PDF yok
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Düzenleme modunda yukarıdan çalışma veya soru PDF&apos;lerini ekleyebilirsin.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-12">
          {/* PDF List (Reorderable!) */}
          <div className="space-y-2 md:col-span-6">
            <p className="px-1 text-xs font-semibold uppercase tracking-wide text-stone-500">
              Dosyalar ({pdfs.length}) — Önizlemek için 1 kez tıkla
              {!reviewMode && " • Sürükleyerek veya oklarla sırala"}
            </p>
            {pdfs.map((pdf, idx) => {
              const isSelected = pdf.id === selectedId;
              const annCount = countAnnotations(pdf);
              return (
                <div
                  key={pdf.id}
                  draggable={!reviewMode}
                  onDragStart={() => setDraggingPdfId(pdf.id)}
                  onDragOver={(e) => {
                    if (!reviewMode && draggingPdfId) e.preventDefault();
                  }}
                  onDrop={() => handleDropReorder(pdf.id)}
                  onDragEnd={() => setDraggingPdfId(null)}
                  className={`flex items-center gap-2 rounded-xl border p-3 transition ${
                    isSelected
                      ? "border-blue-500 bg-blue-50/70 ring-1 ring-blue-500"
                      : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/70"
                  } ${draggingPdfId === pdf.id ? "opacity-50" : ""}`}
                >
                  {!reviewMode && (
                    <div
                      className="cursor-grab text-stone-400 active:cursor-grabbing"
                      title="Sürükleyip sırala"
                    >
                      <GripVertical className="h-4 w-4" />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedId(pdf.id)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        isSelected
                          ? "bg-blue-600 text-white"
                          : "bg-rose-50 text-rose-600"
                      }`}
                    >
                      <FileText className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-stone-800">
                        <span className="mr-1.5 text-xs font-bold text-stone-400">
                          {idx + 1}.
                        </span>
                        {pdf.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-stone-500">
                        <span>{pdf.pageCount} sayfa</span>
                        <span>•</span>
                        <span>{formatBytes(pdf.sizeBytes)}</span>
                        {annCount > 0 && (
                          <>
                            <span>•</span>
                            <span className="inline-flex items-center gap-0.5 font-medium text-blue-600">
                              <PenTool className="h-3 w-3" />
                              {annCount} not
                            </span>
                          </>
                        )}
                      </div>
                      {pdf.description && (
                        <p className="mt-1 line-clamp-1 text-xs text-stone-600">
                          {pdf.description}
                        </p>
                      )}
                    </div>
                  </button>

                  {!reviewMode && (
                    <div className="flex flex-col gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMovePdf(pdf.id, "up")}
                        className="rounded p-1 text-stone-400 hover:bg-stone-200/70 hover:text-stone-700 disabled:opacity-25"
                        title="Yukarı taşı"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === pdfs.length - 1}
                        onClick={() => handleMovePdf(pdf.id, "down")}
                        className="rounded p-1 text-stone-400 hover:bg-stone-200/70 hover:text-stone-700 disabled:opacity-25"
                        title="Aşağı taşı"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* 1-Click Inspection / Description Card */}
          <div className="md:col-span-6">
            {selectedPdf ? (
              <div className="sticky top-20 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                      İçerik Özeti
                    </span>
                    <h3 className="mt-1.5 break-words text-base font-bold text-stone-900">
                      {selectedPdf.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {selectedPdf.pageCount} sayfa • {formatBytes(selectedPdf.sizeBytes)} •{" "}
                      {formatDateShort(selectedPdf.createdAt)}
                    </p>
                  </div>
                  {!reviewMode && (
                    <button
                      type="button"
                      onClick={() => handleDelete(selectedPdf.id)}
                      className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                      title="PDF'i sil"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="mt-4">
                  <label className="mb-1.5 block text-xs font-semibold text-stone-600">
                    Bu PDF&apos;in içinde ne var?
                  </label>
                  {reviewMode ? (
                    <div className="min-h-[84px] rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm whitespace-pre-wrap leading-relaxed text-stone-700">
                      {selectedPdf.description?.trim()
                        ? selectedPdf.description
                        : "Bu PDF için henüz içerik açıklaması eklenmemiş."}
                    </div>
                  ) : (
                    <textarea
                      value={selectedPdf.description}
                      onChange={(e) =>
                        handleDescriptionChange(selectedPdf.id, e.target.value)
                      }
                      rows={4}
                      placeholder="Örn: 2024 Final çıkmış soruları + Simplex tablo çözümleri. Özellikle 3. ve 5. soruya tekrar bak!"
                      className="w-full resize-y rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-sm leading-relaxed text-stone-800 outline-none focus:border-blue-400 focus:bg-white placeholder:text-stone-400"
                    />
                  )}
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenPdf(selectedPdf)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>Eminim, PDF&apos;i Aç</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-stone-200 bg-stone-50/60 p-6 text-center">
                <FileText className="mb-2 h-8 w-8 text-stone-300" />
                <p className="text-sm font-medium text-stone-600">
                  Bir PDF&apos;e tıklayarak içeriğini gör
                </p>
                <p className="mt-1 max-w-xs text-xs text-stone-400">
                  Önce açıklamasını okuyup aradığın dosya olduğundan emin olduktan sonra &quot;PDF&apos;i Aç&quot; diyebilirsin.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
