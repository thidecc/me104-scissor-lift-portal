"use client";

import React, { useRef, useState } from "react";
import { GripVertical, Trash2 } from "lucide-react";
import type {
  ActiveTool,
  PenSettings,
  PenStroke,
  TextAnnotation,
} from "@/types/study";
import { uid } from "@/lib/helpers";

interface AnnotatableSurfaceProps {
  imageSrc?: string;
  aspectRatio: number;
  strokes: PenStroke[];
  annotations: TextAnnotation[];
  reviewMode: boolean;
  activeTool: ActiveTool;
  penSettings: PenSettings;
  onChangeStrokes: (strokes: PenStroke[]) => void;
  onChangeAnnotations: (annotations: TextAnnotation[]) => void;
  onOpenLightbox?: () => void;
  showGrid?: boolean;
  children?: React.ReactNode; // Optional custom background (e.g. PDF canvas)
}

function strokeToSvgPath(points: Array<{ x: number; y: number }>, w: number, h: number): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x * w} ${p.y * h} L ${p.x * w + 0.5} ${p.y * h + 0.5}`;
  }
  let d = `M ${points[0].x * w} ${points[0].y * h}`;
  for (let i = 1; i < points.length; i++) {
    d += ` L ${points[i].x * w} ${points[i].y * h}`;
  }
  return d;
}

export default function AnnotatableSurface({
  imageSrc,
  aspectRatio,
  strokes,
  annotations,
  reviewMode,
  activeTool,
  penSettings,
  onChangeStrokes,
  onChangeAnnotations,
  onOpenLightbox,
  showGrid = false,
  children,
}: AnnotatableSurfaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [draftStroke, setDraftStroke] = useState<PenStroke | null>(null);
  const [isErasing, setIsErasing] = useState(false);

  // Drag-to-define text area state
  const [textDraftRect, setTextDraftRect] = useState<{
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  } | null>(null);

  // Moving or resizing existing text annotation
  const [dragAnn, setDragAnn] = useState<{
    id: string;
    mode: "move" | "resize";
    originMouseX: number;
    originMouseY: number;
    originX: number;
    originY: number;
    originW: number;
  } | null>(null);

  const [focusedAnnId, setFocusedAnnId] = useState<string | null>(null);

  const getNormalizedPoint = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    };
  };

  const eraseAtPoint = (pt: { x: number; y: number }) => {
    const threshold = 0.028;
    const next = strokes.filter((stroke) => {
      return !stroke.points.some(
        (p) => Math.hypot(p.x - pt.x, p.y - pt.y) < threshold
      );
    });
    if (next.length !== strokes.length) {
      onChangeStrokes(next);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reviewMode) return;
    if ((e.target as HTMLElement).closest("[data-annotation-box]")) return;

    const pt = getNormalizedPoint(e.clientX, e.clientY);

    if (activeTool === "pen" || activeTool === "highlighter") {
      e.currentTarget.setPointerCapture(e.pointerId);
      const isHighlighter = activeTool === "highlighter";
      setDraftStroke({
        id: uid("str"),
        color: penSettings.color,
        width: isHighlighter ? Math.max(18, penSettings.width * 3.5) : penSettings.width,
        isHighlighter,
        points: [pt],
      });
    } else if (activeTool === "eraser") {
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsErasing(true);
      eraseAtPoint(pt);
    } else if (activeTool === "text") {
      e.currentTarget.setPointerCapture(e.pointerId);
      setTextDraftRect({ startX: pt.x, startY: pt.y, curX: pt.x, curY: pt.y });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reviewMode) return;

    if (dragAnn && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const dx = (e.clientX - dragAnn.originMouseX) / rect.width;
      const dy = (e.clientY - dragAnn.originMouseY) / rect.height;
      onChangeAnnotations(
        annotations.map((ann) => {
          if (ann.id !== dragAnn.id) return ann;
          if (dragAnn.mode === "move") {
            return {
              ...ann,
              x: Math.max(0, Math.min(1 - ann.width, dragAnn.originX + dx)),
              y: Math.max(0, Math.min(0.92, dragAnn.originY + dy)),
            };
          } else {
            return {
              ...ann,
              width: Math.max(0.12, Math.min(1 - ann.x, dragAnn.originW + dx)),
            };
          }
        })
      );
      return;
    }

    const pt = getNormalizedPoint(e.clientX, e.clientY);

    if (draftStroke) {
      setDraftStroke((prev) =>
        prev ? { ...prev, points: [...prev.points, pt] } : null
      );
    } else if (isErasing) {
      eraseAtPoint(pt);
    } else if (textDraftRect) {
      setTextDraftRect((prev) => (prev ? { ...prev, curX: pt.x, curY: pt.y } : null));
    }
  };

  const handlePointerUp = () => {
    if (dragAnn) {
      setDragAnn(null);
      return;
    }
    if (draftStroke) {
      onChangeStrokes([...strokes, draftStroke]);
      setDraftStroke(null);
    }
    if (isErasing) {
      setIsErasing(false);
    }
    if (textDraftRect) {
      const minX = Math.min(textDraftRect.startX, textDraftRect.curX);
      const minY = Math.min(textDraftRect.startY, textDraftRect.curY);
      const dragW = Math.abs(textDraftRect.curX - textDraftRect.startX);
      const width = dragW > 0.08 ? Math.min(0.95 - minX, dragW) : Math.min(0.38, 0.96 - minX);

      const newAnn: TextAnnotation = {
        id: uid("txt"),
        x: Math.min(minX, 0.84),
        y: Math.min(minY, 0.88),
        width: Math.max(0.16, width),
        text: "",
        color: penSettings.textColor,
        bgColor: penSettings.textBg,
        fontSize: penSettings.fontSize,
      };
      onChangeAnnotations([...annotations, newAnn]);
      setFocusedAnnId(newAnn.id);
      setTextDraftRect(null);
    }
  };

  const isDrawingActive =
    !reviewMode &&
    (activeTool === "pen" ||
      activeTool === "highlighter" ||
      activeTool === "eraser" ||
      activeTool === "text");

  const cursorClass = reviewMode
    ? "cursor-zoom-in"
    : activeTool === "pen" || activeTool === "highlighter"
      ? "cursor-crosshair"
      : activeTool === "text"
        ? "cursor-text"
        : activeTool === "eraser"
          ? "cursor-cell"
          : "cursor-default";

  const viewBoxW = 1000;
  const viewBoxH = Math.round(1000 / Math.max(0.2, aspectRatio));
  const allStrokes = draftStroke ? [...strokes, draftStroke] : strokes;

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={() => {
        if (reviewMode && onOpenLightbox) {
          onOpenLightbox();
        }
      }}
      style={{
        aspectRatio: children ? undefined : `${aspectRatio}`,
        touchAction: isDrawingActive ? "none" : "auto",
      }}
      className={`relative w-full overflow-hidden rounded-xl border border-stone-200/90 bg-white select-none ${cursorClass}`}
    >
      {/* Optional dot-grid background for standalone drawing pads */}
      {showGrid && (
        <div
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage: "radial-gradient(#cbd5e1 1.2px, transparent 1.2px)",
            backgroundSize: "20px 20px",
          }}
        />
      )}

      {/* Image background */}
      {imageSrc && (
        <img
          src={imageSrc}
          alt="Ders notu görseli"
          draggable={false}
          className="pointer-events-none block h-full w-full object-contain"
        />
      )}

      {/* Custom children (e.g. PDF canvas) */}
      {children}

      {/* Vector SVG Stroke Overlay */}
      <svg
        viewBox={`0 0 ${viewBoxW} ${viewBoxH}`}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {allStrokes.map((stroke) => (
          <path
            key={stroke.id}
            d={strokeToSvgPath(stroke.points, viewBoxW, viewBoxH)}
            fill="none"
            stroke={stroke.color}
            strokeWidth={stroke.width}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity={stroke.isHighlighter ? 0.35 : 1}
          />
        ))}
      </svg>

      {/* Dragging rectangle preview when placing a text box */}
      {textDraftRect && (
        <div
          className="pointer-events-none absolute rounded-md border-2 border-dashed border-blue-500 bg-blue-500/10"
          style={{
            left: `${Math.min(textDraftRect.startX, textDraftRect.curX) * 100}%`,
            top: `${Math.min(textDraftRect.startY, textDraftRect.curY) * 100}%`,
            width: `${Math.max(4, Math.abs(textDraftRect.curX - textDraftRect.startX) * 100)}%`,
            height: `${Math.max(4, Math.abs(textDraftRect.curY - textDraftRect.startY) * 100)}%`,
          }}
        />
      )}

      {/* Positioned & Resizable Text Annotations */}
      {annotations.map((ann) => {
        const isSelected = focusedAnnId === ann.id && !reviewMode;
        return (
          <div
            key={ann.id}
            data-annotation-box="true"
            style={{
              left: `${ann.x * 100}%`,
              top: `${ann.y * 100}%`,
              width: `${ann.width * 100}%`,
              backgroundColor: ann.bgColor,
            }}
            className={`absolute rounded-lg transition-shadow ${
              reviewMode
                ? "pointer-events-none shadow-xs"
                : isSelected
                  ? "ring-2 ring-blue-500 shadow-md"
                  : "ring-1 ring-black/15 shadow-xs hover:ring-blue-400"
            }`}
          >
            {!reviewMode && (
              <div className="flex items-center justify-between gap-1 border-b border-black/10 px-1.5 py-0.5 text-[10px] text-stone-500">
                <button
                  type="button"
                  title="Konumu taşı"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDragAnn({
                      id: ann.id,
                      mode: "move",
                      originMouseX: e.clientX,
                      originMouseY: e.clientY,
                      originX: ann.x,
                      originY: ann.y,
                      originW: ann.width,
                    });
                  }}
                  className="flex cursor-grab items-center gap-0.5 active:cursor-grabbing"
                >
                  <GripVertical className="h-3 w-3" />
                  <span>Taşı</span>
                </button>
                <button
                  type="button"
                  title="Metin kutusunu sil"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeAnnotations(annotations.filter((a) => a.id !== ann.id));
                  }}
                  className="rounded p-0.5 text-stone-400 hover:bg-rose-100 hover:text-rose-600"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )}

            {reviewMode ? (
              <div
                style={{ color: ann.color, fontSize: `${ann.fontSize}px` }}
                className="whitespace-pre-wrap break-words px-2 py-1.5 font-medium leading-snug"
              >
                {ann.text}
              </div>
            ) : (
              <textarea
                autoFocus={focusedAnnId === ann.id}
                value={ann.text}
                placeholder="Not yaz..."
                rows={Math.max(1, ann.text.split("\n").length)}
                onFocus={() => setFocusedAnnId(ann.id)}
                onChange={(e) => {
                  const val = e.target.value;
                  onChangeAnnotations(
                    annotations.map((a) => (a.id === ann.id ? { ...a, text: val } : a))
                  );
                }}
                style={{ color: ann.color, fontSize: `${ann.fontSize}px` }}
                className="w-full resize-none bg-transparent px-2 py-1 font-medium leading-snug outline-none placeholder:text-stone-400"
              />
            )}

            {/* Right-edge resize handle for text box area */}
            {!reviewMode && (
              <div
                title="Genişliği ayarla"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setDragAnn({
                    id: ann.id,
                    mode: "resize",
                    originMouseX: e.clientX,
                    originMouseY: e.clientY,
                    originX: ann.x,
                    originY: ann.y,
                    originW: ann.width,
                  });
                }}
                className="absolute top-1/2 -right-1.5 h-6 w-3 -translate-y-1/2 cursor-ew-resize rounded-full border border-blue-400 bg-white shadow-sm hover:bg-blue-50"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
