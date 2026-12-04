import { useId } from "react";
import { BRAND } from "../../lib/auth";

export const LogoMark = ({ className = "h-9 w-9" }: { className?: string }) => {
  // Unique per instance: a gradient defined inside a hidden copy would not render elsewhere.
  const gradientId = `savorly-g${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
  <svg viewBox="0 0 64 64" className={className} aria-hidden>
    <defs>
      <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fc8045" />
        <stop offset="1" stopColor="#db4919" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="18" fill={`url(#${gradientId})`} />
    <path d="M14 34h36a18 18 0 0 1-36 0z" fill="#fff" />
    <path d="M20 34h24" stroke="#db4919" strokeWidth="2.5" strokeLinecap="round" opacity=".35" />
    <path
      d="M25 27c-2-3 2-5 0-8M32 27c-2-3 2-5 0-8M39 27c-2-3 2-5 0-8"
      fill="none"
      stroke="#fff"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
  );
};

interface LogoProps {
  className?: string;
  light?: boolean;
  compact?: boolean;
}

const Logo = ({ className = "", light, compact }: LogoProps) => (
  <span className={`inline-flex items-center gap-2.5 ${className}`}>
    <LogoMark className="h-9 w-9 shrink-0" />
    {!compact && (
      <span
        className={`font-display text-[1.45rem] font-bold leading-none tracking-tight ${
          light ? "text-white" : "text-ink-900"
        }`}
      >
        {BRAND.name.slice(0, -2)}
        <span className="text-brand-500">{BRAND.name.slice(-2)}</span>
      </span>
    )}
  </span>
);

export default Logo;
