import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  LuArrowRight,
  LuBike,
  LuCreditCard,
  LuMapPin,
  LuSearch,
  LuShieldCheck,
  LuTruck,
} from "react-icons/lu";
import { PHOTOS, unsplash } from "../../lib/media";
import { EASE_OUT } from "../../lib/motion";
import { FREE_DELIVERY_THRESHOLD } from "../../lib/pricing";
import { formatINR } from "../../lib/format";
import Button from "../ui/Button";

const ROTATING = ["crave", "love", "savour", "remember"];

const RotatingWord = () => {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % ROTATING.length), 2400);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="relative inline-grid overflow-hidden pb-1 align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={ROTATING[index]}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ duration: 0.55, ease: EASE_OUT }}
          className="col-start-1 row-start-1 bg-linear-to-r from-brand-500 via-brand-400 to-saffron-500 bg-clip-text text-transparent"
        >
          {ROTATING[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

const words = (text: string, delay = 0) =>
  text.split(" ").map((w, i) => (
    <span key={i} className="inline-block overflow-hidden pb-1 align-bottom">
      <motion.span
        className="inline-block"
        initial={{ y: "110%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.7, ease: EASE_OUT, delay: delay + i * 0.07 }}
      >
        {w}&nbsp;
      </motion.span>
    </span>
  ));

interface HeroProps {
  city?: string;
  onSearch: (query: string) => void;
  onOrderNow: () => void;
}

const Hero = ({ city, onSearch, onOrderNow }: HeroProps) => {
  const [query, setQuery] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(query.trim());
  };

  const knownCity = city && !/fetch|fail|location/i.test(city) ? city : null;

  return (
    <section className="relative overflow-hidden">
      {/* warm ambient glow */}
      <div className="pointer-events-none absolute -right-40 -top-40 h-[36rem] w-[36rem] rounded-full bg-brand-200/50 blur-3xl" />
      <div className="pointer-events-none absolute -left-32 top-40 h-80 w-80 rounded-full bg-saffron-100/70 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-6 sm:px-6 md:pt-10 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:px-8 lg:pb-24">
        <div>
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-4 text-[13px] font-semibold text-ink-700 shadow-card ring-1 ring-line"
          >
            <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-500 text-white">
              <LuMapPin className="h-3.5 w-3.5" />
            </span>
            {knownCity ? `Now delivering around ${knownCity}` : "Fresh from kitchens near you"}
          </motion.span>

          <h1 className="mt-6 font-display text-[2.6rem] font-bold leading-[1.02] tracking-tight text-ink-950 sm:text-6xl lg:text-[4.4rem]">
            {words("Food you'll", 0.1)}
            <br className="hidden sm:block" />
            <RotatingWord />
            <span className="inline-block overflow-hidden pb-1 align-bottom">
              <motion.span
                className="inline-block"
                initial={{ y: "110%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.35 }}
              >
                ,
              </motion.span>
            </span>
            <br />
            {words("delivered warm.", 0.45)}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
            className="mt-6 max-w-lg text-[17px] leading-relaxed text-ink-500"
          >
            Discover the best kitchens around you, order in a few taps and follow your rider live, all the way to
            your door.
          </motion.p>

          <motion.form
            onSubmit={submit}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.82 }}
            className="mt-8 flex max-w-xl items-center gap-2 rounded-full bg-white p-2 shadow-lift ring-1 ring-line"
            role="search"
          >
            <LuSearch className="ml-3 h-5 w-5 shrink-0 text-ink-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search restaurants or cuisines"
              aria-label="Search restaurants or cuisines"
              className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-ink-900 placeholder:text-ink-400 focus:outline-none"
            />
            <Button type="submit" size="md" className="shrink-0 px-5 sm:px-6">
              <span className="hidden sm:inline">Find food</span>
              <LuArrowRight className="h-4 w-4 sm:hidden" />
            </Button>
          </motion.form>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.95 }}
            className="mt-6 flex flex-wrap items-center gap-3"
          >
            <Button size="lg" onClick={onOrderNow} icon={<LuBike className="h-5 w-5" />}>
              Order now
            </Button>
            <a
              href="#cravings"
              className="inline-flex h-13 items-center gap-2 rounded-full px-5 text-[15px] font-semibold text-ink-800 transition-colors hover:bg-white"
            >
              Explore food <LuArrowRight className="h-4 w-4" />
            </a>
          </motion.div>

          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 1.1 }}
            className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-[13px] font-semibold text-ink-600"
          >
            <li className="inline-flex items-center gap-2">
              <LuTruck className="h-4.5 w-4.5 text-brand-500" /> Free delivery over {formatINR(FREE_DELIVERY_THRESHOLD)}
            </li>
            <li className="inline-flex items-center gap-2">
              <LuShieldCheck className="h-4.5 w-4.5 text-basil-500" /> Verified kitchens
            </li>
            <li className="inline-flex items-center gap-2">
              <LuCreditCard className="h-4.5 w-4.5 text-saffron-500" /> Secure payments
            </li>
          </motion.ul>
        </div>

        {/* Visual collage */}
        <div className="relative mx-auto aspect-square w-full max-w-[34rem] lg:max-w-none">
          <motion.div
            initial={{ opacity: 0, scale: 0.92, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 1, ease: EASE_OUT, delay: 0.15 }}
            className="absolute inset-[8%] overflow-hidden rounded-full bg-cream-200 shadow-lift ring-8 ring-white"
          >
            <img
              src={unsplash(PHOTOS.bowl, 1000, 80)}
              alt="A colourful bowl of fresh food"
              className="h-full w-full object-cover"
              fetchPriority="high"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30, y: -10 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.6 }}
            className="absolute right-0 top-[4%] w-[30%]"
          >
            <div className="animate-float overflow-hidden rounded-[1.75rem] shadow-lift ring-4 ring-white">
              <img src={unsplash(PHOTOS.pizza, 400)} alt="" className="aspect-square w-full object-cover" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.75 }}
            className="absolute bottom-[6%] left-0 w-[27%]"
          >
            <div className="animate-float overflow-hidden rounded-[1.75rem] shadow-lift ring-4 ring-white [animation-delay:-3s]">
              <img src={unsplash(PHOTOS.biryani, 400)} alt="" className="aspect-square w-full object-cover" />
            </div>
          </motion.div>

          {/* live tracking chip */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE_OUT, delay: 1 }}
            className="absolute bottom-[14%] right-[2%] flex items-center gap-3 rounded-2xl bg-white/95 p-3 pr-4 shadow-float ring-1 ring-line backdrop-blur sm:bottom-[16%]"
          >
            <span className="relative grid h-10 w-10 place-items-center rounded-xl bg-brand-500 text-white">
              <span className="absolute inset-0 animate-pulse-ring rounded-xl bg-brand-400" />
              <LuBike className="relative h-5 w-5" />
            </span>
            <span className="leading-tight">
              <span className="block text-[13px] font-bold text-ink-900">Rider on the way</span>
              <span className="block text-xs text-ink-500">Tracked live on the map</span>
            </span>
          </motion.div>

          {/* free delivery chip */}
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE_OUT, delay: 1.15 }}
            className="absolute left-[2%] top-[12%] rounded-2xl bg-ink-950 px-4 py-3 text-white shadow-float"
          >
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-400">Free delivery</span>
            <span className="block font-display text-lg font-bold">
              over {formatINR(FREE_DELIVERY_THRESHOLD)}
            </span>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
