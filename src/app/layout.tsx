import type { Metadata } from "next";

import { ThemeProvider } from "@/components/theme-provider";
import { ActionToastProvider } from "@/components/ui/action-toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "Davranış Değerlendirme",
  description:
    "Uygulamalı Davranış Analizi (ABC modeli) tabanlı, bağımsız davranış değerlendirme modülü.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider>
          <ActionToastProvider>{children}</ActionToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
