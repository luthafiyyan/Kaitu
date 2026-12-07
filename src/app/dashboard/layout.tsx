import { redirect } from "next/navigation";
import { ensureDbUser } from "@/lib/auth";
import { DashboardSidebar } from "@/components/dashboard/sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    redirect("/login");
  }

  if (!dbUser.username) {
    redirect("/onboarding");
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper lg:flex-row">
      <DashboardSidebar
        user={{
          name: dbUser.name,
          username: dbUser.username,
          avatarUrl: dbUser.avatarUrl,
          plan: dbUser.plan,
        }}
      />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-[1040px]">{children}</div>
      </main>
    </div>
  );
}
