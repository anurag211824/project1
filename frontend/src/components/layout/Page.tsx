import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useNavigate } from "react-router-dom";
import { LuArrowLeft } from "react-icons/lu";
import { fadeUp, stagger } from "../../lib/motion";

interface PageProps {
  children: ReactNode;
  className?: string;
  width?: "sm" | "md" | "lg" | "xl";
}

const widths = {
  sm: "max-w-xl",
  md: "max-w-3xl",
  lg: "max-w-5xl",
  xl: "max-w-7xl",
};

/** Standard page container. */
export const Page = ({ children, className = "", width = "lg" }: PageProps) => (
  <div className={`mx-auto w-full ${widths[width]} px-4 pb-10 pt-4 sm:px-6 sm:pt-8 lg:px-8 ${className}`}>
    {children}
  </div>
);

interface PageHeaderProps {
  title: ReactNode;
  eyebrow?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  back?: boolean | string;
}

export const PageHeader = ({ title, eyebrow, description, action, back }: PageHeaderProps) => {
  const navigate = useNavigate();
  return (
    <motion.header
      variants={stagger(0.06)}
      initial="hidden"
      animate="show"
      className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8"
    >
      <div className="min-w-0">
        {back && (
          <motion.button
            variants={fadeUp}
            type="button"
            onClick={() => (typeof back === "string" ? navigate(back) : navigate(-1))}
            className="mb-3 inline-flex items-center gap-1.5 rounded-full py-1 pr-2 text-sm font-semibold text-ink-500 transition-colors hover:text-ink-900"
          >
            <LuArrowLeft className="h-4 w-4" /> Back
          </motion.button>
        )}
        {eyebrow && (
          <motion.p
            variants={fadeUp}
            className="mb-1.5 text-xs font-bold uppercase tracking-[0.16em] text-brand-600"
          >
            {eyebrow}
          </motion.p>
        )}
        <motion.h1
          variants={fadeUp}
          className="font-display text-[1.75rem] font-bold leading-tight tracking-tight text-ink-900 sm:text-4xl"
        >
          {title}
        </motion.h1>
        {description && (
          <motion.p variants={fadeUp} className="mt-2 max-w-xl text-[15px] text-ink-500">
            {description}
          </motion.p>
        )}
      </div>
      {action && <motion.div variants={fadeUp}>{action}</motion.div>}
    </motion.header>
  );
};

export const PageLoader = ({ label = "Loading" }: { label?: string }) => (
  <div className="flex min-h-[55vh] flex-col items-center justify-center gap-4" role="status">
    <div className="relative h-12 w-12">
      <span className="absolute inset-0 animate-ping rounded-full bg-brand-200 opacity-60" />
      <span className="absolute inset-2 rounded-full bg-brand-500" />
    </div>
    <p className="text-sm font-medium text-ink-500">{label}</p>
  </div>
);
