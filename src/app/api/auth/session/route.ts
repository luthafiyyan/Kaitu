import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  verifyFirebaseIdToken,
} from "@/lib/firebase/server-auth";

export async function POST(request: Request) {
  if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
    return NextResponse.json(
      { error: "Konfigurasi NEXT_PUBLIC_FIREBASE_API_KEY belum diset di server." },
      { status: 500 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    idToken?: string;
  } | null;

  const idToken = body?.idToken;
  if (!idToken) {
    return NextResponse.json({ error: "Token tidak ditemukan." }, { status: 400 });
  }

  const user = await verifyFirebaseIdToken(idToken);
  if (!user) {
    return NextResponse.json({ error: "Token Firebase tidak valid." }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true, uid: user.uid });
  res.cookies.set(SESSION_COOKIE_NAME, idToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
}
