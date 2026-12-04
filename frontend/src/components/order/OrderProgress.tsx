import { motion } from "motion/react";
import { LuBike, LuChefHat, LuCircleCheck, LuReceiptText } from "react-icons/lu";
import { ORDER_STEPS, orderStepIndex } from "../../lib/format";

const ICONS = [LuReceiptText, LuChefHat, LuBike, LuCircleCheck];

/** Four-step customer progress tracker (horizontal, works from 320px up). */
const OrderProgress = ({ status, compact }: { status: string; compact?: boolean }) => {
  const current = orderStepIndex(status);
  const cancelled = status === "cancelled";
  const progress = current <= 0 ? 0 : (current / (ORDER_STEPS.length - 1)) * 100;

  return (
    <div className="relative" aria-label="Order progress">
      <div className={`absolute left-[12.5%] right-[12.5%] ${compact ? "top-4" : "top-5"} h-1 rounded-full bg-ink-100`}>
        <motion.div
          className={`h-full rounded-full ${cancelled ? "bg-ink-300" : "bg-brand-500"}`}
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <ol className="relative grid grid-cols-4">
        {ORDER_STEPS.map((step, i) => {
          const Icon = ICONS[i];
          const done = !cancelled && i < current;
          const active = !cancelled && i === current;
          return (
            <li key={step.key} className="flex flex-col items-center text-center">
              <span
                className={`relative grid place-items-center rounded-full ring-4 ring-white transition-colors duration-500 ${
                  compact ? "h-9 w-9" : "h-11 w-11"
                } ${
                  done
                    ? "bg-brand-500 text-white"
                    : active
                      ? status === "delivered"
                        ? "bg-basil-500 text-white"
                        : "bg-brand-500 text-white"
                      : "bg-ink-100 text-ink-400"
                }`}
              >
                {active && status !== "delivered" && (
                  <span className="absolute inset-0 animate-pulse-ring rounded-full bg-brand-400" />
                )}
                <Icon className={`relative ${compact ? "h-4 w-4" : "h-5 w-5"}`} />
              </span>
              <span
                className={`mt-2 text-[11px] font-semibold leading-tight sm:text-xs ${
                  done || active ? "text-ink-900" : "text-ink-400"
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default OrderProgress;
