import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { appConfig } from "@/lib/env";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(appConfig.url),
  title: {
    default: `${appConfig.name} — Bio Link & Pemendek URL`,
    template: `%s | ${appConfig.name}`,
  },
  description:
    "Buat halaman bio yang rapi, pendekkan URL panjang, dan lihat statistik klik secara real-time dalam satu tempat.",
  openGraph: {
    title: `${appConfig.name} — Bio Link & Pemendek URL`,
    description:
      "Satu link untuk semua yang kamu bagikan. Halaman bio, short URL, dan statistik klik.",
    url: appConfig.url,
    siteName: appConfig.name,
    locale: "id_ID",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${appConfig.name} — Bio Link & Pemendek URL`,
    description:
      "Satu link untuk semua yang kamu bagikan. Halaman bio, short URL, dan statistik klik.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
