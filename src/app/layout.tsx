import type { Metadata, Viewport } from "next";
import React from "react";
import "./globals.css";
import { PwaRegistrar } from "@/components/pwa/PwaRegistrar";

export const metadata: Metadata = {
  title: "TOILET TYCOON: SHIFT TERAKHIR",
  description:
    "Game simulasi kerja, kehidupan, dan manajemen penjaga toilet SPBU Indonesia.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Toilet Tycoon",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-dvh bg-slate-950 text-slate-50 antialiased">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
