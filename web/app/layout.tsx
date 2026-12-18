import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "@fontsource-variable/noto-sans-jp/wght.css";
import "@fontsource-variable/material-symbols-outlined/wght.css";
import "./globals.css";
import "./fonts.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

import { Providers } from "@/features/shell";
import { PwaProvider } from "@/features/pwa";

export const metadata: Metadata = {
  metadataBase: new URL("https://manabu-admin.vercel.app"),
  title: "Manabu - Japanese Dojo & Curriculum",
  description: "Master Japanese Kana, Kanji, Vocabulary, and Martial Dojo Drills",
  applicationName: "Manabu",
  appleWebApp: { capable: true, title: "Manabu", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#082630",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#082630] text-[#f0f0f0] selection:bg-[#c74a4a] selection:text-white">
        <Providers>{children}</Providers>
        <PwaProvider />
      </body>
    </html>
  );
}
