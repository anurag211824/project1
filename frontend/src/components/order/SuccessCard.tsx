import type { ReactNode } from "react";
import { motion } from "motion/react";
import { LuCheck } from "react-icons/lu";

const CONFETTI = ["#f2602d", "#f7b733", "#1f9d63", "#fc8045", "#ffc9a8", "#a6e9c6"];

/** Celebratory confirmation card with a check burst. */
const SuccessCard = ({
  title,
  description,
  children,
  icon,
  tone = "success",
}: {
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  icon?: ReactNode;
  tone?: "success" | "neutral";
}) => (
  <div className="flex min-h-[75vh] items-center justify-center px-4 py-10">
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="relative w-full max-w-md overflow-hidden rounded-4xl bg-white p-7 text-center shadow-lift ring-1 ring-line sm:p-9"
    >
      <div className="relative mx-auto h-24 w-24">
        {tone === "success" &&
          CONFETTI.flatMap((color, i) =>
            [0, 1].map((j) => {
              const angle = ((i * 2 + j) / (CONFETTI.length * 2)) * Math.PI * 2;
              return (
                <motion.span
                  key={`${i}-${j}`}
                  className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full"
                  style={{ background: color }}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 0.6 }}
                  animate={{
                    x: Math.cos(angle) * (70 + j * 18),
                    y: Math.sin(angle) * (70 + j * 18),
                    opacity: 0,
                    scale: 1,
                  }}
                  transition={{ duration: 1.1, delay: 0.35, ease: "easeOut" }}
                />
              );
            })
          )}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.1 }}
          className={`grid h-24 w-24 place-items-center rounded-full ${
            tone === "success" ? "bg-basil-500 shadow-[0_16px_40px_-12px_rgb(31_157_99/0.6)]" : "bg-ink-100"
          }`}
        >
          {icon ?? (
            <motion.span
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3, type: "spring", stiffness: 400, damping: 18 }}
            >
              <LuCheck className="h-11 w-11 text-white" strokeWidth={3} />
            </motion.span>
          )}
        </motion.div>
      </div>
      <motion.h1
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="mt-7 font-display text-[1.75rem] font-bold tracking-tight text-ink-950"
      >
        {title}
      </motion.h1>
      {description && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="mt-2 text-[15px] text-ink-500"
        >
          {description}
        </motion.div>
      )}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55 }}
        className="mt-7"
      >
        {children}
      </motion.div>
    </motion.div>
  </div>
);

export default SuccessCard;
