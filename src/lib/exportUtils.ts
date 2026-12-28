import { jsPDF } from "jspdf";
import type { NoteBlock, PenStroke, TextAnnotation } from "@/types/study";
import type { NotePageGroup } from "./helpers";
import { TAG_META } from "./helpers";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Görsel dışa aktarma için yüklenemedi."));
    img.src = src;
  });
}

function drawStrokesOnCtx(
  ctx: CanvasRenderingContext2D,
  strokes: PenStroke[],
  offsetX: number,
  offsetY: number,
  width: number,
  height: number
) {
  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = stroke.color;
    ctx.globalAlpha = stroke.isHighlighter ? 0.35 : 1;
    ctx.lineWidth = Math.max(1.5, (stroke.width / 1000) * width);

    ctx.beginPath();
    const first = stroke.points[0];
    ctx.moveTo(offsetX + first.x * width, offsetY + first.y * height);
    for (let i = 1; i < stroke.points.length; i++) {
      const pt = stroke.points[i];
      ctx.lineTo(offsetX + pt.x * width, offsetY + pt.y * height);
    }
    if (stroke.points.length === 1) {
      ctx.lineTo(offsetX + first.x * width + 0.5, offsetY + first.y * height + 0.5);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split("\n");
  const lines: string[] = [];
  for (const p of paragraphs) {
    if (!p) {
      lines.push("");
      continue;
    }
    const words = p.split(" ");
    let line = "";
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

function drawAnnotationsOnCtx(
  ctx: CanvasRenderingContext2D,
  annotations: TextAnnotation[],
  offsetX: number,
  offsetY: number,
  width: number,
  height: number
) {
  for (const ann of annotations) {
    if (!ann.text.trim()) continue;
    ctx.save();
    const boxX = offsetX + ann.x * width;
    const boxY = offsetY + ann.y * height;
    const boxW = Math.max(80, ann.width * width);
    const fontSize = Math.max(14, (ann.fontSize / 720) * width);
    ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    const padX = 10;
    const padY = 8;
    const lineHeight = fontSize * 1.35;
    const lines = wrapTextLines(ctx, ann.text, boxW - padX * 2);
    const boxH = lines.length * lineHeight + padY * 2;

    if (ann.bgColor && ann.bgColor !== "transparent") {
      ctx.fillStyle = ann.bgColor;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 8);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.12)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.fillStyle = ann.color || "#111827";
    ctx.textBaseline = "top";
    lines.forEach((line, idx) => {
      ctx.fillText(line, boxX + padX, boxY + padY + idx * lineHeight);
    });
    ctx.restore();
  }
}

export async function renderPageToCanvas(
  courseName: string,
  page: NotePageGroup
): Promise<HTMLCanvasElement> {
  const PAGE_W = 1240;
  const PAD = 56;
  const CONTENT_W = PAGE_W - PAD * 2;

  // Measure pass
  const measureCanvas = document.createElement("canvas");
  measureCanvas.width = PAGE_W;
  measureCanvas.height = 100;
  const mctx = measureCanvas.getContext("2d")!;

  interface PreparedBlock {
    block: NoteBlock;
    img?: HTMLImageElement;
    renderW: number;
    mediaH: number;
    captionLines: string[];
    textLines: string[];
    totalH: number;
  }

  const prepared: PreparedBlock[] = [];
  let cursorY = PAD + 70; // Header height

  for (const block of page.blocks) {
    const renderW = Math.round((CONTENT_W * (block.widthPercent || 100)) / 100);
    let totalH = 0;

    if (block.title) {
      totalH += 36;
    }

    if (block.type === "image" && block.imageDataUrl) {
      const img = await loadImage(block.imageDataUrl);
      const ratio = block.aspectRatio || img.naturalWidth / img.naturalHeight || 1.5;
      const mediaH = Math.round(renderW / ratio);
      totalH += mediaH + 16;

      let captionLines: string[] = [];
      if (block.caption?.trim()) {
        mctx.font = '500 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        captionLines = wrapTextLines(mctx, block.caption.trim(), renderW - 28);
        totalH += captionLines.length * 32 + 28;
      }

      prepared.push({
        block,
        img,
        renderW,
        mediaH,
        captionLines,
        textLines: [],
        totalH: totalH + 24,
      });
      cursorY += totalH + 44;
    } else if (block.type === "drawing") {
      const ratio = block.aspectRatio || 16 / 9;
      const mediaH = Math.round(renderW / ratio);
      totalH += mediaH + 20;
      prepared.push({
        block,
        renderW,
        mediaH,
        captionLines: [],
        textLines: [],
        totalH: totalH + 24,
      });
      cursorY += totalH + 44;
    } else if (block.type === "text") {
      mctx.font = '400 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const textLines = wrapTextLines(mctx, block.content || "", renderW - 48);
      const boxH = Math.max(70, textLines.length * 36 + 44);
      totalH += boxH;
      prepared.push({
        block,
        renderW,
        mediaH: boxH,
        captionLines: [],
        textLines,
        totalH: totalH + 20,
      });
      cursorY += totalH + 40;
    }
  }

  const finalH = Math.max(900, cursorY + PAD);
  const canvas = document.createElement("canvas");
  canvas.width = PAGE_W;
  canvas.height = finalH;
  const ctx = canvas.getContext("2d")!;

  // Background
  ctx.fillStyle = "#faf9f6";
  ctx.fillRect(0, 0, PAGE_W, finalH);

  // Header
  ctx.fillStyle = "#1a1916";
  ctx.font = '700 32px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textBaseline = "top";
  ctx.fillText(courseName, PAD, PAD);

  ctx.fillStyle = "#6b665c";
  ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const pageLabel = `Sayfa ${page.pageNumber}`;
  const labelW = ctx.measureText(pageLabel).width;
  ctx.fillText(pageLabel, PAGE_W - PAD - labelW, PAD + 6);

  ctx.strokeStyle = "#e5e2d9";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, PAD + 48);
  ctx.lineTo(PAGE_W - PAD, PAD + 48);
  ctx.stroke();

  // Render blocks
  let y = PAD + 74;
  for (const item of prepared) {
    const { block, img, renderW, mediaH, captionLines, textLines } = item;
    const x = PAD;

    if (block.title) {
      const tagLabel = TAG_META[block.tag]?.label || "Not";
      ctx.fillStyle = "#1a1916";
      ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(`[${tagLabel}] ${block.title}`, x, y);
      y += 36;
    }

    if (block.type === "image" && img) {
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(x, y, renderW, mediaH, 12);
      ctx.fill();
      ctx.clip();
      ctx.drawImage(img, x, y, renderW, mediaH);
      ctx.restore();

      ctx.strokeStyle = "#e2dfd6";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, renderW, mediaH, 12);
      ctx.stroke();

      drawStrokesOnCtx(ctx, block.strokes || [], x, y, renderW, mediaH);
      drawAnnotationsOnCtx(ctx, block.annotations || [], x, y, renderW, mediaH);
      y += mediaH + 14;

      if (captionLines.length > 0) {
        const capH = captionLines.length * 32 + 24;
        ctx.fillStyle = "#fffbeb";
        ctx.strokeStyle = "#fde68a";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x, y, renderW, capH, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#292524";
        ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        captionLines.forEach((line, idx) => {
          ctx.fillText(line, x + 16, y + 12 + idx * 32);
        });
        y += capH + 14;
      }

      y += 28;
    } else if (block.type === "drawing") {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dedad0";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, renderW, mediaH, 12);
      ctx.fill();
      ctx.stroke();

      drawStrokesOnCtx(ctx, block.strokes || [], x, y, renderW, mediaH);
      drawAnnotationsOnCtx(ctx, block.annotations || [], x, y, renderW, mediaH);
      y += mediaH + 40;
    } else if (block.type === "text") {
      const toneBg: Record<string, string> = {
        white: "#ffffff",
        amber: "#fffbeb",
        blue: "#eff6ff",
        rose: "#fff1f2",
        emerald: "#ecfdf5",
      };
      ctx.fillStyle = toneBg[block.bgTone || "white"] || "#ffffff";
      ctx.strokeStyle = "#e2dfd6";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, renderW, mediaH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#1c1917";
      ctx.font = '400 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      textLines.forEach((line, idx) => {
        ctx.fillText(line, x + 24, y + 22 + idx * 36);
      });
      y += mediaH + 36;
    }
  }

  return canvas;
}

export async function exportSelectedPagesToPdf(
  courseName: string,
  allPages: NotePageGroup[],
  selectedPageNumbers: number[]
): Promise<void> {
  const chosen = allPages.filter((p) => selectedPageNumbers.includes(p.pageNumber));
  if (chosen.length === 0) return;

  let pdf: jsPDF | null = null;

  for (let i = 0; i < chosen.length; i++) {
    const canvas = await renderPageToCanvas(courseName, chosen[i]);
    const imgData = canvas.toDataURL("image/jpeg", 0.92);
    // Fit width to A4 width (210mm), keep dynamic height so nothing gets sliced mid-screenshot
    const pdfWidthMm = 210;
    const pdfHeightMm = Math.max(297, (canvas.height / canvas.width) * pdfWidthMm);

    if (!pdf) {
      pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: [pdfWidthMm, pdfHeightMm],
      });
    } else {
      pdf.addPage([pdfWidthMm, pdfHeightMm], "portrait");
    }
    pdf.addImage(imgData, "JPEG", 0, 0, pdfWidthMm, pdfHeightMm);
  }

  if (pdf) {
    const safeName = courseName
      .toLowerCase()
      .replace(/[^a-z0-9ğüşıöç]+/gi, "-")
      .replace(/^-|-$/g, "");
    pdf.save(`${safeName || "ders-notlari"}-sayfa-${selectedPageNumbers.join("-")}.pdf`);
  }
}

export async function copySelectedPagesAsImageToClipboard(
  courseName: string,
  allPages: NotePageGroup[],
  selectedPageNumbers: number[]
): Promise<void> {
  const chosen = allPages.filter((p) => selectedPageNumbers.includes(p.pageNumber));
  if (chosen.length === 0) throw new Error("Kopyalanacak sayfa seçilmedi.");

  const canvases: HTMLCanvasElement[] = [];
  for (const p of chosen) {
    canvases.push(await renderPageToCanvas(courseName, p));
  }

  // Stitch selected pages vertically into a single crisp PNG for direct Ctrl+V into AI tools
  const totalHeight = canvases.reduce((acc, c) => acc + c.height, 0);
  const maxWidth = Math.max(...canvases.map((c) => c.width));
  const combined = document.createElement("canvas");
  combined.width = maxWidth;
  combined.height = totalHeight;
  const ctx = combined.getContext("2d")!;
  let offsetY = 0;
  for (const c of canvases) {
    ctx.drawImage(c, 0, offsetY);
    offsetY += c.height;
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    combined.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error("Görsel oluşturulamadı."));
    }, "image/png");
  });

  if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
    throw new Error("Bu tarayıcı görsel panoya kopyalamayı desteklemiyor.");
  }

  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

export async function copySelectedPagesAsMarkdown(
  courseName: string,
  allPages: NotePageGroup[],
  selectedPageNumbers: number[]
): Promise<void> {
  const chosen = allPages.filter((p) => selectedPageNumbers.includes(p.pageNumber));
  const lines: string[] = [`# ${courseName}`, ""];

  for (const page of chosen) {
    lines.push(`## Sayfa ${page.pageNumber}`);
    for (const b of page.blocks) {
      if (b.title) lines.push(`### [${TAG_META[b.tag]?.label || "Not"}] ${b.title}`);
      if (b.type === "text" && b.content) {
        lines.push(b.content);
      }
      if (b.type === "image") {
        lines.push(`*(Ekran Görüntüsü)*`);
        if (b.caption) lines.push(`> ${b.caption}`);
      }
      if (b.annotations && b.annotations.length > 0) {
        for (const ann of b.annotations) {
          if (ann.text.trim()) lines.push(`- Görsel içi not: ${ann.text.trim()}`);
        }
      }
      lines.push("");
    }
  }

  await navigator.clipboard.writeText(lines.join("\n"));
}
