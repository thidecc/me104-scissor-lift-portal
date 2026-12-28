export type NoteTag = "genel" | "onemli" | "formul" | "hata" | "ezber";

export interface Course {
  id: string;
  name: string;
  code: string;
  color: string;
  examTag: string;
  createdAt: number;
  updatedAt: number;
}

export interface StrokePoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

export interface PenStroke {
  id: string;
  color: string;
  width: number; // px at 1000px reference width
  isHighlighter?: boolean;
  points: StrokePoint[];
}

export interface TextAnnotation {
  id: string;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  width: number; // normalized 0.1..0.95
  text: string;
  color: string;
  bgColor: string;
  fontSize: number; // px at desktop scale
}

export type NoteBlockType = "image" | "text" | "drawing" | "page_break";

export type CardTone = "white" | "amber" | "blue" | "rose" | "emerald";

export interface NoteBlock {
  id: string;
  courseId: string;
  order: number;
  type: NoteBlockType;
  tag: NoteTag;
  title?: string;
  // Image & drawing fields
  imageDataUrl?: string;
  aspectRatio?: number; // width / height
  widthPercent: number; // 35..100
  caption?: string;
  strokes: PenStroke[];
  annotations: TextAnnotation[];
  // Text block fields
  content?: string;
  bgTone?: CardTone;
  // Pin / Jump bookmark fields
  pinned?: boolean;
  pinLabel?: string;
  // Blank page background style
  canvasBg?: "white" | "grid";
  createdAt: number;
  updatedAt: number;
}

export interface PdfPageAnnotation {
  strokes: PenStroke[];
  annotations: TextAnnotation[];
}

export interface PdfDocumentMeta {
  id: string;
  courseId: string;
  order?: number;
  name: string;
  description: string;
  sizeBytes: number;
  pageCount: number;
  annotationsByPage: Record<number, PdfPageAnnotation>;
  createdAt: number;
  updatedAt: number;
}

export interface PdfDocumentRecord extends PdfDocumentMeta {
  data: ArrayBuffer;
}

export type ActiveTool = "select" | "pen" | "highlighter" | "eraser" | "text";

export interface PenSettings {
  color: string;
  width: number;
  textColor: string;
  textBg: string;
  fontSize: number;
}
