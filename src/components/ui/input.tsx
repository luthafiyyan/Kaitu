import * as React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  prefixText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = "", label, error, hint, prefixText, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;

    return (
      <div className="flex w-full flex-col gap-1.5">
        {label ? (
          <label
            htmlFor={inputId}
            className="text-[13px] font-bold text-text-2"
          >
            {label}
          </label>
        ) : null}

        {prefixText ? (
          <div
            className={`flex min-h-[48px] w-full items-center overflow-hidden rounded-btn border bg-card px-3.5 transition-colors focus-within:border-ink ${
              error ? "border-danger" : "border-input-border"
            }`}
          >
            <span className="select-none text-[15px] font-bold text-muted">
              {prefixText}
            </span>
            <input
              ref={ref}
              id={inputId}
              className={`h-[48px] w-full bg-transparent pl-1 text-[16px] text-ink placeholder:text-muted/70 focus:outline-none ${className}`}
              aria-invalid={Boolean(error)}
              {...props}
            />
          </div>
        ) : (
          <input
            ref={ref}
            id={inputId}
            className={`min-h-[48px] w-full rounded-btn border bg-card px-3.5 text-[16px] text-ink placeholder:text-muted/70 transition-colors focus:border-ink focus:outline-none ${
              error ? "border-danger" : "border-input-border"
            } ${className}`}
            aria-invalid={Boolean(error)}
            {...props}
          />
        )}

        {error ? (
          <p className="text-[13px] font-semibold text-danger" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p className="text-[13px] text-muted">{hint}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
