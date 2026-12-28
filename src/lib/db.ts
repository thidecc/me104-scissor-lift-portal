import type {
  CardTone,
  Course,
  NoteBlock,
  NoteBlockType,
  NoteTag,
  PdfDocumentMeta,
  PdfDocumentRecord,
  PdfPageAnnotation,
  PenStroke,
  TextAnnotation,
} from "@/types/study";
import { STUDY_BUCKET, getSupabaseClient, isSupabaseConfigured } from "./supabase";

const DB_NAME = "final-notlarim-db";
const DB_VERSION = 1;

const STORE_COURSES = "courses";
const STORE_BLOCKS = "blocks";
const STORE_PDFS = "pdfs";

// ============================================================================
// IndexedDB Fallback (Local Dev without .env.local)
// ============================================================================

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB bu tarayıcıda desteklenmiyor."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_COURSES)) {
        db.createObjectStore(STORE_COURSES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_BLOCKS)) {
        const blockStore = db.createObjectStore(STORE_BLOCKS, { keyPath: "id" });
        blockStore.createIndex("courseId", "courseId", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_PDFS)) {
        const pdfStore = db.createObjectStore(STORE_PDFS, { keyPath: "id" });
        pdfStore.createIndex("courseId", "courseId", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txPromise<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      })
  );
}

// ============================================================================
// Supabase Row Mappers & Helpers
// ============================================================================

interface CourseRow {
  id: string;
  name: string;
  code: string | null;
  color: string | null;
  exam_tag: string | null;
  created_at: number;
  updated_at: number;
}

interface NoteBlockRow {
  id: string;
  course_id: string;
  sort_order: number;
  type: NoteBlockType;
  tag: NoteTag;
  title: string | null;
  image_url: string | null;
  aspect_ratio: number | null;
  width_percent: number;
  caption: string | null;
  content: string | null;
  bg_tone: CardTone | null;
  strokes: PenStroke[] | null;
  annotations: TextAnnotation[] | null;
  pinned: boolean | null;
  pin_label: string | null;
  canvas_bg: "white" | "grid" | null;
  created_at: number;
  updated_at: number;
}

interface CoursePdfRow {
  id: string;
  course_id: string;
  sort_order: number;
  name: string;
  description: string | null;
  size_bytes: number;
  page_count: number;
  storage_path: string;
  annotations_by_page: Record<number, PdfPageAnnotation> | null;
  created_at: number;
  updated_at: number;
}

function rowToCourse(r: CourseRow): Course {
  return {
    id: r.id,
    name: r.name,
    code: r.code || "",
    color: r.color || "#2563eb",
    examTag: r.exam_tag || "Final",
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  };
}

function courseToRow(c: Course): CourseRow {
  return {
    id: c.id,
    name: c.name,
    code: c.code || "",
    color: c.color || "#2563eb",
    exam_tag: c.examTag || "Final",
    created_at: c.createdAt,
    updated_at: c.updatedAt,
  };
}

function rowToBlock(r: NoteBlockRow): NoteBlock {
  return {
    id: r.id,
    courseId: r.course_id,
    order: r.sort_order ?? 0,
    type: r.type,
    tag: r.tag || "genel",
    title: r.title || "",
    imageDataUrl: r.image_url || undefined,
    aspectRatio: r.aspect_ratio || undefined,
    widthPercent: r.width_percent || 100,
    caption: r.caption || "",
    content: r.content || "",
    bgTone: r.bg_tone || "white",
    strokes: Array.isArray(r.strokes) ? r.strokes : [],
    annotations: Array.isArray(r.annotations) ? r.annotations : [],
    pinned: Boolean(r.pinned),
    pinLabel: r.pin_label || "",
    canvasBg: r.canvas_bg || "white",
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  };
}

function blockToRow(b: NoteBlock, imageUrl?: string): NoteBlockRow {
  return {
    id: b.id,
    course_id: b.courseId,
    sort_order: b.order,
    type: b.type,
    tag: b.tag || "genel",
    title: b.title || "",
    image_url: imageUrl ?? b.imageDataUrl ?? null,
    aspect_ratio: b.aspectRatio ?? null,
    width_percent: b.widthPercent || 100,
    caption: b.caption || "",
    content: b.content || "",
    bg_tone: b.bgTone || "white",
    strokes: b.strokes || [],
    annotations: b.annotations || [],
    pinned: Boolean(b.pinned),
    pin_label: b.pinLabel || "",
    canvas_bg: b.canvasBg || "white",
    created_at: b.createdAt,
    updated_at: b.updatedAt,
  };
}

function rowToPdfMeta(r: CoursePdfRow): PdfDocumentMeta {
  return {
    id: r.id,
    courseId: r.course_id,
    order: r.sort_order ?? 0,
    name: r.name,
    description: r.description || "",
    sizeBytes: Number(r.size_bytes || 0),
    pageCount: r.page_count || 1,
    annotationsByPage: r.annotations_by_page || {},
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  };
}

async function dataUrlToBlob(dataUrl: string): Promise<{ blob: Blob; ext: string }> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const mime = blob.type || "image/png";
  const ext = mime.includes("jpeg") || mime.includes("jpg") ? "jpg" : mime.includes("webp") ? "webp" : "png";
  return { blob, ext };
}

async function uploadImageDataUrlIfNeeded(block: NoteBlock): Promise<string | undefined> {
  const sb = getSupabaseClient();
  if (!sb || !block.imageDataUrl) return block.imageDataUrl;
  // Already an uploaded http(s) URL
  if (!block.imageDataUrl.startsWith("data:")) return block.imageDataUrl;

  const { blob, ext } = await dataUrlToBlob(block.imageDataUrl);
  const path = `images/${block.courseId}/${block.id}.${ext}`;
  const { error } = await sb.storage.from(STUDY_BUCKET).upload(path, blob, {
    contentType: blob.type || "image/png",
    upsert: true,
  });
  if (error) {
    console.error("Supabase image upload failed:", error);
    return block.imageDataUrl;
  }
  const { data } = sb.storage.from(STUDY_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

// ============================================================================
// Public Unified API (Supabase Cloud if configured, else IndexedDB Local)
// ============================================================================

export { isSupabaseConfigured };

// ---------- Courses ----------

export async function getAllCourses(): Promise<Course[]> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from("courses")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) throw error;
    return (data as CourseRow[]).map(rowToCourse);
  }
  const list = await txPromise<Course[]>(STORE_COURSES, "readonly", (s) => s.getAll());
  return list.sort((a, b) => a.createdAt - b.createdAt);
}

export async function saveCourse(course: Course): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("courses").upsert(courseToRow(course));
    if (error) throw error;
    return;
  }
  await txPromise(STORE_COURSES, "readwrite", (s) => s.put(course));
}

export async function deleteCourse(courseId: string): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("courses").delete().eq("id", courseId);
    if (error) throw error;
    return;
  }
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_COURSES, STORE_BLOCKS, STORE_PDFS], "readwrite");
    tx.objectStore(STORE_COURSES).delete(courseId);

    const blockIdx = tx.objectStore(STORE_BLOCKS).index("courseId");
    const blockReq = blockIdx.openCursor(IDBKeyRange.only(courseId));
    blockReq.onsuccess = () => {
      const cursor = blockReq.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };

    const pdfIdx = tx.objectStore(STORE_PDFS).index("courseId");
    const pdfReq = pdfIdx.openCursor(IDBKeyRange.only(courseId));
    pdfReq.onsuccess = () => {
      const cursor = pdfReq.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ---------- Note Blocks ----------

export async function getBlocksByCourse(courseId: string): Promise<NoteBlock[]> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from("note_blocks")
      .select("*")
      .eq("course_id", courseId)
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return (data as NoteBlockRow[]).map(rowToBlock);
  }
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BLOCKS, "readonly");
    const idx = tx.objectStore(STORE_BLOCKS).index("courseId");
    const req = idx.getAll(IDBKeyRange.only(courseId));
    req.onsuccess = () => {
      const items = (req.result as NoteBlock[]).sort((a, b) => a.order - b.order);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveBlock(block: NoteBlock): Promise<NoteBlock> {
  const sb = getSupabaseClient();
  if (sb) {
    const finalImageUrl = await uploadImageDataUrlIfNeeded(block);
    const row = blockToRow(block, finalImageUrl);
    const { error } = await sb.from("note_blocks").upsert(row);
    if (error) throw error;
    return finalImageUrl && finalImageUrl !== block.imageDataUrl
      ? { ...block, imageDataUrl: finalImageUrl }
      : block;
  }
  await txPromise(STORE_BLOCKS, "readwrite", (s) => s.put(block));
  return block;
}

export async function saveBlocksBulk(blocks: NoteBlock[]): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const rows: NoteBlockRow[] = [];
    for (const b of blocks) {
      const finalImageUrl = await uploadImageDataUrlIfNeeded(b);
      rows.push(blockToRow(b, finalImageUrl));
    }
    const { error } = await sb.from("note_blocks").upsert(rows);
    if (error) throw error;
    return;
  }
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_BLOCKS, "readwrite");
    const store = tx.objectStore(STORE_BLOCKS);
    for (const b of blocks) {
      store.put(b);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteBlock(blockId: string): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("note_blocks").delete().eq("id", blockId);
    if (error) throw error;
    return;
  }
  await txPromise(STORE_BLOCKS, "readwrite", (s) => s.delete(blockId));
}

// ---------- PDFs ----------

export async function getPdfMetasByCourse(courseId: string): Promise<PdfDocumentMeta[]> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from("course_pdfs")
      .select("*")
      .eq("course_id", courseId)
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return (data as CoursePdfRow[]).map(rowToPdfMeta);
  }
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PDFS, "readonly");
    const idx = tx.objectStore(STORE_PDFS).index("courseId");
    const req = idx.getAll(IDBKeyRange.only(courseId));
    req.onsuccess = () => {
      const records = (req.result as PdfDocumentRecord[]).sort((a, b) => {
        const ao = typeof a.order === "number" ? a.order : a.createdAt;
        const bo = typeof b.order === "number" ? b.order : b.createdAt;
        return ao - bo;
      });
      const metas: PdfDocumentMeta[] = records.map(({ data: _data, ...meta }) => meta);
      resolve(metas);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function reorderPdfs(orderedIds: string[]): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const now = Date.now();
    await Promise.all(
      orderedIds.map((id, idx) =>
        sb
          .from("course_pdfs")
          .update({ sort_order: idx, updated_at: now })
          .eq("id", id)
      )
    );
    return;
  }
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PDFS, "readwrite");
    const store = tx.objectStore(STORE_PDFS);
    orderedIds.forEach((id, idx) => {
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const rec = getReq.result as PdfDocumentRecord | undefined;
        if (rec) {
          store.put({ ...rec, order: idx, updatedAt: Date.now() });
        }
      };
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getPdfRecord(pdfId: string): Promise<PdfDocumentRecord | undefined> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from("course_pdfs")
      .select("*")
      .eq("id", pdfId)
      .single();
    if (error || !data) return undefined;
    const row = data as CoursePdfRow;
    const { data: urlData } = sb.storage
      .from(STUDY_BUCKET)
      .getPublicUrl(row.storage_path);
    const resp = await fetch(urlData.publicUrl);
    if (!resp.ok) throw new Error("PDF dosyası buluttan indirilemedi.");
    const buffer = await resp.arrayBuffer();
    return {
      ...rowToPdfMeta(row),
      data: buffer,
    };
  }
  return txPromise<PdfDocumentRecord | undefined>(STORE_PDFS, "readonly", (s) =>
    s.get(pdfId)
  );
}

export async function savePdfRecord(record: PdfDocumentRecord): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const storagePath = `pdfs/${record.courseId}/${record.id}.pdf`;
    const blob = new Blob([record.data], { type: "application/pdf" });
    const { error: upErr } = await sb.storage
      .from(STUDY_BUCKET)
      .upload(storagePath, blob, {
        contentType: "application/pdf",
        upsert: true,
      });
    if (upErr) throw upErr;

    const row: CoursePdfRow = {
      id: record.id,
      course_id: record.courseId,
      sort_order: record.order ?? 0,
      name: record.name,
      description: record.description || "",
      size_bytes: record.sizeBytes,
      page_count: record.pageCount,
      storage_path: storagePath,
      annotations_by_page: record.annotationsByPage || {},
      created_at: record.createdAt,
      updated_at: record.updatedAt,
    };
    const { error } = await sb.from("course_pdfs").upsert(row);
    if (error) throw error;
    return;
  }
  await txPromise(STORE_PDFS, "readwrite", (s) => s.put(record));
}

export async function updatePdfMeta(
  pdfId: string,
  updater: (rec: PdfDocumentRecord) => PdfDocumentRecord
): Promise<PdfDocumentMeta | null> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from("course_pdfs")
      .select("*")
      .eq("id", pdfId)
      .single();
    if (error || !data) return null;
    const row = data as CoursePdfRow;
    const fakeRec: PdfDocumentRecord = {
      ...rowToPdfMeta(row),
      data: new ArrayBuffer(0),
    };
    const next = updater(fakeRec);
    const { error: updErr } = await sb
      .from("course_pdfs")
      .update({
        description: next.description || "",
        annotations_by_page: next.annotationsByPage || {},
        updated_at: next.updatedAt,
      })
      .eq("id", pdfId);
    if (updErr) throw updErr;
    const { data: _d, ...meta } = next;
    return meta;
  }
  const existing = await getPdfRecord(pdfId);
  if (!existing) return null;
  const updated = updater(existing);
  await savePdfRecord(updated);
  const { data: _data, ...meta } = updated;
  return meta;
}

export async function deletePdfRecord(pdfId: string): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data } = await sb
      .from("course_pdfs")
      .select("storage_path")
      .eq("id", pdfId)
      .single();
    if (data?.storage_path) {
      await sb.storage.from(STUDY_BUCKET).remove([data.storage_path]);
    }
    const { error } = await sb.from("course_pdfs").delete().eq("id", pdfId);
    if (error) throw error;
    return;
  }
  await txPromise(STORE_PDFS, "readwrite", (s) => s.delete(pdfId));
}

// ---------- Seed initial sample data ----------

export async function seedIfEmpty(): Promise<Course[]> {
  const existing = await getAllCourses();
  if (existing.length > 0) return existing;

  const now = Date.now();
  const sampleCourses: Course[] = [
    {
      id: "course-optimizasyon",
      name: "Optimizasyon",
      code: "IE301",
      color: "#2563eb",
      examTag: "Final",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "course-olasilik",
      name: "Olasılık ve İstatistik",
      code: "IE202",
      color: "#059669",
      examTag: "Final",
      createdAt: now + 1,
      updatedAt: now + 1,
    },
    {
      id: "course-uretim",
      name: "Üretim Planlama",
      code: "IE310",
      color: "#d97706",
      examTag: "Final",
      createdAt: now + 2,
      updatedAt: now + 2,
    },
  ];

  for (const c of sampleCourses) {
    await saveCourse(c);
  }

  const starterBlocks: NoteBlock[] = [
    {
      id: "block-welcome-1",
      courseId: "course-optimizasyon",
      order: 0,
      type: "text",
      tag: "onemli",
      title: "Hızlı Başlangıç: Nasıl Kullanılır?",
      widthPercent: 100,
      bgTone: "amber",
      pinned: true,
      pinLabel: "Başlangıç Rehberi",
      content:
        "• Bilgisayarda ekran görüntüsü (Win + Shift + S) alıp bu ekranda doğrudan Ctrl + V yapabilirsin — görsel anında not akışına eklenir.\n• Her görselin genişliğini kaydırıcı ile ayarlayabilir, üzerine kalemle çizebilir veya istediğin konuma sürüklenebilir/boyutlanabilir metin kutusu ekleyebilirsin.\n• Telefondan çalışırken sağ üstten 'İnceleme Modu'na geç: yanlışlıkla karalama veya sürükleme olmaz, görsele dokunup tam ekranda yana kaydırarak gezebilir ve 2 parmakla yakınlaştırabilirsin.\n• 'Dosyalar & PDF' sekmesinde PDF'leri sıralayabilir, 1 tıkla açıklamasını görüp emin olunca açabilir ve PDF üstüne de çizebilirsin.",
      strokes: [],
      annotations: [],
      createdAt: now,
      updatedAt: now,
    },
  ];

  await saveBlocksBulk(starterBlocks);
  return sampleCourses;
}
