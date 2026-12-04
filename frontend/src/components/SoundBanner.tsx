import { motion } from "motion/react";
import { LuBellRing } from "react-icons/lu";
import Button from "./ui/Button";

/** Browsers block autoplay; a tap unlocks the new-order sound. */
const SoundBanner = ({ onEnable }: { onEnable: () => void }) => (
  <motion.div
    initial={{ opacity: 0, y: -8 }}
    animate={{ opacity: 1, y: 0 }}
    className="flex flex-col gap-3 rounded-3xl bg-ink-950 p-4 text-white sm:flex-row sm:items-center sm:justify-between sm:p-5"
  >
    <div className="flex items-center gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-saffron-400 text-ink-950">
        <LuBellRing className="h-5 w-5" />
      </span>
      <div>
        <p className="font-semibold">Enable Sound Notification</p>
        <p className="text-sm text-ink-300">Get Notified when new orders arrive</p>
      </div>
    </div>
    <Button variant="secondary" size="sm" onClick={onEnable} className="self-start sm:self-auto">
      Enable sound
    </Button>
  </motion.div>
);

export default SoundBanner;
