"use client";

import { useMemo, useState } from "react";
import { Wrench, Search, CheckCircle2, Info } from "lucide-react";
import { TOOLBOX_FAMILIES, TOOLBOX_ITEMS } from "@/data/toolbox";

export default function ToolboxPage() {
  const [family, setFamily] = useState<string>("ALL");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return TOOLBOX_ITEMS.filter((item) => {
      if (family !== "ALL" && item.family !== family) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.id.toLowerCase().includes(q) ||
          item.spec.toLowerCase().includes(q) ||
          item.whereUsed.toLowerCase().includes(q) ||
          item.menuPath.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [family, search]);

  const totalQty = TOOLBOX_ITEMS.reduce((acc, item) => acc + item.qty, 0);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0f172a] to-[#13203b] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5 text-blue-400" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl sm:text-2xl font-bold text-white">
                Pratik Fusion 360 Toolbox &amp; McMaster-Carr Listesi (6 Parça • {totalQty} Adet)
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
                Bu parçalar <strong>sıfırdan çizilmeyecek</strong>; montaj aşamasında doğrudan Fusion 360 içindeki{" "}
                <code className="px-1.5 py-0.5 rounded bg-slate-800 text-blue-300">Insert &gt; Insert Fastener</code> ve{" "}
                <code className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">Insert &gt; Insert McMaster-Carr Component</code>{" "}
                menülerinden çekilip takılacaktır.
              </p>
            </div>
          </div>

          <div className="shrink-0 rounded-xl bg-emerald-950/40 border border-emerald-500/40 px-4 py-3 text-center">
            <div className="text-[11px] uppercase tracking-wider text-emerald-300 font-semibold">
              Toplam Montaj Adedi
            </div>
            <div className="text-2xl font-mono font-bold text-white">
              {totalQty} Adet
            </div>
            <div className="text-[11px] text-emerald-200/80">
              6 Çeşit • 5 Ayrı Aile
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/35 p-3 text-emerald-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              <strong>ME 104 Şartı (%100 Tamam):</strong> Ödev kılavuzu <em>en az 5 farklı Toolbox parçası</em> ister. Bu sadeleştirilmiş liste <strong>5 farklı aileyi (Rulman, Motor, Cıvata, Somun, Pul) ve 6 farklı standart parçayı</strong> sadece {totalQty} adetle eksiksiz karşılar.
            </span>
          </div>
          <div className="rounded-xl bg-blue-950/40 border border-blue-500/30 p-3 text-blue-200 flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <span>
              <strong>Hız İpucu (~15 Dakika):</strong> <code>Insert Fastener</code> ile 4 cıvatayı tek tıkta yerleştirebilir, <code>6207-2RS</code> rulmanı 1 tekerleğe takıp 8 kez kopyalayabilirsiniz. McMaster-Carr parçalarını mutlaka <strong>3-D STEP</strong> formatında indirin.
            </span>
          </div>
        </div>
      </section>

      {/* Filter Pills + Search */}
      <section className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {TOOLBOX_FAMILIES.map((f) => (
            <button
              key={f.id}
              onClick={() => setFamily(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                family === f.id
                  ? "bg-blue-600 text-white border-blue-500"
                  : "bg-[#0f172a] text-slate-300 border-slate-800 hover:border-slate-600"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ara (ör. 6207, M10×90, motor, P36)..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg bg-[#0f172a] border border-slate-700 text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </section>

      {/* Items List */}
      <section className="space-y-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className={`rounded-xl border p-4 transition ${
              item.critical
                ? "bg-amber-950/20 border-amber-500/40"
                : "bg-[#0f172a] border-slate-800"
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded font-mono text-xs font-bold bg-blue-600/20 text-blue-300 border border-blue-500/30">
                    {item.id}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      item.source === "Insert Fastener"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-purple-500/15 text-purple-300"
                    }`}
                  >
                    {item.source}
                  </span>
                  <span className="font-bold text-sm text-white">
                    {item.spec}
                  </span>
                  {item.critical && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500/20 text-amber-300">
                      Görsel / Mekanik Mecburi
                    </span>
                  )}
                </div>

                <div className="text-xs font-mono text-cyan-300 bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-1.5 inline-block">
                  {item.menuPath}
                </div>

                <div className="text-xs text-slate-300 pt-1">
                  <strong className="text-white">Nereye Takılır:</strong> {item.whereUsed}
                </div>
                <div className="text-xs text-slate-400">
                  <strong className="text-slate-300">Not:</strong> {item.verificationNote}
                </div>
              </div>

              <div className="shrink-0 flex lg:flex-col items-center lg:items-end justify-between bg-slate-900/70 border border-slate-800 rounded-xl px-4 py-2.5">
                <span className="text-[11px] text-slate-400 uppercase">Adet</span>
                <span className="text-xl font-mono font-bold text-white">
                  {item.qty}
                </span>
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
