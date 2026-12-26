"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, Wrench, GitMerge, ClipboardCheck, FileText } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Ekip & Parçalar", icon: Layers },
  { href: "/toolbox", label: "Toolbox (21 Adet)", icon: Wrench },
  { href: "/montaj", label: "Montaj & Joint", icon: GitMerge },
  { href: "/teslim", label: "ME 104 Teslim", icon: ClipboardCheck },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-[#0b1222]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center font-bold text-white text-sm shadow-lg shadow-blue-900/40">
            M4
          </div>
          <div className="leading-tight">
            <div className="font-bold text-sm sm:text-base text-white tracking-tight group-hover:text-blue-400 transition">
              ME 104 Scissor Lift
            </div>
            <div className="text-[11px] text-slate-400">
              Rev. 4.3 Final • 40 Parça Portalı
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1 overflow-x-auto py-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/" || pathname.startsWith("/parca")
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition ${
                  active
                    ? "bg-blue-600/20 text-blue-300 border border-blue-500/40"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <a
          href="/assets/docs/ME104_Scissor_Lift_Rev4_3_Final_Kilavuz_40Parca.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition shrink-0"
        >
          <FileText className="w-3.5 h-3.5 text-blue-400" />
          Ana PDF (54 S.)
        </a>
      </div>
    </header>
  );
}
