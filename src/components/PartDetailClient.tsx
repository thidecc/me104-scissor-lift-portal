"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  CheckCircle2,
  UploadCloud,
  Download,
  Trash2,
  AlertTriangle,
  Maximize2,
  X,
  FileCode2,
  Loader2,
  Layers,
  Palette,
  Ruler,
  Package,
} from "lucide-react";
import {
  type PartSpec,
  type TeamMember,
  getPartsByMember,
} from "@/data/parts";
import {
  fetchPortalState,
  uploadPartFile,
  deletePartSubmission,
  type SubmissionRecord,
} from "@/lib/clientApi";

interface Props {
  part: PartSpec;
  owner: TeamMember;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function PartDetailClient({ part, owner }: Props) {
  const memberParts = getPartsByMember(owner.id);
  const myIndex = memberParts.findIndex((p) => p.code === part.code);
  const prevPart = myIndex > 0 ? memberParts[myIndex - 1] : null;
  const nextPart =
    myIndex >= 0 && myIndex < memberParts.length - 1
      ? memberParts[myIndex + 1]
      : null;

  const [viewMode, setViewMode] = useState<"split" | "full">("split");
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [lightboxTitle, setLightboxTitle] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const [submission, setSubmission] = useState<SubmissionRecord | null>(null);
  const [loadingSub, setLoadingSub] = useState(true);

  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [autoRename, setAutoRename] = useState(true);
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLoadingSub(true);
    fetchPortalState()
      .then((state) => {
        const sub = state.submissions[part.code] || null;
        setSubmission(sub);
        if (sub?.notes) setNotes(sub.notes);
      })
      .catch(console.error)
      .finally(() => setLoadingSub(false));
  }, [part.code]);

  const handleCopyName = async () => {
    try {
      await navigator.clipboard.writeText(part.f3dFileName);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const handleFilePick = (file: File | null) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!file) return;
    const ext = file.name.toLowerCase().split(".").pop();
    if (ext !== "f3d" && ext !== "f3z") {
      setErrorMsg(
        `Seçilen dosya ".${ext}" uzantılı. Lütfen Fusion 360'tan File > Export > Autodesk Fusion Archive (.f3d) formatında kaydedip yükleyin.`
      );
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const fileToSend = autoRename
        ? new File([selectedFile], part.f3dFileName, { type: selectedFile.type })
        : selectedFile;
      const saved = await uploadPartFile({
        partCode: part.code,
        file: fileToSend,
        uploadedBy: owner.name,
        notes,
        expectedFileName: part.f3dFileName,
      });
      setSubmission(saved);
      setSelectedFile(null);
      setSuccessMsg(`${part.code} başarıyla yüklendi ve tamamlandı olarak işaretlendi!`);
    } catch (err) {
      setErrorMsg((err as Error).message || "Yükleme sırasında hata oluştu.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!submission) return;
    if (!confirm(`${part.code} için yüklenen .f3d dosyasını silmek istediğine emin misin?`)) {
      return;
    }
    setDeleting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await deletePartSubmission(part.code, submission.storage_path);
      setSubmission(null);
      setNotes("");
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setDeleting(false);
    }
  };

  const openLightbox = (src: string, title: string) => {
    setLightboxSrc(src);
    setLightboxTitle(title);
  };

  const filenameWarning =
    selectedFile &&
    !selectedFile.name.toUpperCase().includes(part.code.toUpperCase());

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb + Prev/Next */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/?kisi=${owner.id}`}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-slate-300 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{owner.name}&apos;ın Parçalarına Dön</span>
        </Link>

        <div className="flex items-center gap-2 text-xs">
          {prevPart ? (
            <Link
              href={`/parca/${prevPart.code}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              {prevPart.code}
            </Link>
          ) : (
            <span className="px-3 py-1.5 rounded-lg bg-slate-900 text-slate-600 border border-slate-800">
              Önceki Yok
            </span>
          )}
          <span className="font-mono text-slate-400 px-1">
            {myIndex + 1} / {memberParts.length}
          </span>
          {nextPart ? (
            <Link
              href={`/parca/${nextPart.code}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            >
              {nextPart.code}
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <span className="px-3 py-1.5 rounded-lg bg-slate-900 text-slate-600 border border-slate-800">
              Sonraki Yok
            </span>
          )}
        </div>
      </div>

      {/* Part Title Header */}
      <section className="rounded-2xl border border-slate-800 bg-[#0f172a] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg text-sm font-mono font-bold bg-blue-600 text-white">
              {part.code}
            </span>
            <span className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold border ${owner.badgeClass}`}>
              Sorumlu: {owner.name}
            </span>
            <span className="px-2.5 py-0.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
              {part.subassembly}
            </span>
            {submission && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-600 text-white">
                <CheckCircle2 className="w-3.5 h-3.5" /> Yüklendi
              </span>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-white">
            {part.name}
          </h1>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5 text-blue-400" />
              {part.dimensions}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-cyan-400" />
              Malzeme: <strong className="text-white">{part.material}</strong> • Montajda <strong className="text-white">{part.qty} Adet</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-amber-400" />
              {part.appearance}
            </span>
          </div>
        </div>

        {/* Exact Required File Name Box */}
        <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-3 shrink-0 lg:min-w-[320px]">
          <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
            Fusion 360 İngilizce Dosya Adı (.f3d) — BOM için
          </div>
          <div className="flex items-center justify-between gap-2">
            <code className="text-xs sm:text-sm font-mono text-emerald-300 break-all">
              {part.f3dFileName}
            </code>
            <button
              onClick={handleCopyName}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 transition shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Kopyalandı
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Kopyala
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* CRITICAL MONTAJ_REF WARNING (ONLY ON THE 7 SPECIAL PARTS) */}
      {part.montajRef && (
        <section className="rounded-2xl border-2 border-red-500/70 bg-red-950/35 p-5 space-y-4 shadow-xl shadow-red-950/30">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-white" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base sm:text-lg font-bold text-red-200">
                ÖNEMLİ: Bu Parçada Kırmızı MONTAJ_REF Sketch&apos;i Var! (Extrude ETME!)
              </h2>
              <p className="text-xs sm:text-sm text-red-100/90 leading-relaxed">
                <strong>1)</strong> Önce 3D katı parçayı aşağıdaki teknik çizime ve 3D görsele göre <strong>EKSİKSİZ, DOLU ve DELİKSİZ</strong> şekilde (Extrude dahil) tamamen bitirin.{" "}
                <strong>2)</strong> Katı bittikten <strong>SONRA</strong>, aşağıdaki kırmızı çizimde gösterilen yüzeye yeni bir <code className="px-1.5 py-0.5 rounded bg-red-900/70 font-mono">Create Sketch</code> açıp kırmızı şekilleri çizin (tam tanımlı / siyah) ve <strong>KESİNLİKLE EXTRUDE / CUT YAPMADAN</strong>{" "}
                <code className="px-1.5 py-0.5 rounded bg-red-900/70 font-mono">{part.montajRef.sketchNames.join(", ")}</code> adıyla göz ikonu açık kaydedin.{" "}
                <em>(Eğer yanlışlıkla ilk sketch içine çizerseniz Extrude ederken o alanı da mutlaka dolu seçin — katıda boşluk/delik kalmasın!)</em>
              </p>
              <p className="text-xs text-red-200/80">
                <strong>Özet:</strong> {part.montajRef.summary}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl overflow-hidden border border-red-400/50 relative group">
            <img
              src={part.montajRef.image}
              alt={`${part.code} MONTAJ_REF Rehberi`}
              onClick={() =>
                openLightbox(
                  part.montajRef!.image,
                  `${part.code} — MONTAJ_REF Sketch Rehberi (Extrude ETME!)`
                )
              }
              className="w-full h-auto cursor-zoom-in"
            />
            <button
              onClick={() =>
                openLightbox(
                  part.montajRef!.image,
                  `${part.code} — MONTAJ_REF Sketch Rehberi (Extrude ETME!)`
                )
              }
              className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900/85 hover:bg-slate-900 text-white shadow cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" /> Büyüt
            </button>
          </div>
        </section>
      )}

      {/* 2D Technical Drawing + 3D CAD Model Stage */}
      <section className="rounded-2xl border border-slate-800 bg-[#0f172a] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-400" />
            <h2 className="font-semibold text-sm sm:text-base text-white">
              Teknik Çizim (2D) &amp; 3D İzometrik Model (Rev. 4.3 — Kılavuz S.{part.pdfPage})
            </h2>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs">
            <button
              onClick={() => setViewMode("split")}
              className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
                viewMode === "split"
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              2D + 3D Yan Yana
            </button>
            <button
              onClick={() => setViewMode("full")}
              className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
                viewMode === "full"
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Tam Pafta Görünümü
            </button>
          </div>
        </div>

        {viewMode === "split" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-4">
            {/* Left: 2D Technical Drawing */}
            <div className="lg:col-span-8 bg-white rounded-xl border border-slate-700 overflow-hidden relative flex flex-col">
              <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs text-slate-700 font-semibold">
                <span>2D Teknik Çizim (ISO-E • Birim: mm) — Yakınlaşmak için tıkla</span>
                <button
                  onClick={() =>
                    openLightbox(part.drawing2d, `${part.code} — 2D Teknik Çizim`)
                  }
                  className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" /> Tam Ekran
                </button>
              </div>
              <img
                src={part.drawing2d}
                alt={`${part.code} 2D Teknik Çizim`}
                onClick={() =>
                  openLightbox(part.drawing2d, `${part.code} — 2D Teknik Çizim`)
                }
                className="w-full h-auto object-contain p-2 cursor-zoom-in"
              />
            </div>

            {/* Right: 3D CAD Isometric Preview */}
            <div className="lg:col-span-4 bg-white rounded-xl border border-slate-700 overflow-hidden flex flex-col">
              <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-700 flex items-center justify-between text-xs text-white font-semibold">
                <span>3D İzometrik CAD Modeli</span>
                <button
                  onClick={() =>
                    openLightbox(part.preview3d, `${part.code} — 3D İzometrik Model`)
                  }
                  className="inline-flex items-center gap-1 text-blue-300 hover:text-white cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" /> Büyüt
                </button>
              </div>
              <div className="flex-1 flex items-center justify-center p-3 bg-white">
                <img
                  src={part.preview3d}
                  alt={`${part.code} 3D Model`}
                  onClick={() =>
                    openLightbox(part.preview3d, `${part.code} — 3D İzometrik Model`)
                  }
                  className="w-full h-auto max-h-[340px] object-contain cursor-zoom-in"
                />
              </div>
              <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-700">
                <div className="font-semibold text-slate-900 mb-0.5">
                  Montajdaki Görevi:
                </div>
                {part.connectionNote}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4">
            <div className="bg-white rounded-xl overflow-hidden relative border border-slate-700">
              <img
                src={part.drawingFull}
                alt={`${part.code} Tam Pafta`}
                onClick={() =>
                  openLightbox(part.drawingFull, `${part.code} — Orijinal Rev. 4.3 Tam Pafta`)
                }
                className="w-full h-auto cursor-zoom-in"
              />
              <button
                onClick={() =>
                  openLightbox(part.drawingFull, `${part.code} — Orijinal Rev. 4.3 Tam Pafta`)
                }
                className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900/85 hover:bg-slate-900 text-white shadow cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" /> Tam Ekran
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Bottom 2-Column: Drawing Instructions + .f3d Upload Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Fusion 360 Step-by-step Instructions */}
        <section className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0f172a] p-5 space-y-4">
          <div>
            <h2 className="font-bold text-base text-white flex items-center gap-2">
              <FileCode2 className="w-5 h-5 text-blue-400" />
              Fusion 360 Çizim Adımları (Kenardan Kenara Net Ölçüler!)
            </h2>
            <p className="text-xs text-cyan-300/90 mt-1">
              Teknik çizimdeki tolerans notlarını (±0.5, H7, g6, k6) düz sayı alın; tüm delik, kanal, pah ve yön ölçüleri aşağıda hesaplanmış olarak hazırdır.
            </p>
          </div>

          <ol className="space-y-2.5 text-sm text-slate-200">
            {part.steps.map((st, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 bg-slate-900/70 border border-slate-800 rounded-xl p-3"
              >
                <span className="w-6 h-6 rounded-full bg-blue-600/20 text-blue-300 border border-blue-500/30 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="text-xs sm:text-sm leading-relaxed">{st}</span>
              </li>
            ))}
          </ol>

          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 text-xs text-slate-300 space-y-1">
            <div className="font-semibold text-amber-300">
              Teslim Etmeden Önce 3 Hızlı Kontrol:
            </div>
            <p>• Tüm sketch çizgileri <strong>siyah (Fully Defined)</strong> mı? (Mavi çizgi kalmasın)</p>
            <p>• Parçaya <strong>{part.material}</strong> malzemesi ve <strong>{part.appearance}</strong> görünümü atandı mı?</p>
            <p>• Fusion 360&apos;tan <strong>File → Export → Autodesk Fusion Archive (*.f3d)</strong> olarak <code className="text-emerald-300">{part.f3dFileName}</code> adıyla kaydedildi mi?</p>
          </div>
        </section>

        {/* Right: .f3d Upload & Submission Status */}
        <section className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0f172a] p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-base text-white flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-emerald-400" />
                Model Yükleme Alanı (.f3d)
              </h2>
            </div>

            {/* Existing Uploaded File Card */}
            {loadingSub ? (
              <div className="p-6 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Durum kontrol ediliyor...
              </div>
            ) : submission ? (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-emerald-200">
                        Bu Parça Yüklendi ve Tamamlandı!
                      </div>
                      <div className="text-xs font-mono text-white truncate mt-0.5">
                        {submission.file_name}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        Boyut: {formatBytes(submission.file_size)} • Yükleyen: {submission.uploaded_by} •{" "}
                        {new Date(submission.updated_at).toLocaleString("tr-TR")}
                      </div>
                      {submission.notes && (
                        <div className="mt-1.5 text-xs text-slate-300 bg-slate-900/60 px-2.5 py-1.5 rounded-lg">
                          Not: {submission.notes}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-emerald-500/20">
                  <a
                    href={submission.download_url}
                    download={part.f3dFileName}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition"
                  >
                    <Download className="w-3.5 h-3.5" /> .f3d İndir
                  </a>
                  <button
                    onClick={handleDelete}
                    disabled={deleting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 transition cursor-pointer"
                  >
                    {deleting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    Yüklemeyi Sil
                  </button>
                </div>
              </div>
            ) : null}

            {/* Drag & Drop Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const f = e.dataTransfer.files?.[0] || null;
                handleFilePick(f);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-xl border-2 border-dashed p-6 text-center transition cursor-pointer ${
                dragOver
                  ? "border-blue-400 bg-blue-950/40"
                  : selectedFile
                  ? "border-emerald-500/60 bg-emerald-950/20"
                  : "border-slate-700 hover:border-blue-500/70 bg-slate-900/50"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".f3d,.f3z"
                className="hidden"
                onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
              />
              <UploadCloud className="w-9 h-9 mx-auto text-blue-400 mb-2" />
              {selectedFile ? (
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-emerald-300">
                    Seçilen Dosya: {selectedFile.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    {formatBytes(selectedFile.size)} — Değiştirmek için tekrar tıklayın veya sürükleyin
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-white">
                    {submission
                      ? "Yeni Sürüm .f3d Dosyasını Sürükle veya Tıkla (Üzerine Yazar)"
                      : ".f3d Dosyasını Buraya Sürükle Bırak veya Tıkla"}
                  </div>
                  <div className="text-xs text-slate-400">
                    Beklenen format: <code className="text-blue-300">{part.f3dFileName}</code> (Maks. 50 MB)
                  </div>
                </div>
              )}
            </div>

            {filenameWarning && (
              <div className="rounded-lg bg-amber-500/15 border border-amber-500/30 p-3 text-xs text-amber-200">
                Seçtiğin dosyanın adında <strong>{part.code}</strong> geçmiyor ({selectedFile?.name}). Doğru parçayı seçtiğinden emin ol! Aşağıdaki otomatik adlandırma açıksa kaydederken adı otomatik <code className="text-white">{part.f3dFileName}</code> yapılacaktır.
              </div>
            )}

            {/* Auto-rename + Note */}
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoRename}
                  onChange={(e) => setAutoRename(e.target.checked)}
                  className="rounded accent-blue-500"
                />
                <span>
                  Dosya adını otomatik standartlaştır (<code className="text-emerald-300">{part.f3dFileName}</code>)
                </span>
              </label>

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="İsteğe bağlı kısa not (ör: Tüm sketch'ler siyah, MONTAJ_REF eklendi)..."
                className="w-full px-3 py-2 rounded-lg text-xs sm:text-sm bg-slate-900 border border-slate-700 text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            {errorMsg && (
              <div className="rounded-lg bg-red-500/15 border border-red-500/40 p-3 text-xs text-red-200">
                {errorMsg}
              </div>
            )}
            {successMsg && (
              <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 p-3 text-xs text-emerald-200">
                {successMsg}
              </div>
            )}
          </div>

          <button
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
            className="w-full py-3 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white shadow-lg shadow-blue-900/30 flex items-center justify-center gap-2 transition cursor-pointer disabled:cursor-not-allowed"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Yükleniyor...
              </>
            ) : (
              <>
                <UploadCloud className="w-4 h-4" />
                {submission ? "Güncel .f3d Dosyasını Kaydet" : ".f3d Dosyasını Yükle ve Tamamla"}
              </>
            )}
          </button>
        </section>
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col p-3 sm:p-6"
          onClick={() => setLightboxSrc(null)}
        >
          <div
            className="flex items-center justify-between text-white pb-3 max-w-7xl w-full mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="font-semibold text-sm sm:text-base">{lightboxTitle}</div>
            <button
              onClick={() => setLightboxSrc(null)}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div
            className="flex-1 overflow-auto flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxSrc}
              alt={lightboxTitle}
              className="max-w-full max-h-full object-contain bg-white rounded-lg p-2"
            />
          </div>
        </div>
      )}
    </div>
  );
}
