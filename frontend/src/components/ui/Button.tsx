import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { LuLoaderCircle } from "react-icons/lu";

export type ButtonVariant =
  | "primary"
  | "dark"
  | "secondary"
  | "outline"
  | "ghost"
  | "success"
  | "danger"
  | "soft";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const base =
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-[background-color,color,box-shadow,transform,opacity] duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-500 text-white shadow-brand hover:bg-brand-600 hover:shadow-[0_14px_30px_-12px_rgb(242_96_45/0.7)]",
  dark: "bg-ink-900 text-white hover:bg-ink-800 shadow-float",
  secondary: "bg-white text-ink-900 ring-1 ring-line shadow-card hover:ring-ink-200 hover:bg-cream-100",
  outline: "bg-transparent text-brand-600 ring-1 ring-brand-200 hover:bg-brand-50 hover:ring-brand-300",
  ghost: "bg-transparent text-ink-700 hover:bg-ink-100",
  success: "bg-basil-500 text-white hover:bg-basil-600 shadow-[0_10px_26px_-12px_rgb(31_157_99/0.7)]",
  danger: "bg-white text-red-600 ring-1 ring-red-200 hover:bg-red-50",
  soft: "bg-brand-50 text-brand-700 hover:bg-brand-100",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-[13px]",
  md: "h-11 px-5 text-sm",
  lg: "h-13 px-7 text-[15px]",
  icon: "h-10 w-10 text-base",
};

export const buttonClass = (
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  extra = ""
) => `${base} ${variants[variant]} ${sizes[size]} ${extra}`;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  block?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { variant = "primary", size = "md", loading, icon, block, className = "", children, disabled, type = "button", ...rest },
    ref
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass(variant, size, `${block ? "w-full" : ""} ${className}`)}
      {...rest}
    >
      {loading ? <LuLoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  )
);

Button.displayName = "Button";
export default Button;
