"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  BookMarked,
  CheckCircle2,
  ClipboardPaste,
  Download,
  Eraser,
  Eye,
  FilePlus2,
  FileText,
  FolderOpen,
  Highlighter,
  ImagePlus,
  Menu,
  MousePointer2,
  PenLine,
  Pencil,
  Pin,
  Plus,
  Scissors,
  Sparkles,
  StickyNote,
  Trash2,
  Type,
  X,
} from "lucide-react";
import type {
  ActiveTool,
  Course,
  NoteBlock,
  NoteTag,
  PdfDocumentMeta,
  PenSettings,
} from "@/types/study";
import {
  COURSE_COLORS,
  PEN_COLORS,
  TAG_META,
  TEXT_BG_OPTIONS,
  readImageBlob,
  splitBlocksIntoPages,
  uid,
} from "@/lib/helpers";
import {
  deleteBlock,
  deleteCourse,
  getAllCourses,
  getBlocksByCourse,
  getPdfMetasByCourse,
  isSupabaseConfigured,
  saveBlock,
  saveBlocksBulk,
  saveCourse,
  seedIfEmpty,
} from "@/lib/db";
import NoteBlockCard from "./NoteBlockCard";
import ImageLightbox from "./ImageLightbox";
import PdfSection from "./PdfSection";
import PdfViewerModal from "./PdfViewerModal";
import ExportModal from "./ExportModal";

type ActiveTab = "notes" | "pdfs";

export default function StudyApp() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [blocks, setBlocks] = useState<NoteBlock[]>([]);
  const [pdfs, setPdfs] = useState<PdfDocumentMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>("notes");
  const [reviewMode, setReviewMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tagFilter, setTagFilter] = useState<NoteTag | "all">("all");

  // Drawing / editing tool state
  const [activeTool, setActiveTool] = useState<ActiveTool>("select");
  const [penSettings, setPenSettings] = useState<PenSettings>({
    color: "#ef4444",
    width: 4,
    textColor: "#111827",
    textBg: "rgba(254, 243, 199, 0.94)",
    fontSize: 15,
  });

  // Modals & navigation helpers
  const [lightboxBlockId, setLightboxBlockId] = useState<string | null>(null);
  const [activePdf, setActivePdf] = useState<PdfDocumentMeta | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");

  // Add course form
  const [addingCourse, setAddingCourse] = useState(false);
  const [newCourseName, setNewCourseName] = useState("");
  const [newCourseCode, setNewCourseCode] = useState("");
  const [newCourseColor, setNewCourseColor] = useState(COURSE_COLORS[0]);

  // Toast notification
  const [toast, setToast] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  // Auto-enable Review Mode on mobile screens so scrolling on phone is always safe
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setReviewMode(true);
    }
  }, []);

  // Show Scroll-to-Top floating button after scrolling down
  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 280);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Initial DB load
  useEffect(() => {
    (async () => {
      try {
        const list = await seedIfEmpty();
        setCourses(list);
        if (list.length > 0) {
          setActiveCourseId(list[0].id);
        }
      } catch (err) {
        console.error("Veritabanı başlatma hatası:", err);
        const detail =
          err instanceof Error
            ? err.message
            : typeof err === "object" && err !== null && "message" in err
              ? `${(err as { code?: string }).code ? `[${(err as { code?: string }).code}] ` : ""}${String((err as { message: unknown }).message)}`
              : String(err);
        setInitError(detail || "Veritabanına bağlanılamadı.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const loadCourseData = useCallback(async (courseId: string) => {
    const [b, p] = await Promise.all([
      getBlocksByCourse(courseId),
      getPdfMetasByCourse(courseId),
    ]);
    setBlocks(b);
    setPdfs(p);
  }, []);

  useEffect(() => {
    if (activeCourseId) {
      loadCourseData(activeCourseId);
      setTagFilter("all");
    }
  }, [activeCourseId, loadCourseData]);

  const activeCourse = useMemo(
    () => courses.find((c) => c.id === activeCourseId) || null,
    [courses, activeCourseId]
  );

  // Add image block from Blob/File (used by Ctrl+V, Drag&Drop, and File Picker)
  const addImageFromBlob = useCallback(
    async (blob: Blob) => {
      if (!activeCourseId) return;
      const { dataUrl, aspectRatio } = await readImageBlob(blob);
      const now = Date.now();
      const maxOrder = blocks.reduce((m, b) => Math.max(m, b.order), -1);
      const newBlock: NoteBlock = {
        id: uid("img"),
        courseId: activeCourseId,
        order: maxOrder + 1,
        type: "image",
        tag: "genel",
        title: "",
        imageDataUrl: dataUrl,
        aspectRatio,
        widthPercent: 100,
        caption: "",
        strokes: [],
        annotations: [],
        createdAt: now,
        updatedAt: now,
      };
      setSaveState("saving");
      const saved = await saveBlock(newBlock);
      setSaveState("saved");
      setBlocks((prev) => [...prev, saved]);
      showToast("Ekran görüntüsü eklendi!");
    },
    [activeCourseId, blocks, showToast]
  );

  // Global Ctrl+V Paste listener for screenshots!
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      if (reviewMode || activeTab !== "notes" || !activeCourseId) return;
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) {
            await addImageFromBlob(file);
          }
          return;
        }
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [reviewMode, activeTab, activeCourseId, addImageFromBlob]);

  const addTextBlock = async () => {
    if (!activeCourseId) return;
    const now = Date.now();
    const maxOrder = blocks.reduce((m, b) => Math.max(m, b.order), -1);
    const newBlock: NoteBlock = {
      id: uid("txt"),
      courseId: activeCourseId,
      order: maxOrder + 1,
      type: "text",
      tag: "genel",
      title: "",
      widthPercent: 100,
      content: "",
      bgTone: "white",
      strokes: [],
      annotations: [],
      createdAt: now,
      updatedAt: now,
    };
    await saveBlock(newBlock);
    setBlocks((prev) => [...prev, newBlock]);
    showToast("Metin notu eklendi");
  };

  const addDrawingBlock = async () => {
    if (!activeCourseId) return;
    const now = Date.now();
    const maxOrder = blocks.reduce((m, b) => Math.max(m, b.order), -1);
    const newBlock: NoteBlock = {
      id: uid("drw"),
      courseId: activeCourseId,
      order: maxOrder + 1,
      type: "drawing",
      tag: "genel",
      title: "",
      aspectRatio: 16 / 10,
      widthPercent: 100,
      canvasBg: "white",
      caption: "",
      strokes: [],
      annotations: [],
      createdAt: now,
      updatedAt: now,
    };
    setSaveState("saving");
    await saveBlock(newBlock);
    setSaveState("saved");
    setBlocks((prev) => [...prev, newBlock]);
    showToast("Boş sayfa eklendi — üzerine çizebilir veya metin kutusu koyabilirsin");
  };

  const addPageBreak = async () => {
    if (!activeCourseId) return;
    const now = Date.now();
    const maxOrder = blocks.reduce((m, b) => Math.max(m, b.order), -1);
    const newBlock: NoteBlock = {
      id: uid("brk"),
      courseId: activeCourseId,
      order: maxOrder + 1,
      type: "page_break",
      tag: "genel",
      widthPercent: 100,
      strokes: [],
      annotations: [],
      createdAt: now,
      updatedAt: now,
    };
    await saveBlock(newBlock);
    setBlocks((prev) => [...prev, newBlock]);
    showToast("Yeni sayfa ayırıcı eklendi");
  };

  const handleUpdateBlock = async (updated: NoteBlock) => {
    setBlocks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    setSaveState("saving");
    await saveBlock(updated);
    setSaveState("saved");
  };

  const handleDeleteBlock = async (id: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
    setSaveState("saving");
    await deleteBlock(id);
    setSaveState("saved");
  };

  const jumpToPinnedBlock = (blockId: string) => {
    if (tagFilter !== "all") {
      setTagFilter("all");
    }
    setTimeout(() => {
      const el = document.getElementById(`block-${blockId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        setHighlightedBlockId(blockId);
        setTimeout(() => {
          setHighlightedBlockId((prev) => (prev === blockId ? null : prev));
        }, 2000);
      }
    }, 40);
  };

  const handleMoveBlock = async (id: string, dir: "up" | "down") => {
    const idx = blocks.findIndex((b) => b.id === id);
    if (idx === -1) return;
    const targetIdx = dir === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= blocks.length) return;

    const next = [...blocks];
    [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
    const reordered = next.map((b, i) => ({ ...b, order: i }));
    setBlocks(reordered);
    await saveBlocksBulk(reordered);
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseName.trim()) return;
    const now = Date.now();
    const course: Course = {
      id: uid("course"),
      name: newCourseName.trim(),
      code: newCourseCode.trim().toUpperCase(),
      color: newCourseColor,
      examTag: "Final",
      createdAt: now,
      updatedAt: now,
    };
    await saveCourse(course);
    const list = await getAllCourses();
    setCourses(list);
    setActiveCourseId(course.id);
    setNewCourseName("");
    setNewCourseCode("");
    setAddingCourse(false);
    setSidebarOpen(false);
    showToast(`"${course.name}" dersi oluşturuldu`);
  };

  const handleDeleteCourse = async (course: Course) => {
    if (!window.confirm(`"${course.name}" dersini ve içindeki tüm notları silmek istediğine emin misin?`)) {
      return;
    }
    await deleteCourse(course.id);
    const list = await getAllCourses();
    setCourses(list);
    if (activeCourseId === course.id) {
      setActiveCourseId(list[0]?.id || null);
    }
  };

  const pages = useMemo(() => splitBlocksIntoPages(blocks), [blocks]);

  const pinnedBlocks = useMemo(
    () => blocks.filter((b) => b.pinned && b.type !== "page_break"),
    [blocks]
  );

  const filteredBlocks = useMemo(() => {
    if (tagFilter === "all") return blocks;
    return blocks.filter((b) => b.type !== "page_break" && b.tag === tagFilter);
  }, [blocks, tagFilter]);

  const galleryBlocks = useMemo(
    () => filteredBlocks.filter((b) => b.type === "image" || b.type === "drawing"),
    [filteredBlocks]
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f7f4] text-sm text-stone-500">
        Çalışma masan hazırlanıyor...
      </div>
    );
  }

  if (initError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f7f4] p-6">
        <div className="max-w-md rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-stone-900">
            Supabase Tabloları Henüz Kurulmamış
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-stone-600">
            Veritabanı bağlantısı aktif ancak yeni tablolar henüz oluşturulmamış görünüyor. Supabase Dashboard &rarr; SQL Editor ekranında{" "}
            <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px]">
              supabase_reset_and_setup.sql
            </code>{" "}
            dosyasını çalıştırdıktan sonra sayfayı yenile.
          </p>
          <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 font-mono text-[11px] text-rose-700">
            {initError}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 w-full rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Sayfayı Yenile
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f8f7f4] text-stone-900">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Left Sidebar — Courses */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-stone-200/90 bg-[#f1efe9] transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-stone-200/80 px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-900 text-white shadow-xs">
              <BookMarked className="h-4.5 w-4.5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-stone-900">
                Final Notlarım
              </h1>
              <p className="text-[11px] text-stone-500">
                Görsel &amp; PDF Çalışma Masası
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200/70 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Course List */}
        <div className="flex-1 overflow-y-auto px-3 py-3">
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Dersler ({courses.length})
            </span>
            <button
              type="button"
              onClick={() => setAddingCourse((v) => !v)}
              className="flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-xs font-semibold text-stone-700 shadow-2xs hover:bg-stone-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Ders Ekle
            </button>
          </div>

          {addingCourse && (
            <form
              onSubmit={handleCreateCourse}
              className="mb-3 space-y-2.5 rounded-xl border border-stone-200 bg-white p-3 shadow-xs"
            >
              <input
                type="text"
                required
                autoFocus
                value={newCourseName}
                onChange={(e) => setNewCourseName(e.target.value)}
                placeholder="Ders adı (örn: Optimizasyon)"
                className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
              />
              <input
                type="text"
                value={newCourseCode}
                onChange={(e) => setNewCourseCode(e.target.value)}
                placeholder="Ders kodu (opsiyonel, örn: IE301)"
                className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
              />
              <div className="flex items-center gap-1.5">
                {COURSE_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setNewCourseColor(col)}
                    style={{ backgroundColor: col }}
                    className={`h-5 w-5 rounded-full ${
                      newCourseColor === col ? "ring-2 ring-stone-900 ring-offset-1" : ""
                    }`}
                  />
                ))}
              </div>
              <div className="flex gap-1.5">
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-stone-900 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
                >
                  Oluştur
                </button>
                <button
                  type="button"
                  onClick={() => setAddingCourse(false)}
                  className="rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-200"
                >
                  İptal
                </button>
              </div>
            </form>
          )}

          <nav className="space-y-1">
            {courses.map((course) => {
              const isActive = course.id === activeCourseId;
              return (
                <div
                  key={course.id}
                  className={`group flex items-center justify-between rounded-xl px-3 py-2.5 transition ${
                    isActive
                      ? "bg-white text-stone-900 shadow-xs ring-1 ring-stone-200/80"
                      : "text-stone-700 hover:bg-stone-200/50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCourseId(course.id);
                      setSidebarOpen(false);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      style={{ backgroundColor: course.color }}
                      className="h-3 w-3 shrink-0 rounded-full"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{course.name}</p>
                      {course.code && (
                        <p className="text-[11px] text-stone-500">{course.code}</p>
                      )}
                    </div>
                  </button>
                  {courses.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(course)}
                      className="rounded-md p-1 text-stone-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                      title="Dersi sil"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Bottom Status Footer */}
        <div className="border-t border-stone-200/80 px-4 py-3 text-[11px] text-stone-500">
          <div className="flex items-center gap-1.5 font-medium text-stone-700">
            <Sparkles
              className={`h-3.5 w-3.5 ${
                isSupabaseConfigured ? "text-emerald-500" : "text-amber-500"
              }`}
            />
            <span>
              {isSupabaseConfigured
                ? "Bulut Senkron (Supabase)"
                : "Yerel Mod (IndexedDB)"}
            </span>
          </div>
          <p className="mt-0.5 leading-relaxed">
            {isSupabaseConfigured
              ? "PC ve telefondan yaptığın tüm notlar ve PDF'ler anında eşitlenir."
              : "Lokal önbellekte saklanır. Vercel + Supabase ile cihazlar arası senkron olur."}
          </p>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-stone-200/90 bg-white/90 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
            {/* Left: Menu + Course Name */}
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg border border-stone-200 p-2 text-stone-700 hover:bg-stone-100 lg:hidden"
                aria-label="Dersler"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>
              {activeCourse && (
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    style={{ backgroundColor: activeCourse.color }}
                    className="h-3.5 w-3.5 shrink-0 rounded-full"
                  />
                  <h2 className="truncate text-base font-bold text-stone-900 sm:text-lg">
                    {activeCourse.name}
                  </h2>
                  {activeCourse.code && (
                    <span className="hidden rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600 sm:inline">
                      {activeCourse.code}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Right: Auto-save status + Export + Mode Toggle */}
            <div className="flex items-center gap-2">
              <span
                title="Tüm notların, çizimlerin ve PDF'lerin anında otomatik kaydedilir"
                className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 md:inline-flex"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{saveState === "saving" ? "Kaydediliyor..." : "Otomatik Kayıt"}</span>
              </span>

              {activeTab === "notes" && (
                <button
                  type="button"
                  onClick={() => setExportOpen(true)}
                  className="flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">PDF İndir / Kopyala</span>
                </button>
              )}

              {/* Prominent Review vs Edit Mode Switch */}
              <button
                type="button"
                onClick={() => setReviewMode((r) => !r)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold shadow-xs transition ${
                  reviewMode
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "bg-blue-600 text-white hover:bg-blue-700"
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
                    <span>Düzenleme Modu</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Sub-bar: Notes vs PDFs Tabs + Tag Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 px-3 py-2 sm:px-6">
            <div className="flex items-center gap-1 rounded-xl bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => setActiveTab("notes")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === "notes"
                    ? "bg-white text-stone-900 shadow-2xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <StickyNote className="h-3.5 w-3.5" />
                <span>Notlar &amp; Görseller</span>
                <span className="rounded-full bg-stone-100 px-1.5 py-0.2 text-[10px] text-stone-600">
                  {blocks.filter((b) => b.type !== "page_break").length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("pdfs")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === "pdfs"
                    ? "bg-white text-stone-900 shadow-2xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>Dosyalar &amp; PDF</span>
                <span className="rounded-full bg-stone-100 px-1.5 py-0.2 text-[10px] text-stone-600">
                  {pdfs.length}
                </span>
              </button>
            </div>

            {activeTab === "notes" && (
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setTagFilter("all")}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    tagFilter === "all"
                      ? "bg-stone-900 text-white"
                      : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                  }`}
                >
                  Tümü
                </button>
                {(["onemli", "formul", "hata", "ezber"] as NoteTag[]).map((tag) => {
                  const meta = TAG_META[tag];
                  const active = tagFilter === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setTagFilter(active ? "all" : tag)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? `${meta.bg} ${meta.text} ${meta.border} ring-1 ring-current`
                          : "border-transparent bg-stone-100 text-stone-600 hover:bg-stone-200"
                      }`}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Edit Mode Tool Palette (only visible on Notes tab in Edit Mode) */}
          {activeTab === "notes" && !reviewMode && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/80 bg-[#faf9f6] px-3 py-2 sm:px-6">
              {/* Drawing & Annotation Tools */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-0.5 rounded-xl border border-stone-200 bg-white p-0.5">
                  {[
                    { id: "select" as ActiveTool, icon: MousePointer2, label: "Seç" },
                    { id: "pen" as ActiveTool, icon: Pencil, label: "Kalem" },
                    { id: "highlighter" as ActiveTool, icon: Highlighter, label: "Fosforlu" },
                    { id: "text" as ActiveTool, icon: Type, label: "Görsel Üstü Metin" },
                    { id: "eraser" as ActiveTool, icon: Eraser, label: "Silgi" },
                  ].map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => setActiveTool(tool.id)}
                        className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                          activeTool === tool.id
                            ? "bg-blue-600 text-white shadow-2xs"
                            : "text-stone-600 hover:bg-stone-100"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span className="hidden md:inline">{tool.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Color & Thickness */}
                {(activeTool === "pen" ||
                  activeTool === "highlighter" ||
                  activeTool === "text") && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-white px-2.5 py-1">
                    <div className="flex items-center gap-1">
                      {PEN_COLORS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          title={c.name}
                          onClick={() =>
                            setPenSettings((p) => ({
                              ...p,
                              color: c.value,
                              textColor: c.value,
                            }))
                          }
                          style={{ backgroundColor: c.value }}
                          className={`h-4.5 w-4.5 rounded-full border border-black/15 ${
                            penSettings.color === c.value
                              ? "ring-2 ring-blue-500 ring-offset-1"
                              : ""
                          }`}
                        />
                      ))}
                    </div>

                    {activeTool !== "text" ? (
                      <div className="flex items-center gap-1.5 border-l border-stone-200 pl-2">
                        <span className="text-[11px] font-medium text-stone-500">
                          {penSettings.width}px
                        </span>
                        <input
                          type="range"
                          min={2}
                          max={16}
                          value={penSettings.width}
                          onChange={(e) =>
                            setPenSettings((p) => ({
                              ...p,
                              width: Number(e.target.value),
                            }))
                          }
                          className="h-1 w-16 accent-blue-600"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 border-l border-stone-200 pl-2">
                        <span className="text-[11px] text-stone-500">Zemin:</span>
                        {TEXT_BG_OPTIONS.map((opt) => (
                          <button
                            key={opt.name}
                            type="button"
                            title={opt.name}
                            onClick={() =>
                              setPenSettings((p) => ({ ...p, textBg: opt.value }))
                            }
                            style={{
                              backgroundColor:
                                opt.value === "transparent" ? "#fff" : opt.value,
                            }}
                            className={`h-4.5 w-4.5 rounded border border-stone-300 ${
                              penSettings.textBg === opt.value
                                ? "ring-2 ring-blue-500 ring-offset-1"
                                : ""
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Add Content Buttons */}
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    const files = e.target.files;
                    if (!files) return;
                    for (const f of Array.from(files)) {
                      await addImageFromBlob(f);
                    }
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-blue-600" />
                  <span>Görsel</span>
                </button>
                <button
                  type="button"
                  onClick={addTextBlock}
                  className="flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  <FileText className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Metin</span>
                </button>
                <button
                  type="button"
                  onClick={addDrawingBlock}
                  className="flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                  title="Üzerine metin yazabileceğin veya çizebileceğin boş sayfa ekle (galeride yana kaydırırken de görünür)"
                >
                  <FilePlus2 className="h-3.5 w-3.5 text-amber-600" />
                  <span>Boş Sayfa</span>
                </button>
                <button
                  type="button"
                  onClick={addPageBreak}
                  className="flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                  title="PDF dışa aktarma için sayfa ayırıcı ekle"
                >
                  <Scissors className="h-3.5 w-3.5 text-stone-500" />
                  <span className="hidden sm:inline">Sayfa Sonu</span>
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Main Scrollable Stage */}
        <main
          onDragOver={(e) => {
            if (!reviewMode && activeTab === "notes") e.preventDefault();
          }}
          onDrop={async (e) => {
            if (reviewMode || activeTab !== "notes") return;
            const files = e.dataTransfer.files;
            if (!files || files.length === 0) return;
            const images = Array.from(files).filter((f) => f.type.startsWith("image/"));
            if (images.length > 0) {
              e.preventDefault();
              for (const img of images) {
                await addImageFromBlob(img);
              }
            }
          }}
          className="flex-1 px-3 py-5 sm:px-6 lg:px-8"
        >
          {activeTab === "notes" ? (
            <div className="mx-auto max-w-4xl space-y-4 pb-24">
              {/* Pinned Bookmarks Quick-Jump Bar */}
              {pinnedBlocks.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200/90 bg-amber-50/90 px-3.5 py-2.5 shadow-2xs">
                  <span className="flex items-center gap-1 text-xs font-bold text-amber-900">
                    <Pin className="h-3.5 w-3.5 fill-amber-500 text-amber-600" />
                    Sabitlenenler:
                  </span>
                  {pinnedBlocks.map((pb) => (
                    <button
                      key={pb.id}
                      type="button"
                      onClick={() => jumpToPinnedBlock(pb.id)}
                      className="rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-semibold text-amber-900 shadow-2xs transition hover:bg-amber-100"
                    >
                      {pb.pinLabel?.trim() || pb.title?.trim() || "İşaretli Bölüm"}
                    </button>
                  ))}
                </div>
              )}

              {/* Review Mode Banner */}
              {reviewMode ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs text-emerald-900">
                  <div className="flex items-center gap-2">
                    <Eye className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>
                      <strong>İnceleme Modu açık:</strong> Yanlışlıkla çizim veya sürükleme kapalı. Herhangi bir görsele dokunup tam ekranda 2 parmakla yakınlaştırabilirsin.
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-blue-300 bg-blue-50/60 px-4 py-2.5 text-xs text-blue-900">
                  <div className="flex items-center gap-2">
                    <ClipboardPaste className="h-4 w-4 shrink-0 text-blue-600" />
                    <span>
                      <strong>Hızlı İpucu:</strong> Ekran görüntüsü alıp bu sayfada doğrudan{" "}
                      <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold shadow-2xs">
                        Ctrl + V
                      </kbd>{" "}
                      yapabilir veya görselleri sürükleyip bırakabilirsin.
                      {activeTool === "text" &&
                        " (Görsel üstü metin: görselin üstünde istediğin alanı sürükleyip çiz veya tıkla!)"}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-blue-700">
                    {pages.length} Sayfa
                  </span>
                </div>
              )}

              {/* Blocks Stream */}
              {filteredBlocks.length === 0 ? (
                <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center">
                  <ClipboardPaste className="mx-auto mb-3 h-10 w-10 text-stone-300" />
                  <p className="text-sm font-semibold text-stone-700">
                    {tagFilter === "all"
                      ? "Bu derste henüz not yok"
                      : "Bu etikete ait not bulunamadı"}
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    {reviewMode
                      ? "Not eklemek için sağ üstten Düzenleme Modu'na geçebilirsin."
                      : "İlk ekran görüntünü Ctrl+V ile yapıştır veya yukarıdan Metin/Çizim ekle."}
                  </p>
                </div>
              ) : (
                filteredBlocks.map((block, idx) => (
                  <NoteBlockCard
                    key={block.id}
                    block={block}
                    index={idx}
                    totalCount={filteredBlocks.length}
                    reviewMode={reviewMode}
                    activeTool={activeTool}
                    penSettings={penSettings}
                    highlighted={highlightedBlockId === block.id}
                    onUpdate={handleUpdateBlock}
                    onDelete={handleDeleteBlock}
                    onMove={handleMoveBlock}
                    onOpenLightbox={(b) => setLightboxBlockId(b.id)}
                  />
                ))
              )}
            </div>
          ) : (
            activeCourseId && (
              <PdfSection
                courseId={activeCourseId}
                pdfs={pdfs}
                reviewMode={reviewMode}
                onRefreshPdfs={async () => {
                  const list = await getPdfMetasByCourse(activeCourseId);
                  setPdfs(list);
                }}
                onOpenPdf={(pdf) => setActivePdf(pdf)}
              />
            )
          )}
        </main>
      </div>

      {/* Fullscreen Swipeable Pinch-Zoom Gallery Lightbox */}
      <ImageLightbox
        blocks={galleryBlocks}
        activeId={lightboxBlockId}
        onNavigate={(nextId) => setLightboxBlockId(nextId)}
        onClose={() => setLightboxBlockId(null)}
      />

      {/* Scroll-to-Top Floating Button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed right-5 bottom-6 z-30 flex items-center gap-1.5 rounded-full bg-stone-900 px-3.5 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:bg-stone-800 active:scale-95"
          title="En yukarı çık"
        >
          <ArrowUp className="h-4 w-4" />
          <span className="hidden sm:inline">Yukarı Çık</span>
        </button>
      )}

      {/* Built-in PDF Viewer + Annotator */}
      <PdfViewerModal
        pdfMeta={activePdf}
        initialReviewMode={reviewMode}
        onClose={() => setActivePdf(null)}
        onMetaUpdated={(updated) => {
          setPdfs((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
          setActivePdf(updated);
        }}
      />

      {/* Export / Save PDF / Copy to Clipboard Modal */}
      <ExportModal
        open={exportOpen}
        courseName={activeCourse?.name || "Ders Notları"}
        pages={pages}
        onClose={() => setExportOpen(false)}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
