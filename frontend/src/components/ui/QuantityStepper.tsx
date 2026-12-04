import { AnimatePresence, motion } from "motion/react";
import { LuLoaderCircle, LuMinus, LuPlus } from "react-icons/lu";

interface QuantityStepperProps {
  value: number;
  onIncrease: () => void;
  onDecrease: () => void;
  loading?: boolean;
  size?: "sm" | "md";
}

const QuantityStepper = ({ value, onIncrease, onDecrease, loading, size = "md" }: QuantityStepperProps) => {
  const h = size === "sm" ? "h-9" : "h-10";
  const btn = size === "sm" ? "w-8" : "w-10";
  return (
    <div
      className={`inline-flex ${h} items-center overflow-hidden rounded-full bg-white font-semibold text-brand-600 shadow-card ring-1 ring-brand-200`}
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        onClick={onDecrease}
        disabled={loading}
        className={`grid h-full ${btn} place-items-center transition-colors hover:bg-brand-50 disabled:opacity-50`}
      >
        <LuMinus className="h-4 w-4" />
      </button>
      <span className="relative grid w-7 place-items-center overflow-hidden text-sm tabular-nums text-ink-900" aria-live="polite">
        {loading ? (
          <LuLoaderCircle className="h-4 w-4 animate-spin text-brand-500" />
        ) : (
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={value}
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -12, opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              {value}
            </motion.span>
          </AnimatePresence>
        )}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        onClick={onIncrease}
        disabled={loading}
        className={`grid h-full ${btn} place-items-center transition-colors hover:bg-brand-50 disabled:opacity-50`}
      >
        <LuPlus className="h-4 w-4" />
      </button>
    </div>
  );
};

export default QuantityStepper;
