import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";

export type ButtonSize = "md" | "sm";

const base =
  "inline-flex items-center justify-center rounded-md font-semibold " +
  "whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-60";

/** `sm` is for actions inside dense rows (tables, file lists). */
const sizes: Record<ButtonSize, string> = {
  md: "h-10 gap-2 px-4 text-sm",
  sm: "h-8 gap-1.5 px-2.5 text-xs",
};

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-surface hover:bg-accent-hover",
  secondary: "border border-strong bg-surface text-ink hover:bg-hover",
  quiet: "text-ink-secondary hover:bg-subtle hover:text-ink",
  danger: "border border-rejected-border bg-surface text-rejected hover:bg-rejected-bg",
};

/** Button styling as a class string, for links that should look like buttons. */
export function buttonClass(
  variant: ButtonVariant = "primary",
  extra = "",
  size: ButtonSize = "md",
): string {
  return `${base} ${sizes[size]} ${variants[variant]} ${extra}`.trim();
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows the pending label and blocks repeat clicks while a request is in flight. */
  pending?: boolean;
  pendingLabel?: string;
};

export function Button({
  variant = "primary",
  size = "md",
  pending = false,
  pendingLabel,
  className = "",
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass(variant, className, size)}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
