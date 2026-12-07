import { appConfig } from "@/lib/env";
import { Logo } from "@/components/ui/logo";
import { Card } from "@/components/ui/card";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-[760px] px-6 py-12">
      <div className="mb-8">
        <Logo />
      </div>
      <Card>
        <h1 className="text-[28px] font-extrabold text-ink">Kebijakan Privasi</h1>
        <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-text-2">
          <p>
            {appConfig.name} hanya mengumpulkan data akun yang diperlukan untuk
            menjalankan halaman bio dan pemendek URL Anda.
          </p>
          <p>
            Untuk statistik pengunjung, alamat IP tidak pernah disimpan dalam bentuk asli
            melainkan di-hash secara satu arah (SHA-256 dengan salt) untuk menghitung
            pengunjung unik.
          </p>
        </div>
      </Card>
    </main>
  );
}
