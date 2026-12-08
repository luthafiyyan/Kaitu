"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  updateProfile,
} from "firebase/auth";
import { Check, X } from "lucide-react";
import { getFirebaseAuth, getGoogleProvider } from "@/lib/firebase/client";
import { appConfig, getDisplayHost } from "@/lib/env";
import { Logo } from "@/components/ui/logo";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { TurnstileWidget } from "@/components/ui/turnstile-widget";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialUsername = searchParams.get("username") || "";

  const [name, setName] = React.useState("");
  const [username, setUsername] = React.useState(initialUsername);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [turnstileToken, setTurnstileToken] = React.useState("");
  const [slugStatus, setSlugStatus] = React.useState<{
    checking: boolean;
    available?: boolean;
    reason?: string;
  }>({ checking: false });
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const displayHost = getDisplayHost();

  React.useEffect(() => {
    const clean = username.trim().toLowerCase();
    if (clean.length < 3) {
      setSlugStatus({ checking: false });
      return;
    }

    const timer = setTimeout(async () => {
      setSlugStatus({ checking: true });
      try {
        const res = await fetch(`/api/short/check?slug=${encodeURIComponent(clean)}`);
        const data = (await res.json()) as { available: boolean; reason?: string };
        setSlugStatus({
          checking: false,
          available: data.available,
          reason: data.reason,
        });
      } catch {
        setSlugStatus({ checking: false });
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [username]);

  const createServerSession = React.useCallback(async (idToken: string) => {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error || "Gagal membuat sesi.");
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
        const code = (err as { code?: string })?.code;
        if (code === "auth/unauthorized-domain") {
          setError("Domain ini belum diizinkan di Firebase Console (Authorized domains).");
        } else if (err instanceof Error) {
          setError(err.message);
        }
      })
      .finally(() => {
        setLoading(false);
      });
  }, [createServerSession, router]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername.length < 3) {
      setError("Username minimal 3 karakter.");
      return;
    }

    if (slugStatus.available === false) {
      setError(slugStatus.reason || "Username tidak tersedia.");
      return;
    }

    if (appConfig.turnstileSiteKey && !turnstileToken) {
      setError("Selesaikan verifikasi keamanan terlebih dahulu.");
      return;
    }

    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(
        getFirebaseAuth(),
        email.trim(),
        password
      );
      await updateProfile(cred.user, {
        displayName: name.trim() || cleanUsername,
      });

      const idToken = await cred.user.getIdToken();
      await createServerSession(idToken);

      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || cleanUsername,
          username: cleanUsername,
        }),
      });

      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as { error?: string };
        setError(errJson.error || "Gagal menyimpan username.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/email-already-in-use") {
        setError("Email sudah terdaftar. Silakan masuk.");
      } else {
        setError("Gagal mendaftar. Periksa email dan password (minimal 6 karakter).");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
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
      const code = (err as { code?: string })?.code || "";
      if (code === "auth/popup-blocked") {
        await signInWithRedirect(auth, provider);
        return;
      }
      if (code === "auth/unauthorized-domain") {
        setError("Domain ini belum diizinkan di Firebase Console (Authorized domains).");
      } else if (code === "auth/operation-not-allowed") {
        setError("Login Google belum diaktifkan di Firebase Console.");
      } else if (err instanceof Error && err.message) {
        setError(err.message);
      } else {
        setError("Gagal menghubungkan dengan Google.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-[440px]">
      <h1 className="text-[28px] font-extrabold tracking-[-0.03em] text-ink">
        Buat akun {appConfig.name}
      </h1>
      <p className="mt-1.5 text-[15px] text-muted">
        Gratis selamanya untuk 1 halaman bio dan short link.
      </p>

      <form onSubmit={handleRegister} className="mt-6 flex flex-col gap-4">
        <Input
          label="Nama tampilan"
          type="text"
          placeholder="Rani Putri"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <div>
          <Input
            label="Username"
            type="text"
            prefixText={`${displayHost}/`}
            placeholder="namamu"
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            required
          />
          {slugStatus.checking ? (
            <p className="mt-1.5 text-[13px] font-semibold text-muted">
              Memeriksa ketersediaan...
            </p>
          ) : slugStatus.available === true ? (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-bold text-success">
              <Check size={14} strokeWidth={2.5} aria-hidden="true" />
              Username tersedia
            </p>
          ) : slugStatus.available === false ? (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-bold text-danger">
              <X size={14} strokeWidth={2.5} aria-hidden="true" />
              {slugStatus.reason || "Username sudah dipakai"}
            </p>
          ) : null}
        </div>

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
          autoComplete="new-password"
          placeholder="Minimal 6 karakter"
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <TurnstileWidget
          onVerify={(token) => setTurnstileToken(token)}
          onExpire={() => setTurnstileToken("")}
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
          Daftar gratis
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
        onClick={handleGoogleSignUp}
        disabled={loading}
        className="w-full"
      >
        Daftar dengan Google
      </Button>

      <p className="mt-6 text-center text-[14px] text-muted">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-bold text-link-blue hover:text-link-blue-hover"
        >
          Masuk
        </Link>
      </p>
    </Card>
  );
}

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-12">
      <div className="mb-8">
        <Logo />
      </div>
      <React.Suspense fallback={<div className="text-muted">Memuat...</div>}>
        <RegisterForm />
      </React.Suspense>
    </main>
  );
}
