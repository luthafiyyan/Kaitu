import * as React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "md" | "lg";
}

export function Card({
  className = "",
  size = "lg",
  children,
  ...props
}: CardProps) {
  const radius = size === "lg" ? "rounded-card-lg p-6 sm:p-7" : "rounded-card p-5";
  return (
    <div
      className={`bg-card border border-line ${radius} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
