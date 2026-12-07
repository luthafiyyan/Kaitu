"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Link2,
  Scissors,
  Layout,
  BarChart2,
  User,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { signOut } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";

interface SidebarProps {
  user: {
    name: string;
    username: string | null;
    avatarUrl: string | null;
    plan: string;
  };
}

const navItems = [
  { href: "/dashboard", label: "Link Saya", icon: Link2 },
  { href: "/dashboard/short", label: "Short URL", icon: Scissors },
  { href: "/dashboard/appearance", label: "Tampilan", icon: Layout },
  { href: "/dashboard/analytics", label: "Statistik", icon: BarChart2 },
  { href: "/dashboard/settings", label: "Pengaturan", icon: User },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "KT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function DashboardSidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const initials = getInitials(user.name || user.username || "Kaitu");
  const planLabel = user.plan === "pro" ? "Paket Pro" : "Paket Gratis";

  const handleLogout = async () => {
    await signOut(getFirebaseAuth()).catch(() => {});
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const renderNav = () => (
    <nav aria-label="Menu Dashboard" className="flex flex-col gap-1.5">
      {navItems.map((item) => {
        const isActive =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            onClick={() => setMobileOpen(false)}
            className={`flex min-h-[44px] items-center gap-3 rounded-btn px-3 text-[15px] transition-colors ${
              isActive
                ? "bg-ink font-bold text-white"
                : "font-semibold text-text-2 hover:bg-paper"
            }`}
          >
            <Icon
              size={20}
              strokeWidth={2}
              className={isActive ? "text-lime" : "text-text-2"}
              aria-hidden="true"
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const renderUserCard = () => (
    <div className="mt-auto flex items-center justify-between gap-2 rounded-[14px] bg-paper p-3">
      <div className="flex min-w-0 items-center gap-2.5">
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.name || "Avatar"}
            className="h-10 w-10 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lime text-[14px] font-extrabold text-ink">
            {initials}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-[14px] font-bold text-ink">
            {user.name || user.username}
          </p>
          <p className="truncate text-[13px] text-muted">{planLabel}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={handleLogout}
        aria-label="Keluar dari akun"
        title="Keluar"
        className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-btn text-muted hover:bg-line-soft hover:text-ink"
      >
        <LogOut size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="flex items-center justify-between border-b border-line bg-card px-4 py-3 lg:hidden">
        <Logo href="/dashboard" size="sm" />
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
          className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-btn border border-line bg-paper text-ink"
        >
          {mobileOpen ? (
            <X size={20} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Menu size={20} strokeWidth={2} aria-hidden="true" />
          )}
        </button>
      </header>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="flex flex-col gap-5 border-b border-line bg-card px-4 py-4 lg:hidden">
          {renderNav()}
          {renderUserCard()}
        </div>
      ) : null}

      {/* Desktop sidebar 248px */}
      <aside className="hidden w-[248px] shrink-0 flex-col gap-7 border-r border-line bg-card px-4 py-6 lg:flex">
        <div className="px-2">
          <Logo href="/dashboard" size="sm" />
        </div>
        {renderNav()}
        {renderUserCard()}
      </aside>
    </>
  );
}
