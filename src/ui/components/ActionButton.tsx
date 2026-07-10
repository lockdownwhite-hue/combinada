import type { ButtonHTMLAttributes, PropsWithChildren } from "react";

type ActionButtonVariant = "primary" | "secondary" | "danger";

interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ActionButtonVariant;
}

export function ActionButton({
  children,
  className = "",
  variant = "secondary",
  ...props
}: PropsWithChildren<ActionButtonProps>) {
  return (
    <button
      className={`action-button action-button--${variant} ${className}`.trim()}
      type="button"
      {...props}
    >
      {children}
    </button>
  );
}
