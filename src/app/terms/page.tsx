import { appConfig } from "@/lib/env";
import { Logo } from "@/components/ui/logo";
import { Card } from "@/components/ui/card";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-[760px] px-6 py-12">
      <div className="mb-8">
        <Logo />
      </div>
      <Card>
        <h1 className="text-[28px] font-extrabold text-ink">Syarat &amp; Ketentuan</h1>
        <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-text-2">
          <p>
            Dengan menggunakan layanan {appConfig.name}, Anda setuju untuk tidak membuat
            halaman bio atau short URL yang mengarah ke situs phishing, malware,
            penipuan, atau konten yang melanggar hukum di Indonesia.
          </p>
          <p>
            {appConfig.name} berhak menonaktifkan atau menghapus tautan yang dilaporkan
            berbahaya tanpa pemberitahuan sebelumnya demi melindungi pengguna lain.
          </p>
        </div>
      </Card>
    </main>
  );
}
