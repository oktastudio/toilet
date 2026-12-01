import type { Metadata, Viewport } from "next";
import React from "react";
import { PwaRegistrar } from "@/components/pwa/PwaRegistrar";
import "./globals.css";

export const metadata: Metadata = {
  title: "TOILET TYCOON: SHIFT TERAKHIR",
  description:
    "Simulasi penjaga toilet SPBU Indonesia berbasis Next.js, TypeScript, dan Phaser 3.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Toilet Tycoon",
  },
  icons: {
    icon: "/icons/icon-192.svg",
    apple: "/icons/icon-192.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#020617",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-dvh bg-slate-950 text-slate-50 antialiased selection:bg-sky-500/30 selection:text-sky-200">
        {children}
        <PwaRegistrar />
      </body>
    </html>
  );
}
