import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "@fontsource-variable/noto-sans-jp/wght.css";
import "@fontsource-variable/material-symbols-outlined/wght.css";
import "@fontsource/shippori-mincho/600.css";
import "@fontsource/shippori-mincho/700.css";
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
      <body className="min-h-full flex flex-col bg-background-canvas text-text-primary">
        <div className="relative z-10 flex min-h-full flex-1 flex-col">
          <Providers>{children}</Providers>
          <PwaProvider />
        </div>
      </body>
    </html>
  );
}
