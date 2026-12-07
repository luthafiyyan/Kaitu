import * as React from "react";

export type ButtonVariant = "lime" | "ink" | "outline" | "ghost" | "danger";
export type ButtonSize = "md" | "lg" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  lime: "bg-lime text-ink font-extrabold hover:brightness-95 active:brightness-90 border-0",
  ink: "bg-ink text-white font-bold hover:bg-text-2 active:bg-ink border-0",
  outline:
    "bg-card text-ink font-bold border border-input-border hover:bg-paper active:bg-line-soft",
  ghost: "bg-transparent text-text-2 font-semibold hover:bg-line-soft border-0",
  danger: "bg-danger-bg text-danger font-bold hover:brightness-95 border-0",
};

const sizeClasses: Record<ButtonSize, string> = {
  md: "min-h-[44px] px-4 rounded-btn text-[14px]",
  lg: "min-h-[52px] px-6 rounded-btn-lg text-[15px]",
  icon: "h-[44px] w-[44px] p-0 rounded-btn",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className = "",
      variant = "lime",
      size = "md",
      isLoading = false,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={`inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
        {...props}
      >
        {isLoading ? (
          <span
            className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-hidden="true"
          />
        ) : null}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
