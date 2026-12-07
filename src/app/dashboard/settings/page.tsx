import { redirect } from "next/navigation";
import { ensureDbUser } from "@/lib/auth";
import { SettingsForm } from "@/components/dashboard/settings-form";

export default async function DashboardSettingsPage() {
  const dbUser = await ensureDbUser();
  if (!dbUser || !dbUser.username) {
    redirect("/login");
  }

  return (
    <SettingsForm
      user={{
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        username: dbUser.username,
        bio: dbUser.bio,
        avatarUrl: dbUser.avatarUrl,
        plan: dbUser.plan,
        hideBranding: dbUser.hideBranding,
        socialLinks: dbUser.socialLinks,
      }}
    />
  );
}
