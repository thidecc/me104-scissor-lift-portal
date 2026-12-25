"use client";

import { useEffect, useState } from "react";
import { ClipboardCheck, CheckSquare, Square, Loader2, Calendar } from "lucide-react";
import { ME104_DELIVERABLES } from "@/data/checklist";
import { fetchPortalState, toggleChecklistItem } from "@/lib/clientApi";

export default function TeslimPage() {
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    fetchPortalState()
      .then((s) => setCheckedMap(s.checklist))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleToggle = async (id: string) => {
    const next = !checkedMap[id];
    setCheckedMap((prev) => ({ ...prev, [id]: next }));
    setSavingId(id);
    try {
      await toggleChecklistItem(id, next);
    } catch {
      setCheckedMap((prev) => ({ ...prev, [id]: !next }));
    } finally {
      setSavingId(null);
    }
  };

  const doneCount = ME104_DELIVERABLES.filter((d) => checkedMap[d.id]).length;
  const pct = Math.round((doneCount / ME104_DELIVERABLES.length) * 100);
  const categories = ["Modelleme", "Montaj & Hareket", "Teknik Resim & Render", "Teslim"] as const;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0f172a] to-[#13203b] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
              <ClipboardCheck className="w-6 h-6 text-emerald-400" />
              ME 104 Final Teslim Kontrol Listesi
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Ödev föyündeki (ME104-Term Project) unutulabilecek tüm ek şartlar — ekipçe ortak işaretleyebilirsiniz.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold shrink-0">
            <Calendar className="w-4 h-4" />
            Son Teslim: 17 Ocak (ME 104)
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-slate-300">Teslim Hazırlığı</span>
            <span className="font-mono text-emerald-300 font-semibold">
              {doneCount} / {ME104_DELIVERABLES.length} (%{pct})
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </section>

      {loading ? (
        <div className="py-12 text-center text-slate-400 flex items-center justify-center gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Yükleniyor...
        </div>
      ) : (
        <div className="space-y-6">
          {categories.map((cat) => (
            <section key={cat} className="space-y-2.5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-blue-400">
                {cat}
              </h2>
              <div className="space-y-2">
                {ME104_DELIVERABLES.filter((d) => d.category === cat).map((item) => {
                  const isChecked = Boolean(checkedMap[item.id]);
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleToggle(item.id)}
                      className={`w-full text-left rounded-xl border p-4 flex items-start gap-3 transition cursor-pointer ${
                        isChecked
                          ? "bg-emerald-950/25 border-emerald-500/40"
                          : "bg-[#0f172a] border-slate-800 hover:border-slate-600"
                      }`}
                    >
                      {savingId === item.id ? (
                        <Loader2 className="w-5 h-5 animate-spin text-blue-400 shrink-0 mt-0.5" />
                      ) : isChecked ? (
                        <CheckSquare className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`font-semibold text-sm ${
                              isChecked ? "line-through text-emerald-200/80" : "text-white"
                            }`}
                          >
                            {item.title}
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            {item.ownerHint}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          {item.detail}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
