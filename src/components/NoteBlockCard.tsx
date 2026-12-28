"use client";

import React from "react";
import {
  ArrowDown,
  ArrowUp,
  Eraser,
  Grid2X2,
  Maximize2,
  Pin,
  Scissors,
  Square,
  Trash2,
  Undo2,
} from "lucide-react";
import type {
  ActiveTool,
  CardTone,
  NoteBlock,
  NoteTag,
  PenSettings,
} from "@/types/study";
import { CARD_TONE_STYLES, TAG_META } from "@/lib/helpers";
import AnnotatableSurface from "./AnnotatableSurface";

interface NoteBlockCardProps {
  block: NoteBlock;
  index: number;
  totalCount: number;
  reviewMode: boolean;
  activeTool: ActiveTool;
  penSettings: PenSettings;
  highlighted?: boolean;
  onUpdate: (updated: NoteBlock) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, dir: "up" | "down") => void;
  onOpenLightbox: (block: NoteBlock) => void;
}

const TONE_DOTS: Array<{ tone: CardTone; bg: string; label: string }> = [
  { tone: "white", bg: "bg-white border-stone-300", label: "Beyaz" },
  { tone: "amber", bg: "bg-amber-200 border-amber-400", label: "Sarı" },
  { tone: "blue", bg: "bg-blue-200 border-blue-400", label: "Mavi" },
  { tone: "rose", bg: "bg-rose-200 border-rose-400", label: "Kırmızı" },
  { tone: "emerald", bg: "bg-emerald-200 border-emerald-400", label: "Yeşil" },
];

export default function NoteBlockCard({
  block,
  index,
  totalCount,
  reviewMode,
  activeTool,
  penSettings,
  highlighted = false,
  onUpdate,
  onDelete,
  onMove,
  onOpenLightbox,
}: NoteBlockCardProps) {
  // Page Break Divider
  if (block.type === "page_break") {
    return (
      <div id={`block-${block.id}`} className="my-5 flex items-center gap-3 scroll-mt-32">
        <div className="h-px flex-1 border-t-2 border-dashed border-stone-300" />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-200/80 px-3 py-1 text-xs font-semibold text-stone-600">
          <Scissors className="h-3.5 w-3.5" />
          Sayfa Sonu (PDF Ayırıcı)
        </span>
        <div className="h-px flex-1 border-t-2 border-dashed border-stone-300" />
        {!reviewMode && (
          <button
            type="button"
            onClick={() => onDelete(block.id)}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
            title="Sayfa ayırıcıyı sil"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    );
  }

  const tagInfo = TAG_META[block.tag || "genel"];

  const handleUndoStroke = () => {
    if (!block.strokes || block.strokes.length === 0) return;
    onUpdate({
      ...block,
      strokes: block.strokes.slice(0, -1),
      updatedAt: Date.now(),
    });
  };

  const handleClearStrokes = () => {
    if (!block.strokes?.length) return;
    onUpdate({
      ...block,
      strokes: [],
      updatedAt: Date.now(),
    });
  };

  const togglePin = () => {
    const nextPinned = !block.pinned;
    onUpdate({
      ...block,
      pinned: nextPinned,
      pinLabel:
        nextPinned && !block.pinLabel
          ? block.title?.trim() || "İşaretli Bölüm"
          : block.pinLabel,
      updatedAt: Date.now(),
    });
  };

  return (
    <article
      id={`block-${block.id}`}
      style={{ width: `${block.widthPercent || 100}%` }}
      className="mx-auto max-w-full scroll-mt-36 transition-[width] duration-150"
    >
      <div
        className={`rounded-2xl border shadow-xs transition-all duration-300 ${
          block.type === "text"
            ? CARD_TONE_STYLES[block.bgTone || "white"]
            : "border-stone-200/90 bg-white"
        } ${reviewMode ? "p-3 sm:p-4" : "p-3 sm:p-4 hover:shadow-sm"} ${
          highlighted
            ? "ring-4 ring-amber-400/70 border-amber-400"
            : block.pinned
              ? "border-amber-300/90"
              : ""
        }`}
      >
        {/* Pinned Banner inside card */}
        {block.pinned && (
          <div className="mb-2.5 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-1.5 text-xs text-amber-900 border border-amber-200/80">
            <Pin className="h-3.5 w-3.5 shrink-0 fill-amber-500 text-amber-600" />
            {reviewMode ? (
              <span className="font-semibold">
                {block.pinLabel || block.title || "Sabitlenen Bölüm"}
              </span>
            ) : (
              <input
                type="text"
                value={block.pinLabel || ""}
                onChange={(e) =>
                  onUpdate({
                    ...block,
                    pinLabel: e.target.value,
                    updatedAt: Date.now(),
                  })
                }
                placeholder="Pin etiketi (örn: Vize konuları buradan başlıyor)"
                className="min-w-0 flex-1 bg-transparent font-semibold text-amber-900 outline-none placeholder:font-normal placeholder:text-amber-600/70"
              />
            )}
          </div>
        )}

        {/* Header Bar */}
        {reviewMode ? (
          (block.title || block.tag !== "genel") && (
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              {block.tag !== "genel" && (
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tagInfo.bg} ${tagInfo.text} ${tagInfo.border}`}
                >
                  {tagInfo.label}
                </span>
              )}
              {block.title && (
                <h3 className="text-sm font-semibold text-stone-800">{block.title}</h3>
              )}
            </div>
          )
        ) : (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <select
                value={block.tag || "genel"}
                onChange={(e) =>
                  onUpdate({
                    ...block,
                    tag: e.target.value as NoteTag,
                    updatedAt: Date.now(),
                  })
                }
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold outline-none ${tagInfo.bg} ${tagInfo.text} ${tagInfo.border}`}
              >
                <option value="genel">Not</option>
                <option value="onemli">Önemli</option>
                <option value="formul">Formül</option>
                <option value="hata">Hata / Tuzak</option>
                <option value="ezber">Ezber</option>
              </select>

              <input
                type="text"
                value={block.title || ""}
                onChange={(e) =>
                  onUpdate({
                    ...block,
                    title: e.target.value,
                    updatedAt: Date.now(),
                  })
                }
                placeholder="Kısa başlık (opsiyonel, örn: Soru 3 - Dualite)"
                className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-stone-800 outline-none placeholder:font-normal placeholder:text-stone-400"
              />
            </div>

            {/* Right Controls */}
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Pin / Bookmark button */}
              <button
                type="button"
                onClick={togglePin}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition ${
                  block.pinned
                    ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                    : "text-stone-500 hover:bg-stone-100 hover:text-amber-700"
                }`}
                title="Hızlı atlama için sabitle (Pin)"
              >
                <Pin
                  className={`h-3.5 w-3.5 ${block.pinned ? "fill-amber-500 text-amber-600" : ""}`}
                />
                <span className="hidden sm:inline">{block.pinned ? "Pinli" : "Pinle"}</span>
              </button>

              {/* Width Resizer */}
              <div
                className="flex items-center gap-1.5 rounded-lg bg-stone-100 px-2 py-1"
                title="Genişlik ayarı"
              >
                <span className="text-[11px] font-medium text-stone-500">
                  {block.widthPercent || 100}%
                </span>
                <input
                  type="range"
                  min={40}
                  max={100}
                  step={5}
                  value={block.widthPercent || 100}
                  onChange={(e) =>
                    onUpdate({
                      ...block,
                      widthPercent: Number(e.target.value),
                      updatedAt: Date.now(),
                    })
                  }
                  className="h-1 w-16 accent-blue-600 sm:w-20"
                />
              </div>

              {block.type === "text" && (
                <div className="flex items-center gap-1 rounded-lg bg-stone-100 px-1.5 py-1">
                  {TONE_DOTS.map((t) => (
                    <button
                      key={t.tone}
                      type="button"
                      title={t.label}
                      onClick={() =>
                        onUpdate({ ...block, bgTone: t.tone, updatedAt: Date.now() })
                      }
                      className={`h-3.5 w-3.5 rounded-full border ${t.bg} ${
                        (block.bgTone || "white") === t.tone
                          ? "ring-2 ring-blue-500 ring-offset-1"
                          : ""
                      }`}
                    />
                  ))}
                </div>
              )}

              {block.type === "drawing" && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdate({
                      ...block,
                      canvasBg: block.canvasBg === "grid" ? "white" : "grid",
                      updatedAt: Date.now(),
                    })
                  }
                  className="flex items-center gap-1 rounded-lg bg-stone-100 px-2 py-1 text-[11px] font-medium text-stone-600 hover:bg-stone-200"
                  title="Arka planı değiştir (Düz Beyaz / Noktalı)"
                >
                  {block.canvasBg === "grid" ? (
                    <>
                      <Grid2X2 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Noktalı</span>
                    </>
                  ) : (
                    <>
                      <Square className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Beyaz</span>
                    </>
                  )}
                </button>
              )}

              {(block.type === "image" || block.type === "drawing") && (
                <>
                  {block.strokes.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={handleUndoStroke}
                        className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                        title="Son çizimi geri al"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleClearStrokes}
                        className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-rose-600"
                        title="Tüm çizimleri temizle"
                      >
                        <Eraser className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenLightbox(block)}
                    className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-blue-600"
                    title="Tam ekran galeride incele"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}

              <button
                type="button"
                disabled={index === 0}
                onClick={() => onMove(block.id, "up")}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 disabled:opacity-30"
                title="Yukarı taşı"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={index === totalCount - 1}
                onClick={() => onMove(block.id, "down")}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 disabled:opacity-30"
                title="Aşağı taşı"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(block.id)}
                className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                title="Sil"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Body Content */}
        {(block.type === "image" || block.type === "drawing") && (
          <div className="space-y-2.5">
            <AnnotatableSurface
              imageSrc={block.type === "image" ? block.imageDataUrl : undefined}
              aspectRatio={block.aspectRatio || 16 / 9}
              strokes={block.strokes || []}
              annotations={block.annotations || []}
              reviewMode={reviewMode}
              activeTool={activeTool}
              penSettings={penSettings}
              showGrid={block.type === "drawing" && block.canvasBg === "grid"}
              onChangeStrokes={(strokes) =>
                onUpdate({ ...block, strokes, updatedAt: Date.now() })
              }
              onChangeAnnotations={(annotations) =>
                onUpdate({ ...block, annotations, updatedAt: Date.now() })
              }
              onOpenLightbox={() => onOpenLightbox(block)}
            />

            {/* Quick thought caption below image or blank page */}
            {reviewMode ? (
              block.caption?.trim() ? (
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-sm whitespace-pre-wrap leading-relaxed text-stone-800">
                  {block.caption}
                </div>
              ) : null
            ) : (
              <textarea
                value={block.caption || ""}
                onChange={(e) =>
                  onUpdate({ ...block, caption: e.target.value, updatedAt: Date.now() })
                }
                rows={Math.max(2, (block.caption || "").split("\n").length)}
                placeholder={
                  block.type === "drawing"
                    ? "Bu boş sayfa için alt açıklama (opsiyonel)..."
                    : "Görsel notu ekle... (örn: Burada katsayı negatif olursa eşitsizlik yön değiştirir, önce bunu kontrol et!)"
                }
                className="w-full resize-y rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2 text-sm leading-relaxed text-stone-800 outline-none transition focus:border-blue-400 focus:bg-white placeholder:text-stone-400"
              />
            )}
          </div>
        )}

        {block.type === "text" &&
          (reviewMode ? (
            <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-stone-800">
              {block.content}
            </div>
          ) : (
            <textarea
              value={block.content || ""}
              onChange={(e) =>
                onUpdate({ ...block, content: e.target.value, updatedAt: Date.now() })
              }
              rows={Math.max(3, (block.content || "").split("\n").length + 1)}
              placeholder="Formül, çözüm mantığı veya ezber notunu buraya yaz..."
              className="w-full resize-y bg-transparent text-[15px] leading-relaxed text-stone-800 outline-none placeholder:text-stone-400"
            />
          ))}
      </div>
    </article>
  );
}
