"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import type { NoteBlock } from "@/types/study";

interface ImageLightboxProps {
  blocks: NoteBlock[];
  activeId: string | null;
  onNavigate: (nextId: string) => void;
  onClose: () => void;
}

function strokeToPath(points: Array<{ x: number; y: number }>, w: number, h: number): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    return `M ${points[0].x * w} ${points[0].y * h} L ${points[0].x * w + 0.5} ${points[0].y * h + 0.5}`;
  }
  return points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x * w} ${p.y * h}`)
    .join(" ");
}

export default function ImageLightbox({
  blocks,
  activeId,
  onNavigate,
  onClose,
}: ImageLightboxProps) {
  const currentIndex = activeId ? blocks.findIndex((b) => b.id === activeId) : -1;
  const block = currentIndex >= 0 ? blocks[currentIndex] : null;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < blocks.length - 1;

  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [swipeOffsetX, setSwipeOffsetX] = useState(0);

  // Touch pinch / pan / swipe refs
  const pinchStartDist = useRef<number | null>(null);
  const pinchStartScale = useRef<number>(1);
  const panStart = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);
  const swipeStart = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastTapRef = useRef<number>(0);

  useEffect(() => {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
    setSwipeOffsetX(0);
  }, [activeId]);

  useEffect(() => {
    if (!block) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && hasPrev) onNavigate(blocks[currentIndex - 1].id);
      if (e.key === "ArrowRight" && hasNext) onNavigate(blocks[currentIndex + 1].id);
      if (e.key === "+" || e.key === "=") setScale((s) => Math.min(5, +(s + 0.35).toFixed(2)));
      if (e.key === "-") setScale((s) => Math.max(1, +(s - 0.35).toFixed(2)));
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [block, hasPrev, hasNext, blocks, currentIndex, onNavigate, onClose]);

  if (!block) return null;

  const goPrev = () => {
    if (hasPrev) onNavigate(blocks[currentIndex - 1].id);
  };

  const goNext = () => {
    if (hasNext) onNavigate(blocks[currentIndex + 1].id);
  };

  const resetView = () => {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setScale((prev) => {
      const next = Math.max(1, Math.min(5, +(prev + delta).toFixed(2)));
      if (next === 1) setTranslate({ x: 0, y: 0 });
      return next;
    });
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDist.current = Math.hypot(dx, dy);
      pinchStartScale.current = scale;
      panStart.current = null;
      swipeStart.current = null;
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        if (scale > 1.2) {
          resetView();
        } else {
          setScale(2.3);
        }
        lastTapRef.current = 0;
        return;
      }
      lastTapRef.current = now;

      if (scale > 1) {
        panStart.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          tx: translate.x,
          ty: translate.y,
        };
      } else {
        // Track horizontal swipe for gallery navigation
        swipeStart.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          time: now,
        };
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDist.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const nextScale = Math.max(
        1,
        Math.min(5, +(pinchStartScale.current * (dist / pinchStartDist.current)).toFixed(2))
      );
      setScale(nextScale);
      if (nextScale === 1) setTranslate({ x: 0, y: 0 });
    } else if (e.touches.length === 1 && panStart.current && scale > 1) {
      const dx = e.touches[0].clientX - panStart.current.x;
      const dy = e.touches[0].clientY - panStart.current.y;
      setTranslate({
        x: panStart.current.tx + dx,
        y: panStart.current.ty + dy,
      });
    } else if (e.touches.length === 1 && swipeStart.current && scale === 1) {
      const dx = e.touches[0].clientX - swipeStart.current.x;
      const dy = e.touches[0].clientY - swipeStart.current.y;
      if (Math.abs(dx) > Math.abs(dy)) {
        setSwipeOffsetX(dx * 0.65);
      }
    }
  };

  const handleTouchEnd = () => {
    if (swipeStart.current && scale === 1) {
      if (swipeOffsetX < -55 && hasNext) {
        goNext();
      } else if (swipeOffsetX > 55 && hasPrev) {
        goPrev();
      }
    }
    setSwipeOffsetX(0);
    pinchStartDist.current = null;
    panStart.current = null;
    swipeStart.current = null;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return;
    panStart.current = {
      x: e.clientX,
      y: e.clientY,
      tx: translate.x,
      ty: translate.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!panStart.current || scale <= 1) return;
    setTranslate({
      x: panStart.current.tx + (e.clientX - panStart.current.x),
      y: panStart.current.ty + (e.clientY - panStart.current.y),
    });
  };

  const handleMouseUp = () => {
    panStart.current = null;
  };

  const aspectRatio = block.aspectRatio || 16 / 9;
  const viewBoxW = 1000;
  const viewBoxH = Math.round(1000 / Math.max(0.2, aspectRatio));
  const showDotGrid = block.type === "drawing" && block.canvasBg === "grid";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-stone-950/95 text-white backdrop-blur-sm">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold text-white">
              {currentIndex + 1} / {blocks.length}
            </span>
            <p className="truncate text-sm font-semibold text-white">
              {block.title ||
                (block.type === "drawing" ? "Boş Sayfa / Çizim" : "Görsel İnceleme")}
            </p>
          </div>
          <p className="mt-0.5 text-[11px] text-stone-400">
            Yana kaydırarak diğer görsellere geç • 2 parmakla yakınlaştır
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const next = Math.max(1, +(scale - 0.4).toFixed(2));
              setScale(next);
              if (next === 1) setTranslate({ x: 0, y: 0 });
            }}
            className="rounded-lg bg-white/10 p-2 hover:bg-white/20"
            title="Uzaklaştır"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="hidden min-w-[44px] text-center text-xs font-medium text-stone-300 sm:inline">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(5, +(s + 0.4).toFixed(2)))}
            className="rounded-lg bg-white/10 p-2 hover:bg-white/20"
            title="Yakınlaştır"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          {scale > 1 && (
            <button
              type="button"
              onClick={resetView}
              className="rounded-lg bg-white/10 p-2 hover:bg-white/20"
              title="Sıfırla"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="ml-1 flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-stone-900 hover:bg-stone-200"
          >
            <X className="h-4 w-4" />
            <span>Kapat</span>
          </button>
        </div>
      </div>

      {/* Interactive Zoom/Pan/Swipe Stage */}
      <div
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onDoubleClick={() => {
          if (scale > 1.2) resetView();
          else setScale(2.3);
        }}
        style={{ touchAction: "none" }}
        className={`relative flex flex-1 items-center justify-center overflow-hidden p-3 sm:px-14 ${
          scale > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
        }`}
      >
        {/* Prev Arrow */}
        {hasPrev && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            className="absolute left-2 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white shadow-lg backdrop-blur-xs transition hover:bg-black/80 sm:left-4"
            title="Önceki görsel (Sol Ok)"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        {/* Next Arrow */}
        {hasNext && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            className="absolute right-2 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white shadow-lg backdrop-blur-xs transition hover:bg-black/80 sm:right-4"
            title="Sonraki görsel (Sağ Ok)"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}

        <div
          style={{
            transform: `translate3d(${translate.x + swipeOffsetX}px, ${translate.y}px, 0) scale(${scale})`,
            transformOrigin: "center center",
            aspectRatio: `${aspectRatio}`,
            maxHeight: "100%",
            maxWidth: "100%",
          }}
          className="relative w-full max-w-5xl overflow-hidden rounded-lg bg-white shadow-2xl transition-transform duration-75"
        >
          {showDotGrid && (
            <div
              className="pointer-events-none absolute inset-0 opacity-45"
              style={{
                backgroundImage: "radial-gradient(#cbd5e1 1.2px, transparent 1.2px)",
                backgroundSize: "20px 20px",
              }}
            />
          )}

          {block.imageDataUrl && (
            <img
              src={block.imageDataUrl}
              alt={block.title || "Not görseli"}
              draggable={false}
              className="pointer-events-none block h-full w-full object-contain"
            />
          )}

          {/* Vector strokes */}
          <svg
            viewBox={`0 0 ${viewBoxW} ${viewBoxH}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {(block.strokes || []).map((stroke) => (
              <path
                key={stroke.id}
                d={strokeToPath(stroke.points, viewBoxW, viewBoxH)}
                fill="none"
                stroke={stroke.color}
                strokeWidth={stroke.width}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity={stroke.isHighlighter ? 0.35 : 1}
              />
            ))}
          </svg>

          {/* Text annotations */}
          {(block.annotations || []).map((ann) => (
            <div
              key={ann.id}
              style={{
                left: `${ann.x * 100}%`,
                top: `${ann.y * 100}%`,
                width: `${ann.width * 100}%`,
                backgroundColor: ann.bgColor,
                color: ann.color,
                fontSize: `${ann.fontSize}px`,
              }}
              className="pointer-events-none absolute whitespace-pre-wrap break-words rounded-lg px-2 py-1.5 font-medium leading-snug shadow-sm"
            >
              {ann.text}
            </div>
          ))}
        </div>
      </div>

      {/* Caption footer if exists */}
      {block.caption?.trim() && (
        <div className="border-t border-white/10 bg-stone-900/95 px-4 py-3">
          <p className="mx-auto max-w-3xl whitespace-pre-wrap text-sm leading-relaxed text-amber-100">
            {block.caption}
          </p>
        </div>
      )}
    </div>
  );
}
