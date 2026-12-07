"use client";

import * as React from "react";

interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

export function Switch({
  checked,
  onCheckedChange,
  label,
  disabled = false,
}: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className="inline-flex h-[44px] w-[52px] shrink-0 items-center justify-center rounded-btn disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        className={`relative inline-flex h-[26px] w-[44px] items-center rounded-[13px] transition-colors ${
          checked ? "bg-ink" : "bg-off-switch"
        }`}
      >
        <span
          className={`inline-block h-[20px] w-[20px] rounded-full transition-transform ${
            checked
              ? "translate-x-[21px] bg-lime"
              : "translate-x-[3px] bg-white"
          }`}
        />
      </span>
    </button>
  );
}
