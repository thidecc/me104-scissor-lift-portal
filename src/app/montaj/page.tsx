"use client";

import { useState } from "react";
import { GitMerge, Play, AlertTriangle, FileDown } from "lucide-react";
import { JOINT_STEPS } from "@/data/joints";

export default function MontajPage() {
  const [phaseFilter, setPhaseFilter] = useState<string>("Tümü");
  const phases = ["Tümü", "Alt Şasi", "1. Kat & Silindir", "2–4. Kat & Sol Kule", "Üst Platform & Kapı"];

  const filteredSteps =
    phaseFilter === "Tümü"
      ? JOINT_STEPS
      : JOINT_STEPS.filter((s) => s.phase === phaseFilter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0f172a] to-[#13203b] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
            <GitMerge className="w-6 h-6 text-blue-400" />
            Fusion 360 Montaj, Joint Sırası &amp; Canlı 3D Hareket Simülasyonu
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
            Tekilliksiz, aşırı kısıtlamasız Rev. 4.3 Joint sırası. Önce aşağıdaki canlı 3D simülatörde mekanizmanın{" "}
            <strong>8° ↔ 51°</strong> hareketini inceleyebilir, ardından adım adım Fusion 360 montajını uygulayabilirsiniz.
          </p>
        </div>
        <a
          href="/assets/docs/EK_MONTAJ_REF_7Parca_Rehberi.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-500 text-white shrink-0 transition"
        >
          <FileDown className="w-4 h-4" /> 7 Parça MONTAJ_REF PDF
        </a>
      </section>

      {/* Embedded Interactive 3D Kinematic Simulator */}
      <section className="rounded-2xl border border-slate-800 bg-[#0f172a] overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Play className="w-4 h-4 text-emerald-400" />
            Canlı 3D Kinematik Simülatör (Gerçek Rev. 4.3 Ölçüleri — 360° Döndür &amp; Slider Test Et)
          </div>
          <a
            href="/assets/sim/3d-sim.html"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-blue-400 hover:text-blue-300 underline"
          >
            Yeni Sekmede Tam Ekran Aç
          </a>
        </div>
        <iframe
          src="/assets/sim/3d-sim.html"
          title="ME 104 3D Kinematik Simülatör"
          className="w-full h-[640px] border-0 bg-[#0f172a]"
        />
      </section>

      {/* Joint Steps */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-bold text-white">
            Adım Adım Fusion 360 Joint Kurulum Sırası (Adım 0 – 14)
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {phases.map((ph) => (
              <button
                key={ph}
                onClick={() => setPhaseFilter(ph)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                  phaseFilter === ph
                    ? "bg-blue-600 text-white border-blue-500"
                    : "bg-[#0f172a] text-slate-300 border-slate-800 hover:border-slate-600"
                }`}
              >
                {ph}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredSteps.map((st) => (
            <div
              key={st.step}
              className="rounded-xl border border-slate-800 bg-[#0f172a] p-4 flex flex-col md:flex-row gap-4"
            >
              <div className="flex md:flex-col items-center md:items-center justify-between md:justify-start gap-2 md:w-20 shrink-0">
                <span className="px-3 py-1.5 rounded-xl bg-blue-600/20 text-blue-300 border border-blue-500/30 font-mono text-sm font-bold">
                  Adım {st.step}
                </span>
                <span className="text-[11px] text-slate-400 text-center">
                  {st.phase}
                </span>
              </div>

              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm sm:text-base text-white">
                    {st.title}
                  </h3>
                  <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    {st.jointType}
                  </span>
                </div>
                <div className="text-xs text-slate-300">
                  <strong className="text-slate-400">Parçalar:</strong> {st.parts}
                </div>
                <div className="text-xs text-amber-200/90 bg-amber-950/30 border border-amber-500/25 rounded-lg px-3 py-2 flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>{st.criticalNote}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* MONTAJ_REF Rule Card */}
      <section className="rounded-2xl border border-slate-800 bg-[#0f172a] p-4 space-y-3">
        <h2 className="text-sm sm:text-base font-bold text-white">
          7 Parça MONTAJ_REF Genel Kurallar Özeti
        </h2>
        <div className="bg-white rounded-xl overflow-hidden border border-slate-700">
          <img
            src="/assets/montaj-ref/00_MONTAJ_REF_Genel_Kurallar.png"
            alt="MONTAJ_REF Genel Kurallar"
            className="w-full h-auto"
          />
        </div>
      </section>
    </div>
  );
}
