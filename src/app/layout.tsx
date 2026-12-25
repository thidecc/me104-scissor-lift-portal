import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "ME 104 Scissor Lift Portal — Rev. 4.3 (40 Parça)",
  description:
    "ME 104 Makas Asansör dönem projesi ekip parça dağıtım, 2D/3D çizim, .f3d yükleme, Toolbox ve Fusion 360 Joint portalı.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr" className="dark">
      <body className="min-h-screen bg-[#090e1a] text-slate-100 antialiased selection:bg-blue-500/30">
        <Navbar />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">{children}</main>
        <footer className="border-t border-slate-800/80 mt-12 py-5 text-center text-xs text-slate-500">
          ME 104 Makaslı Platform (Scissor Lift) — Rev. 4.3 Final • Türkay • Ali Burak • Kerem • Emir
        </footer>
      </body>
    </html>
  );
}
