import { getServerSessionUser } from "@/lib/firebase/server-auth";
import { fsGetDoc, fsQuery, fsSetDoc } from "@/lib/firestore";
import type { SocialLinks, ThemeConfig } from "@/db/schema";

export interface DbUser {
  id: string;
  email: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
  bio: string;
  plan: string;
  hideBranding: boolean;
  socialLinks: SocialLinks;
  createdAt: string;
  idToken: string;
}

export interface DbPage {
  id: string;
  userId: string;
  slug: string;
  title: string;
  themeId: string | null;
  customCss: Partial<ThemeConfig>;
  isPublished: boolean;
  createdAt: string;
}

export async function getAuthUser() {
  return getServerSessionUser();
}

export async function ensureDbUser(): Promise<DbUser | null> {
  const authUser = await getAuthUser();
  if (!authUser) return null;

  const existing = await fsGetDoc<Omit<DbUser, "id" | "idToken">>(
    "users",
    authUser.uid,
    authUser.idToken
  );

  if (existing) {
    return {
      ...existing,
      socialLinks: existing.socialLinks || {},
      bio: existing.bio || "",
      plan: existing.plan || "free",
      hideBranding: Boolean(existing.hideBranding),
      username: existing.username || null,
      avatarUrl: existing.avatarUrl || null,
      idToken: authUser.idToken,
    };
  }

  const newUser = {
    email: authUser.email,
    name: authUser.name,
    username: null,
    avatarUrl: authUser.picture,
    bio: "",
    plan: "free",
    hideBranding: false,
    socialLinks: {},
    createdAt: new Date().toISOString(),
  };

  const created = await fsSetDoc<Omit<DbUser, "id" | "idToken">>(
    "users",
    authUser.uid,
    newUser,
    authUser.idToken
  );

  if (!created) return null;

  return {
    ...created,
    idToken: authUser.idToken,
  };
}

export async function getUserPrimaryPage(
  userId: string,
  idToken?: string
): Promise<DbPage | null> {
  const list = await fsQuery<Omit<DbPage, "id">>(
    "pages",
    [{ field: "userId", op: "EQUAL", value: userId }],
    { idToken, limit: 1 }
  );
  return list[0] ?? null;
}
