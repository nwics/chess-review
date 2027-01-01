import "@fontsource-variable/figtree";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Game Review | BestWay", template: "%s | BestWay" },
  description: "Review your chess games with Stockfish and practice openings, tactics and endgames.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark">
      <body>{children}</body>
    </html>
  );
}
