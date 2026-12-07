import * as React from "react";
import { Lock } from "lucide-react";

export type BadgeVariant = "active" | "password" | "expired" | "lime";

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  active: "bg-success-bg text-success",
  password: "bg-password-bg text-password",
  expired: "bg-expired-bg text-expired",
  lime: "bg-lime-badge text-lime-ink",
};

export function Badge({
  variant = "active",
  children,
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold leading-none ${variantClasses[variant]} ${className}`}
    >
      {variant === "password" ? (
        <Lock size={12} strokeWidth={2.2} aria-hidden="true" />
      ) : null}
      {children}
    </span>
  );
}
