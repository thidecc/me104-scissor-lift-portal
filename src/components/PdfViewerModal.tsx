"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Eye,
  Highlighter,
  MousePointer2,
  PenLine,
  Pencil,
  Type,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type {
  ActiveTool,
  PdfDocumentMeta,
  PdfPageAnnotation,
  PenSettings,
} from "@/types/study";
import { PEN_COLORS } from "@/lib/helpers";
import { getPdfRecord, updatePdfMeta } from "@/lib/db";
import AnnotatableSurface from "./AnnotatableSurface";

interface PdfViewerModalProps {
  pdfMeta: PdfDocumentMeta | null;
  initialReviewMode: boolean;
  onClose: () => void;
  onMetaUpdated: (meta: PdfDocumentMeta) => void;
}

export default function PdfViewerModal({
  pdfMeta,
  initialReviewMode,
  onClose,
  onMetaUpdated,
}: PdfViewerModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);
  const [numPages, setNumPages] = useState(1);
  const [pageNum, setPageNum] = useState(1);
  const [zoom, setZoom] = useState(1.15);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState(0.707);

  const [reviewMode, setReviewMode] = useState(initialReviewMode);
  const [activeTool, setActiveTool] = useState<ActiveTool>("pen");
  const [penSettings, setPenSettings] = useState<PenSettings>({
    color: "#ef4444",
    width: 4,
    textColor: "#111827",
    textBg: "rgba(254, 243, 199, 0.94)",
    fontSize: 14,
  });

  const [annotationsByPage, setAnnotationsByPage] = useState<
    Record<number, PdfPageAnnotation>
  >({});

  // Load PDF binary from IndexedDB & initialize pdfjs
  useEffect(() => {
    if (!pdfMeta) return;
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);
    setPageNum(1);
    setAnnotationsByPage(pdfMeta.annotationsByPage || {});

    (async () => {
      try {
        const rec = await getPdfRecord(pdfMeta.id);
        if (!rec || cancelled) return;
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        // Clone ArrayBuffer so pdf.js worker transfer doesn't detach stored buffer
        const dataCopy = new Uint8Array(rec.data.slice(0));
        const loadingTask = pdfjs.getDocument({ data: dataCopy });
        const doc = await loadingTask.promise;
        if (cancelled) return;
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : "PDF yüklenirken bir hata oluştu."
          );
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pdfMeta]);

  // Render current page onto canvas
  useEffect(() => {
    if (loading || !pdfDocRef.current || !canvasRef.current) return;
    let cancelled = false;
    let renderTask: { cancel: () => void } | null = null;

    (async () => {
      try {
        const page = await pdfDocRef.current.getPage(pageNum);
        if (cancelled) return;
        const baseViewport = page.getViewport({ scale: 1 });
        setAspectRatio(baseViewport.width / baseViewport.height);

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: zoom * dpr });
        const canvas = canvasRef.current!;
        const ctx = canvas.getContext("2d")!;
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        const task = page.render({ canvasContext: ctx, viewport });
        renderTask = task;
        await task.promise;
      } catch {
        // Ignore cancelled render
      }
    })();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [loading, pageNum, zoom]);

  if (!pdfMeta) return null;

  const currentPageAnn: PdfPageAnnotation = annotationsByPage[pageNum] || {
    strokes: [],
    annotations: [],
  };

  const persistPageAnn = async (nextPageAnn: PdfPageAnnotation) => {
    const nextMap = { ...annotationsByPage, [pageNum]: nextPageAnn };
    setAnnotationsByPage(nextMap);
    const updated = await updatePdfMeta(pdfMeta.id, (rec) => ({
      ...rec,
      annotationsByPage: nextMap,
      updatedAt: Date.now(),
    }));
    if (updated) onMetaUpdated(updated);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-stone-900/95 backdrop-blur-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-stone-950 px-3 py-2.5 text-white sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/20"
          >
            <X className="h-4 w-4" />
            <span>Kapat</span>
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold">{pdfMeta.name}</h2>
            <p className="text-[11px] text-stone-400">
              Sayfa {pageNum} / {numPages}
            </p>
          </div>
        </div>

        {/* Center controls: Page & Zoom */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pageNum <= 1}
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
            className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20 disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[54px] text-center text-xs font-medium">
            {pageNum} / {numPages}
          </span>
          <button
            type="button"
            disabled={pageNum >= numPages}
            onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
            className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20 disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="mx-1 h-4 w-px bg-white/15" />

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(2)))}
            className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20"
            title="Uzaklaştır"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[42px] text-center text-xs">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.6, +(z + 0.2).toFixed(2)))}
            className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20"
            title="Yakınlaştır"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>

        {/* Review / Edit toggle */}
        <button
          type="button"
          onClick={() => setReviewMode((r) => !r)}
          className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            reviewMode
              ? "bg-emerald-500 text-white"
              : "bg-blue-600 text-white"
          }`}
        >
          {reviewMode ? (
            <>
              <Eye className="h-3.5 w-3.5" />
              <span>İnceleme Modu</span>
            </>
          ) : (
            <>
              <PenLine className="h-3.5 w-3.5" />
              <span>Çizim / Not Modu</span>
            </>
          )}
        </button>
      </div>

      {/* Edit Toolbar inside PDF */}
      {!reviewMode && (
        <div className="flex flex-wrap items-center justify-center gap-2 border-b border-white/10 bg-stone-900 px-3 py-2 text-white">
          <div className="flex items-center gap-1 rounded-lg bg-white/10 p-1">
            {[
              { id: "select" as ActiveTool, icon: MousePointer2, label: "Seç" },
              { id: "pen" as ActiveTool, icon: Pencil, label: "Kalem" },
              { id: "highlighter" as ActiveTool, icon: Highlighter, label: "Fosforlu" },
              { id: "text" as ActiveTool, icon: Type, label: "Metin Ekle" },
              { id: "eraser" as ActiveTool, icon: Eraser, label: "Silgi" },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTool(t.id)}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                    activeTool === t.id
                      ? "bg-blue-600 text-white"
                      : "text-stone-300 hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            {PEN_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                title={c.name}
                onClick={() =>
                  setPenSettings((p) => ({ ...p, color: c.value, textColor: c.value }))
                }
                style={{ backgroundColor: c.value }}
                className={`h-5 w-5 rounded-full border border-white/40 ${
                  penSettings.color === c.value ? "ring-2 ring-white ring-offset-1 ring-offset-stone-900" : ""
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-stone-300">
            <span>Kalınlık:</span>
            <input
              type="range"
              min={2}
              max={14}
              value={penSettings.width}
              onChange={(e) =>
                setPenSettings((p) => ({ ...p, width: Number(e.target.value) }))
              }
              className="h-1 w-20 accent-blue-500"
            />
          </div>

          {currentPageAnn.strokes.length > 0 && (
            <button
              type="button"
              onClick={() =>
                persistPageAnn({
                  ...currentPageAnn,
                  strokes: currentPageAnn.strokes.slice(0, -1),
                })
              }
              className="flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs hover:bg-white/20"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Geri Al
            </button>
          )}
        </div>
      )}

      {/* Scrollable PDF Page Canvas */}
      <div className="flex-1 overflow-auto p-4 sm:p-6">
        {loading ? (
          <div className="flex h-full items-center justify-center text-sm text-stone-300">
            PDF hazırlanıyor...
          </div>
        ) : errorMsg ? (
          <div className="mx-auto max-w-md rounded-xl bg-rose-950/70 p-4 text-center text-sm text-rose-200">
            {errorMsg}
          </div>
        ) : (
          <div
            style={{ width: `${Math.round(760 * zoom)}px` }}
            className="mx-auto max-w-none shadow-2xl"
          >
            <AnnotatableSurface
              aspectRatio={aspectRatio}
              strokes={currentPageAnn.strokes}
              annotations={currentPageAnn.annotations}
              reviewMode={reviewMode}
              activeTool={activeTool}
              penSettings={penSettings}
              onChangeStrokes={(strokes) =>
                persistPageAnn({ ...currentPageAnn, strokes })
              }
              onChangeAnnotations={(annotations) =>
                persistPageAnn({ ...currentPageAnn, annotations })
              }
            >
              <canvas ref={canvasRef} className="block h-auto w-full" />
            </AnnotatableSurface>
          </div>
        )}
      </div>
    </div>
  );
}
