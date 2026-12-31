import type { Metadata, Viewport } from "next";
import { Figtree, Newsreader } from "next/font/google";
import { DEFAULT_THEME, themeCss } from "@/lib/theme";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader" });

export const metadata: Metadata = {
  title: { default: "Metas do Casal 2027", template: "%s · Metas do Casal 2027" },
  description: "As metas de vocês dois para 2027, em um só lugar.",
};

export const viewport: Viewport = { viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${figtree.variable} ${newsreader.variable}`}>
      <body>
        <style>{`:root{${themeCss(DEFAULT_THEME)}}`}</style>
        {children}
      </body>
    </html>
  );
}
