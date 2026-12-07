# Kaitu — Bio Link & URL Shortener

Aplikasi web **bio link** (ala Linktree) dan **pemendek URL** (ala s.id) yang dibangun dengan Next.js 15 (App Router, TypeScript), Tailwind CSS, Firebase (Auth, Cloud Firestore, Storage), dan siap dideploy ke Vercel.

## Fitur Utama

- **Landing Page (`/`)**: Pemendek URL cepat untuk tamu (rate limit + opsional Turnstile), cek ketersediaan username real-time, dan pratinjau mockup HP tema gelap.
- **Halaman Bio Publik (`/[slug]`)**: Mobile-first maks 480px, tema kustom lewat CSS variables, pelacakan klik via `/r/[id]`, ISR 60 detik + on-demand `revalidatePath`, dan metadata SEO/OpenGraph per halaman.
- **Dashboard Link Saya (`/dashboard`)**: CRUD link bio, drag & drop urutan (`dnd-kit`), toggle aktif/nonaktif, dan pratinjau HP langsung.
- **Dashboard Short URL (`/dashboard/short`)**: Slug kustom dengan cek ketersediaan real-time, password opsional (`bcryptjs`), tanggal kedaluwarsa, QR code PNG (`qrcode`), dan tabel manajemen link.
- **Dashboard Statistik (`/dashboard/analytics`)**: Grafik area klik per hari (`recharts`), rentang 7/30/90 hari, ringkasan perangkat, link teratas, negara, dan sumber klik.
- **Tampilan (`/dashboard/appearance`) & Pengaturan (`/dashboard/settings`)**: Preset tema, kustomisasi warna & radius, unggah avatar ke Firebase Storage, tautan sosial media, ganti password, dan hapus akun.
- **Keamanan**: Validasi URL (`http`/`https`, anti redirect-loop), Google Safe Browsing API v4 (opsional), rate limiting (Upstash Redis atau fallback memori), Cloudflare Turnstile (opsional), sanitasi teks anti-XSS, hashing IP (SHA-256 + salt), dan fitur laporan link berbahaya (`/report`).

## Setup Firebase

1. Pastikan di **Firebase Console** (`kaitu-id`):
   - **Authentication**: Aktifkan provider **Email/Password** dan **Google**, serta tambahkan domain produksi (`kaitu.id` / domain Vercel) ke **Authorized domains**.
   - **Cloud Firestore**: Buat database (Production/Standard mode) dan terapkan aturan dari [firestore.rules](file:///c:/Users/Laboran/Documents/Github%20Ku/Kaitu-main/firestore.rules).
   - **Storage**: Aktifkan Firebase Storage dan terapkan aturan dari [storage.rules](file:///c:/Users/Laboran/Documents/Github%20Ku/Kaitu-main/storage.rules).

2. Salin `.env.example` menjadi `.env.local` dan lengkapi nilainya (sudah dikonfigurasi untuk `kaitu-id` di lokal).

3. Jalankan server pengembangan:
   ```bash
   npm install
   npm run dev
   ```

## Deploy ke Vercel

1. Hubungkan repositori GitHub ke proyek baru di Vercel.
2. Tambahkan semua Environment Variables dari `.env.example` ke pengaturan proyek Vercel.
3. Deploy!
