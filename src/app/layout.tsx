import type { Metadata } from "next";
import { Figtree, Fraunces } from "next/font/google";
import type { ReactNode } from "react";

import "./globals.css";

const sans = Figtree({
  subsets: ["latin"],
  variable: "--font-sans-app",
});

const serif = Fraunces({
  subsets: ["latin"],
  variable: "--font-serif-app",
});

export const metadata: Metadata = {
  title: "Customer Validation",
  description:
    "A scripted local demonstration of an AI customer validation platform for UT Austin Vibe Coding, Assignment 1.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-ink">{children}</body>
    </html>
  );
}
