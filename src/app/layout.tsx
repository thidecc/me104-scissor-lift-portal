import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Final Notlarım — Görsel & PDF Çalışma Masası",
  description:
    "Ders bazlı ekran görüntüsü, çizim, not ve PDF çalışma uygulaması. PC'de hazırla, telefonda rahatça incele.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
