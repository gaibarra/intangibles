import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import NavHeader from "@/components/NavHeader";

export const metadata: Metadata = {
  title: "Intangibles Dashboard",
  description: "Detección y análisis de activos intangibles",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>
        <NavHeader />
        <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
