import type { ReactNode } from "react";
import type { StatusTone } from "../../lib/format";

const tones: Record<StatusTone | "white", string> = {
  brand: "bg-brand-50 text-brand-700 ring-brand-100",
  saffron: "bg-saffron-50 text-saffron-700 ring-saffron-100",
  basil: "bg-basil-50 text-basil-700 ring-basil-100",
  ink: "bg-ink-100 text-ink-700 ring-ink-200",
  danger: "bg-red-50 text-red-700 ring-red-100",
  white: "bg-white/90 text-ink-900 ring-white/60 backdrop-blur",
};

interface BadgeProps {
  tone?: StatusTone | "white";
  children: ReactNode;
  icon?: ReactNode;
  dot?: boolean;
  pulse?: boolean;
  className?: string;
}

const Badge = ({ tone = "ink", children, icon, dot, pulse, className = "" }: BadgeProps) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${tones[tone]} ${className}`}
  >
    {dot && (
      <span className="relative flex h-1.5 w-1.5">
        {pulse && (
          <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-current" />
        )}
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
      </span>
    )}
    {icon}
    {children}
  </span>
);

export default Badge;
