import type { ReactNode } from "react";
import { motion } from "motion/react";
import { fadeUp } from "../../lib/motion";

interface StatTileProps {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  note?: ReactNode;
}

/** Single headline number. Sentence-case label, proportional figures, no invented deltas. */
const StatTile = ({ label, value, icon, note }: StatTileProps) => (
  <motion.div variants={fadeUp} className="rounded-3xl bg-white p-4 shadow-card ring-1 ring-line sm:p-5">
    <div className="flex items-center justify-between gap-2">
      <p className="text-[13px] font-medium text-ink-500">{label}</p>
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-cream-100 text-ink-500">{icon}</span>
    </div>
    <p className="mt-2 font-sans text-2xl font-semibold text-ink-950 sm:text-[1.7rem]">{value}</p>
    {note && <p className="mt-1 text-xs text-ink-400">{note}</p>}
  </motion.div>
);

export default StatTile;
