"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import JSZip from "jszip";
import {
  CheckCircle2,
  Clock,
  Download,
  AlertTriangle,
  Search,
  Users,
  FileDown,
  Cloud,
  HardDrive,
  Loader2,
  Box,
  ArrowRight,
} from "lucide-react";
import {
  PARTS,
  TEAM_MEMBERS,
  type MemberId,
} from "@/data/parts";
import {
  fetchPortalState,
  type SubmissionRecord,
} from "@/lib/clientApi";

export default function DashboardClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialMember = (searchParams.get("kisi") as MemberId | null) || "all";

  const [selectedMember, setSelectedMember] = useState<MemberId | "all">(
    TEAM_MEMBERS.some((m) => m.id === initialMember) ? initialMember : "all"
  );
  const [search, setSearch] = useState("");
  const [onlyPending, setOnlyPending] = useState(false);
  const [onlyMontajRef, setOnlyMontajRef] = useState(false);

  const [submissions, setSubmissions] = useState<Record<string, SubmissionRecord>>({});
  const [mode, setMode] = useState<"supabase" | "local">("local");
  const [loading, setLoading] = useState(true);
  const [zipping, setZipping] = useState(false);

  useEffect(() => {
    fetchPortalState()
      .then((state) => {
        setSubmissions(state.submissions);
        setMode(state.mode);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSelectMember = (id: MemberId | "all") => {
    setSelectedMember(id);
    const params = new URLSearchParams(searchParams.toString());
    if (id === "all") params.delete("kisi");
    else params.set("kisi", id);
    const qs = params.toString();
    router.replace(qs ? `/?${qs}` : "/", { scroll: false });
  };

  const totalDone = Object.keys(submissions).length;
  const totalParts = PARTS.length;
  const overallPct = Math.round((totalDone / totalParts) * 100);

  const filteredParts = useMemo(() => {
    return PARTS.filter((p) => {
      if (selectedMember !== "all" && p.assignee !== selectedMember) return false;
      if (onlyPending && submissions[p.code]) return false;
      if (onlyMontajRef && !p.montajRef) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.code.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.f3dFileName.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [selectedMember, onlyPending, onlyMontajRef, search, submissions]);

  const handleDownloadAllZip = async () => {
    const entries = Object.values(submissions);
    if (entries.length === 0) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      for (const rec of entries) {
        const res = await fetch(rec.raw_url || rec.download_url);
        if (!res.ok) continue;
        const blob = await res.blob();
        const standardName =
          PARTS.find((p) => p.code === rec.part_code)?.f3dFileName ||
          rec.file_name;
        zip.file(standardName, blob);
      }
      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ME104_Scissor_Lift_F3D_${entries.length}Parca.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("ZIP oluşturulurken hata oluştu: " + (err as Error).message);
    } finally {
      setZipping(false);
    }
  };

  const activeMemberObj =
    selectedMember === "all"
      ? null
      : TEAM_MEMBERS.find((m) => m.id === selectedMember) || null;

  return (
    <div className="space-y-6">
      {/* Top Hero / Overall Progress */}
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0f172a] via-[#111c33] to-[#0c1426] p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/15 text-blue-300 border border-blue-500/30">
                <Box className="w-3.5 h-3.5" /> 40 Benzersiz Parça + 6 Toolbox Parçası (21 Adet)
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                  mode === "supabase"
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                }`}
              >
                {mode === "supabase" ? (
                  <>
                    <Cloud className="w-3.5 h-3.5" /> Bulut Depolama Aktif (Supabase)
                  </>
                ) : (
                  <>
                    <HardDrive className="w-3.5 h-3.5" /> Lokal Test Modu (.local-data)
                  </>
                )}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Kendi İsmini Seç, Atanan Parçalarını Çiz ve <span className="text-blue-400">.f3d</span> Olarak Yükle
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
              Her parçanın içinde 2D teknik çizim, 3D model önizlemesi, kesin dosya adı ve gerekiyorsa kırmızı{" "}
              <span className="text-red-400 font-medium">MONTAJ_REF</span> uyarısı hazır. Yüklenen parçaların üstünde yeşil tik görünür.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="/assets/docs/EK_MONTAJ_REF_7Parca_Rehberi.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 transition"
            >
              <FileDown className="w-4 h-4" />
              7 Parça MONTAJ_REF PDF
            </a>
            <button
              onClick={handleDownloadAllZip}
              disabled={totalDone === 0 || zipping}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white shadow-lg shadow-blue-900/30 transition cursor-pointer disabled:cursor-not-allowed"
            >
              {zipping ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              Tüm .f3d İndir (.ZIP — {totalDone}/{totalParts})
            </button>
          </div>
        </div>

        {/* Overall Progress Bar */}
        <div className="mt-5 pt-4 border-t border-slate-800/80">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-300 font-medium">
              Genel Proje İlerlemesi
            </span>
            <span className="font-mono text-blue-300 font-semibold">
              {totalDone} / {totalParts} Tamamlandı ({totalParts - totalDone} Kaldı — %{overallPct})
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* 4 Team Member Selector Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-400" />
            Ekip Üyesi Seç (İsmine Tıkla)
          </h2>
          {selectedMember !== "all" && (
            <button
              onClick={() => handleSelectMember("all")}
              className="text-xs text-blue-400 hover:text-blue-300 underline cursor-pointer"
            >
              Tüm 40 Parçayı Göster
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {TEAM_MEMBERS.map((member) => {
            const memberParts = PARTS.filter((p) => p.assignee === member.id);
            const doneCount = memberParts.filter((p) => Boolean(submissions[p.code])).length;
            const remainCount = memberParts.length - doneCount;
            const pct = Math.round((doneCount / memberParts.length) * 100);
            const isSelected = selectedMember === member.id;

            return (
              <button
                key={member.id}
                onClick={() =>
                  handleSelectMember(isSelected ? "all" : member.id)
                }
                className={`text-left rounded-2xl p-4 border transition-all cursor-pointer group ${
                  isSelected
                    ? "bg-blue-950/50 border-blue-500 ring-2 ring-blue-500/30 shadow-lg shadow-blue-950/50"
                    : "bg-[#0f172a] border-slate-800 hover:border-slate-600 hover:bg-[#131d35]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-sm shrink-0 shadow-md"
                      style={{ backgroundColor: member.accentColor }}
                    >
                      {member.shortName}
                    </div>
                    <div>
                      <div className="font-bold text-base text-white group-hover:text-blue-300 transition">
                        {member.name}
                      </div>
                      <div className="text-[11px] text-slate-400 line-clamp-1">
                        {member.groupSummary}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold ${
                      doneCount === memberParts.length
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {doneCount}/{memberParts.length}
                  </span>
                </div>

                <p className="mt-2.5 text-xs text-slate-400 line-clamp-2 min-h-[32px]">
                  {member.roleTitle}
                </p>

                <div className="mt-3 space-y-1.5">
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        backgroundColor:
                          doneCount === memberParts.length
                            ? "#22c55e"
                            : member.accentColor,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-emerald-400 font-medium">
                      ✓ {doneCount} Yüklendi
                    </span>
                    <span className="text-slate-400">
                      {remainCount > 0 ? `${remainCount} Kaldı` : "Tamamlandı!"}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0f172a] border border-slate-800 rounded-xl p-3.5">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Parça kodu, adı veya malzeme ara (ör. P35, silindir)..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg bg-slate-900 border border-slate-700 text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
          {activeMemberObj && (
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30">
              {activeMemberObj.name} ({filteredParts.length} parça)
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyPending}
              onChange={(e) => setOnlyPending(e.target.checked)}
              className="rounded accent-blue-500"
            />
            Sadece Bekleyenler
          </label>
          <label className="inline-flex items-center gap-1.5 text-red-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyMontajRef}
              onChange={(e) => setOnlyMontajRef(e.target.checked)}
              className="rounded accent-red-500"
            />
            Sadece MONTAJ_REF (7)
          </label>
        </div>
      </section>

      {/* Parts Grid */}
      {loading ? (
        <div className="py-16 text-center text-slate-400 flex items-center justify-center gap-2 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
          Parça durumları yükleniyor...
        </div>
      ) : filteredParts.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-dashed border-slate-800 text-slate-400 text-sm">
          Filtreye uyan parça bulunamadı.
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredParts.map((part) => {
            const sub = submissions[part.code];
            const isDone = Boolean(sub);
            const owner = TEAM_MEMBERS.find((m) => m.id === part.assignee)!;

            return (
              <Link
                key={part.code}
                href={`/parca/${part.code}`}
                className={`group relative rounded-2xl border overflow-hidden flex flex-col transition-all hover:-translate-y-0.5 ${
                  isDone
                    ? "bg-[#0d1c1e] border-emerald-500/50 hover:border-emerald-400 shadow-lg shadow-emerald-950/30"
                    : "bg-[#0f172a] border-slate-800 hover:border-blue-500/60 shadow-md"
                }`}
              >
                {/* 3D Thumbnail */}
                <div className="relative h-40 bg-white overflow-hidden border-b border-slate-800/60">
                  <img
                    src={part.preview3d}
                    alt={`${part.code} 3D`}
                    className="w-full h-full object-contain p-2 group-hover:scale-105 transition duration-300"
                    loading="lazy"
                  />

                  {/* Top-left Code Pill */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md text-xs font-mono font-bold bg-slate-900/90 text-white shadow">
                      {part.code}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md text-[11px] font-semibold bg-slate-900/80 text-slate-200">
                      ×{part.qty}
                    </span>
                  </div>

                  {/* Top-right Checkmark / Pending Badge */}
                  <div className="absolute top-2.5 right-2.5">
                    {isDone ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-600 text-white shadow-md">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Tamamlandı
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800/90 text-slate-300">
                        <Clock className="w-3 h-3" />
                        Bekliyor
                      </span>
                    )}
                  </div>

                  {/* Bottom-left MONTAJ_REF Warning Tag */}
                  {part.montajRef && (
                    <div className="absolute bottom-2 left-2.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-red-600 text-white shadow">
                        <AlertTriangle className="w-3 h-3" />
                        MONTAJ_REF Sketch!
                      </span>
                    </div>
                  )}
                </div>

                {/* Card Body */}
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded border font-medium ${owner.badgeClass}`}
                      >
                        {owner.name}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        S.{part.pdfPage}
                      </span>
                    </div>
                    <h3 className="font-semibold text-sm text-white group-hover:text-blue-300 transition line-clamp-2">
                      {part.name}
                    </h3>
                    <p className="mt-1 text-[11px] font-mono text-slate-400 truncate" title={part.f3dFileName}>
                      {part.f3dFileName}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="truncate">{part.material}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {isDone && sub && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const a = document.createElement("a");
                            a.href = sub.download_url;
                            a.download = part.f3dFileName;
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 font-semibold transition cursor-pointer"
                          title={`${sub.file_name} indir`}
                        >
                          <Download className="w-3 h-3" />
                          İndir
                        </button>
                      )}
                      <span className="inline-flex items-center gap-1 text-blue-400 font-medium group-hover:translate-x-0.5 transition">
                        {isDone ? "Aç" : "Çiz & Yükle"}
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </section>
      )}
    </div>
  );
}
