import Link from "next/link";
import { Link2, Scissors, BarChart2 } from "lucide-react";
import { appConfig } from "@/lib/env";
import { Logo } from "@/components/ui/logo";
import { Card } from "@/components/ui/card";
import { HeroForms } from "@/components/landing/hero-forms";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Header */}
      <header className="mx-auto flex max-w-[1200px] items-center justify-between px-6 py-6 sm:px-8">
        <Logo />

        <nav aria-label="Navigasi utama" className="flex items-center gap-2 sm:gap-5">
          <a
            href="#fitur"
            className="hidden min-h-[44px] items-center px-2 text-[15px] font-semibold text-text-2 hover:text-ink sm:inline-flex"
          >
            Fitur
          </a>
          <a
            href="#harga"
            className="hidden min-h-[44px] items-center px-2 text-[15px] font-semibold text-text-2 hover:text-ink sm:inline-flex"
          >
            Harga
          </a>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center px-3 text-[15px] font-bold text-ink hover:text-text-2"
          >
            Masuk
          </Link>
          <Link
            href="/register"
            className="inline-flex min-h-[44px] items-center justify-center rounded-btn bg-ink px-4 text-[14px] font-bold text-white transition-colors hover:bg-text-2"
          >
            Daftar gratis
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <main className="mx-auto max-w-[1200px] px-6 pb-20 pt-8 sm:px-8 sm:pt-14">
        <section className="flex flex-col items-center justify-between gap-12 lg:flex-row lg:items-start">
          <div className="w-full max-w-[640px]">
            <span className="inline-flex rounded-full bg-lime-badge px-3.5 py-1.5 text-[13px] font-bold text-lime-ink">
              Gratis selamanya untuk 1 halaman bio
            </span>

            <h1 className="mt-5 text-[clamp(40px,5vw,64px)] font-extrabold leading-[1.03] tracking-[-0.035em] text-ink">
              Satu link untuk semua yang kamu bagikan.
            </h1>

            <p className="mt-5 max-w-[540px] text-[19px] leading-[1.55] text-text-3">
              Buat halaman bio yang rapi, pendekkan URL panjang, dan lihat siapa saja yang
              mengkliknya. Semua dari satu tempat.
            </p>

            <HeroForms />
          </div>

          {/* Mockup HP tema gelap */}
          <div className="w-full max-w-[320px] shrink-0">
            <div
              className="mx-auto flex h-[580px] w-[300px] flex-col items-center rounded-[42px] border-[8px] border-ink bg-dark-phone px-5 pb-6 pt-9 text-center text-white"
              aria-label="Contoh tampilan halaman bio"
            >
              <div className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-lime text-[24px] font-extrabold text-ink">
                RP
              </div>
              <p className="mt-4 text-[20px] font-extrabold">Rani Putri</p>
              <p className="mt-1.5 max-w-[220px] text-[13px] leading-snug text-[#B9BDC6]">
                Desainer grafis dan pemilik Toko Rani. Kirim ke seluruh Indonesia.
              </p>

              <div className="mt-6 flex w-full flex-col gap-3">
                <div className="flex h-[48px] w-full items-center justify-center rounded-btn-lg bg-lime text-[14px] font-extrabold text-ink">
                  Katalog Desember
                </div>
                <div className="flex h-[48px] w-full items-center justify-center rounded-btn-lg bg-white text-[14px] font-bold text-ink">
                  Chat WhatsApp
                </div>
                <div className="flex h-[48px] w-full items-center justify-center rounded-btn-lg bg-white text-[14px] font-bold text-ink">
                  Portofolio
                </div>
                <div className="flex h-[48px] w-full items-center justify-center rounded-btn-lg bg-white text-[14px] font-bold text-ink">
                  Playlist kerja
                </div>
              </div>

              <div className="mt-auto flex items-center gap-1.5 pt-4 text-[12px] font-semibold text-[#8A8F99]">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-[5px] bg-lime text-ink">
                  <Link2 size={10} strokeWidth={2.4} aria-hidden="true" />
                </span>
                <span>Dibuat dengan {appConfig.name}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Section Fitur */}
        <section id="fitur" className="mt-24 grid grid-cols-1 gap-5 md:grid-cols-3">
          <Card>
            <div className="mb-4 inline-flex h-[44px] w-[44px] items-center justify-center rounded-btn-lg bg-lime text-ink">
              <Link2 size={22} strokeWidth={2} aria-hidden="true" />
            </div>
            <h2 className="text-[20px] font-extrabold text-ink">Halaman bio</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-text-3">
              Kumpulkan Instagram, toko, dan portofolio dalam satu halaman yang enak dibuka
              di HP. Tema bisa diatur sendiri.
            </p>
          </Card>

          <Card>
            <div className="mb-4 inline-flex h-[44px] w-[44px] items-center justify-center rounded-btn-lg bg-lime text-ink">
              <Scissors size={22} strokeWidth={2} aria-hidden="true" />
            </div>
            <h2 className="text-[20px] font-extrabold text-ink">Short URL</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-text-3">
              Pendekkan link panjang, pakai slug sendiri, lalu atur tanggal kedaluwarsa atau
              password bila perlu.
            </p>
          </Card>

          <Card>
            <div className="mb-4 inline-flex h-[44px] w-[44px] items-center justify-center rounded-btn-lg bg-lime text-ink">
              <BarChart2 size={22} strokeWidth={2} aria-hidden="true" />
            </div>
            <h2 className="text-[20px] font-extrabold text-ink">Statistik klik</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-text-3">
              Lihat klik per hari, per link, negara, dan perangkat supaya tahu konten mana
              yang paling dicari.
            </p>
          </Card>
        </section>

        {/* Section Harga */}
        <section id="harga" className="mt-20 rounded-card-lg border border-line bg-card p-7 sm:p-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <span className="inline-flex rounded-full bg-lime-badge px-3 py-1 text-[13px] font-bold text-lime-ink">
                Harga transparan
              </span>
              <h2 className="mt-3 text-[28px] font-extrabold tracking-[-0.02em] text-ink">
                Mulai gratis, tanpa kartu kredit.
              </h2>
              <p className="mt-2 max-w-[540px] text-[15px] text-text-3">
                Paket Gratis mencakup 1 halaman bio, link tak terbatas, short URL kustom,
                QR code, dan statistik 90 hari.
              </p>
            </div>
            <Link
              href="/register"
              className="inline-flex min-h-[52px] shrink-0 items-center justify-center rounded-btn-lg bg-lime px-7 text-[15px] font-extrabold text-ink transition-all hover:brightness-95"
            >
              Buat akun sekarang
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 border-t border-line px-6 py-8 text-[14px] text-muted sm:px-8">
        <span>2026 {appConfig.name}.</span>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/terms" className="hover:text-ink">
            Syarat &amp; ketentuan
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/privacy" className="hover:text-ink">
            Kebijakan privasi
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/report" className="hover:text-ink">
            Laporkan link berbahaya
          </Link>
        </div>
      </footer>
    </div>
  );
}
