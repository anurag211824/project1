import type { ReactNode } from "react";
import { motion } from "motion/react";
import { fadeUp } from "../../lib/motion";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

const EmptyState = ({ icon, title, description, action, className = "" }: EmptyStateProps) => (
  <motion.div
    variants={fadeUp}
    initial="hidden"
    animate="show"
    className={`mx-auto flex max-w-sm flex-col items-center px-6 py-14 text-center ${className}`}
  >
    <div className="relative mb-6">
      <div className="absolute inset-0 scale-150 rounded-full bg-brand-100/60 blur-2xl" />
      <div className="relative grid h-20 w-20 place-items-center rounded-[1.75rem] bg-white text-3xl text-brand-500 shadow-lift ring-1 ring-line">
        {icon}
      </div>
    </div>
    <h2 className="font-display text-xl font-semibold text-ink-900">{title}</h2>
    {description && <p className="mt-2 text-sm leading-relaxed text-ink-500">{description}</p>}
    {action && <div className="mt-6">{action}</div>}
  </motion.div>
);

export default EmptyState;
