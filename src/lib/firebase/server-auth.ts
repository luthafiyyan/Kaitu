import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "kaitu_token";

export interface FirebaseSessionUser {
  uid: string;
  email: string;
  name: string;
  picture: string | null;
  idToken: string;
}

export async function verifyFirebaseIdToken(
  idToken: string
): Promise<FirebaseSessionUser | null> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey || !idToken) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        cache: "no-store",
      }
    );

    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{
        localId: string;
        email?: string;
        displayName?: string;
        photoUrl?: string;
      }>;
    };

    const u = data.users?.[0];
    if (!u || !u.localId) return null;

    return {
      uid: u.localId,
      email: u.email || "",
      name: u.displayName || u.email?.split("@")[0] || "Pengguna",
      picture: u.photoUrl || null,
      idToken,
    };
  } catch {
    return null;
  }
}

export async function getServerSessionUser(): Promise<FirebaseSessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyFirebaseIdToken(token);
}
