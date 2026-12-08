"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getRedirectResult,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
} from "firebase/auth";
import { getFirebaseAuth, getGoogleProvider } from "@/lib/firebase/client";
import { appConfig } from "@/lib/env";
import { Logo } from "@/components/ui/logo";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

function mapFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || "";
  if (code === "auth/unauthorized-domain") {
    return "Domain ini belum diizinkan di Firebase Console (Authentication → Settings → Authorized domains).";
  }
  if (code === "auth/operation-not-allowed") {
    return "Login Google belum diaktifkan di Firebase Console (Authentication → Sign-in method).";
  }
  if (code === "auth/invalid-api-key") {
    return "Konfigurasi NEXT_PUBLIC_FIREBASE_API_KEY belum diset di Vercel.";
  }
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
    return "Jendela login Google ditutup sebelum selesai.";
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return "Gagal masuk dengan Google. Silakan coba lagi.";
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const createServerSession = React.useCallback(async (idToken: string) => {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error || "Gagal membuat sesi login.");
    }
  }, []);

  React.useEffect(() => {
    const auth = getFirebaseAuth();
    getRedirectResult(auth)
      .then(async (cred) => {
        if (!cred) return;
        setLoading(true);
        const idToken = await cred.user.getIdToken();
        await createServerSession(idToken);
        router.push("/dashboard");
        router.refresh();
      })
      .catch((err) => {
        setError(mapFirebaseAuthError(err));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [createServerSession, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const cred = await signInWithEmailAndPassword(
        getFirebaseAuth(),
        email.trim(),
        password
      );
      const idToken = await cred.user.getIdToken();
      await createServerSession(idToken);
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Email atau password salah. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setLoading(true);
    const auth = getFirebaseAuth();
    const provider = getGoogleProvider();
    try {
      const cred = await signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();
      await createServerSession(idToken);
      router.push("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/popup-blocked") {
        await signInWithRedirect(auth, provider);
        return;
      }
      setError(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-12">
      <div className="mb-8">
        <Logo />
      </div>

      <Card className="w-full max-w-[440px]">
        <h1 className="text-[28px] font-extrabold tracking-[-0.03em] text-ink">
          Masuk ke {appConfig.name}
        </h1>
        <p className="mt-1.5 text-[15px] text-muted">
          Kelola halaman bio dan link pendekmu dari satu tempat.
        </p>

        <form onSubmit={handleLogin} className="mt-6 flex flex-col gap-4">
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="nama@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="Masukkan password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error ? (
            <p
              className="rounded-btn bg-danger-bg px-3.5 py-2.5 text-[13px] font-semibold text-danger"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <Button type="submit" variant="lime" size="lg" isLoading={loading} className="mt-1 w-full">
            Masuk
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-line" />
          <span className="text-[13px] font-semibold text-muted">atau</span>
          <div className="h-px flex-1 bg-line" />
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full"
        >
          Masuk dengan Google
        </Button>

        <p className="mt-6 text-center text-[14px] text-muted">
          Belum punya akun?{" "}
          <Link
            href="/register"
            className="font-bold text-link-blue hover:text-link-blue-hover"
          >
            Daftar gratis
          </Link>
        </p>
      </Card>
    </main>
  );
}
