import Link from "next/link";
import { Link2 } from "lucide-react";
import { appConfig } from "@/lib/env";

interface LogoProps {
  href?: string;
  size?: "sm" | "md";
  darkText?: boolean;
}

export function Logo({ href = "/", size = "md", darkText = true }: LogoProps) {
  const boxSize = size === "sm" ? "h-8 w-8 rounded-[10px]" : "h-[34px] w-[34px] rounded-[11px]";
  const textSize = size === "sm" ? "text-[20px]" : "text-[22px]";
  const iconSize = size === "sm" ? 17 : 18;

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`inline-flex items-center justify-center bg-lime text-ink ${boxSize}`}
        aria-hidden="true"
      >
        <Link2 size={iconSize} strokeWidth={2.4} />
      </span>
      <span
        className={`font-extrabold tracking-[-0.02em] ${textSize} ${
          darkText ? "text-ink" : "text-white"
        }`}
      >
        {appConfig.name}
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      className="inline-flex min-h-[44px] items-center rounded-btn focus-visible:outline-ink"
      aria-label={`${appConfig.name} Beranda`}
    >
      {content}
    </Link>
  );
}
