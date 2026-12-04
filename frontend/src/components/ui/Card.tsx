import type { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  title?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
}

/** The standard white surface used across pages. */
const Card = ({ children, className = "", title, icon, action }: CardProps) => (
  <section className={`rounded-3xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6 ${className}`}>
    {(title || action) && (
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 font-display text-[17px] font-semibold text-ink-900">
          {icon && (
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-50 text-brand-600">{icon}</span>
          )}
          {title}
        </h2>
        {action}
      </header>
    )}
    {children}
  </section>
);

export default Card;
