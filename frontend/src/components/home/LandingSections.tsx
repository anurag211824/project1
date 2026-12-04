import type { ReactNode } from "react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import {
  LuArrowRight,
  LuArrowUpRight,
  LuBike,
  LuChefHat,
  LuCreditCard,
  LuMapPinned,
  LuSearch,
  LuTruck,
  LuWallet,
} from "react-icons/lu";
import { CATEGORIES, PHOTOS, unsplash } from "../../lib/media";
import { fadeUp, inView, stagger } from "../../lib/motion";
import { FREE_DELIVERY_THRESHOLD } from "../../lib/pricing";
import { formatINR } from "../../lib/format";
import { BRAND } from "../../lib/auth";
import { buttonClass } from "../ui/Button";

export const SectionHeading = ({
  eyebrow,
  title,
  description,
  action,
  center,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  center?: boolean;
}) => (
  <motion.div
    variants={stagger(0.08)}
    {...inView}
    className={`mb-8 flex flex-wrap items-end gap-4 sm:mb-10 ${center ? "justify-center text-center" : "justify-between"}`}
  >
    <div className={center ? "mx-auto max-w-2xl" : "max-w-2xl"}>
      {eyebrow && (
        <motion.p variants={fadeUp} className="text-xs font-bold uppercase tracking-[0.18em] text-brand-600">
          {eyebrow}
        </motion.p>
      )}
      <motion.h2
        variants={fadeUp}
        className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight text-ink-950 sm:text-[2.6rem]"
      >
        {title}
      </motion.h2>
      {description && (
        <motion.p variants={fadeUp} className="mt-3 text-[16px] leading-relaxed text-ink-500">
          {description}
        </motion.p>
      )}
    </div>
    {action && <motion.div variants={fadeUp}>{action}</motion.div>}
  </motion.div>
);

/* ------------------------------------------------------------------ */

export const CuisineMarquee = () => {
  const items = [...CATEGORIES, ...CATEGORIES];
  return (
    <div className="relative overflow-hidden border-y border-line bg-white py-4" aria-hidden>
      <div className="flex w-max animate-marquee gap-10 pr-10">
        {items.map((c, i) => (
          <span key={i} className="flex items-center gap-3 font-display text-lg font-semibold text-ink-300">
            <img src={unsplash(c.photo, 80)} alt="" className="h-8 w-8 rounded-full object-cover" />
            {c.label}
            <span className="text-brand-300">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */

export const Cravings = ({ onPick }: { onPick: (keyword: string) => void }) => (
  <section id="cravings" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8">
    <SectionHeading
      eyebrow="What are you craving?"
      title="Pick a mood, we'll find the kitchen"
      description="From slow-cooked biryani to late-night desserts, browse by the food you're in the mood for."
    />
    <motion.div
      variants={stagger(0.05)}
      {...inView}
      className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 md:grid-cols-5"
    >
      {CATEGORIES.map((c) => (
        <motion.button
          key={c.label}
          variants={fadeUp}
          type="button"
          onClick={() => onPick(c.keyword)}
          className="group relative w-36 shrink-0 snap-start overflow-hidden rounded-[1.75rem] bg-cream-200 text-left shadow-card sm:w-auto"
        >
          <img
            src={unsplash(c.photo, 500)}
            alt=""
            loading="lazy"
            className="aspect-[4/5] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          />
          <span className="absolute inset-0 bg-linear-to-t from-ink-950/75 via-ink-950/10 to-transparent" />
          <span className="absolute inset-x-0 bottom-0 flex items-center justify-between p-4">
            <span className="font-display text-lg font-semibold text-white">{c.label}</span>
            <span className="grid h-8 w-8 translate-y-1 place-items-center rounded-full bg-white/90 text-ink-900 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
              <LuArrowUpRight className="h-4 w-4" />
            </span>
          </span>
        </motion.button>
      ))}
    </motion.div>
  </section>
);

/* ------------------------------------------------------------------ */

const PLATES = [
  { name: "Dum biryani", note: "Slow-cooked, layered, fragrant", photo: PHOTOS.biryani, span: "md:col-span-2 md:row-span-2" },
  { name: "Wood-fired margherita", note: "Blistered crust, fresh basil", photo: PHOTOS.margherita, span: "" },
  { name: "Steamed momos", note: "With fiery red chutney", photo: PHOTOS.momos, span: "" },
  { name: "Crispy masala dosa", note: "Coconut chutney, sambar", photo: PHOTOS.dosa, span: "" },
  { name: "Smash burger", note: "Double patty, melted cheese", photo: PHOTOS.burger, span: "" },
];

export const SignaturePlates = () => (
  <section className="bg-cream-100 py-20">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Featured dishes"
        title="A taste of what's waiting"
        description="Comfort classics and modern favourites from kitchens on Savorly. Sign in to see live menus and prices near you."
      />
      <motion.div
        variants={stagger(0.07)}
        {...inView}
        className="grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[13rem] sm:gap-4 md:grid-cols-4"
      >
        {PLATES.map((p, i) => (
          <motion.figure
            key={p.name}
            variants={fadeUp}
            className={`group relative overflow-hidden rounded-[1.75rem] bg-cream-200 ${p.span} ${
              i === 0 ? "col-span-2 row-span-2" : ""
            }`}
          >
            <img
              src={unsplash(p.photo, i === 0 ? 1000 : 600)}
              alt={p.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-ink-950/80 to-transparent p-4 pt-12 sm:p-5">
              <p className={`font-display font-semibold text-white ${i === 0 ? "text-2xl" : "text-base sm:text-lg"}`}>
                {p.name}
              </p>
              <p className="text-xs text-white/75 sm:text-sm">{p.note}</p>
            </figcaption>
          </motion.figure>
        ))}
      </motion.div>
    </div>
  </section>
);

/* ------------------------------------------------------------------ */

export const PromoBanners = ({ onOrderNow }: { onOrderNow: () => void }) => (
  <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
    <motion.div variants={stagger(0.1)} {...inView} className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_1fr]">
      <motion.div
        variants={fadeUp}
        className="relative overflow-hidden rounded-4xl bg-brand-500 p-7 text-white sm:p-10"
      >
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand-400/60 blur-2xl" />
        <img
          src={unsplash(PHOTOS.burger, 600)}
          alt=""
          loading="lazy"
          className="absolute -bottom-10 -right-10 hidden h-64 w-64 rounded-full object-cover ring-8 ring-brand-400/50 sm:block"
        />
        <div className="relative max-w-sm">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider">
            <LuTruck className="h-3.5 w-3.5" /> Every order
          </span>
          <h3 className="mt-4 font-display text-3xl font-bold leading-tight sm:text-4xl">
            Free delivery on orders over {formatINR(FREE_DELIVERY_THRESHOLD)}
          </h3>
          <p className="mt-3 text-white/85">No codes, no catches. Fill your cart and the delivery fee disappears.</p>
          <button
            type="button"
            onClick={onOrderNow}
            className={buttonClass("secondary", "md", "mt-6 text-brand-700! ring-0!")}
          >
            Start an order <LuArrowRight className="h-4 w-4" />
          </button>
        </div>
      </motion.div>

      <div className="grid gap-4">
        <motion.div variants={fadeUp} className="relative overflow-hidden rounded-4xl bg-ink-950 p-7 text-white">
          <LuMapPinned className="h-8 w-8 text-brand-400" />
          <h3 className="mt-4 font-display text-2xl font-bold">Watch your rider, live</h3>
          <p className="mt-2 text-sm text-ink-300">
            Real-time order updates and a live map from the moment your food leaves the kitchen.
          </p>
        </motion.div>
        <motion.div variants={fadeUp} className="relative overflow-hidden rounded-4xl bg-basil-50 p-7 ring-1 ring-basil-100">
          <LuWallet className="h-8 w-8 text-basil-600" />
          <h3 className="mt-4 font-display text-2xl font-bold text-ink-950">Pay your way</h3>
          <p className="mt-2 text-sm text-ink-600">Checkout securely with Razorpay or Stripe.</p>
        </motion.div>
      </div>
    </motion.div>
  </section>
);

/* ------------------------------------------------------------------ */

const STEPS = [
  { Icon: LuSearch, title: "Discover", body: "Browse verified kitchens open near you, sorted by what's closest." },
  { Icon: LuCreditCard, title: "Order & pay", body: "Add your favourites, pick an address and pay securely in seconds." },
  { Icon: LuBike, title: "Track it live", body: "Follow every step, from the kitchen to your rider's route to your door." },
];

export const HowItWorks = () => (
  <section id="how" className="scroll-mt-24 bg-white py-20">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <SectionHeading center eyebrow="How it works" title="Three taps to dinner" />
      <motion.ol variants={stagger(0.12)} {...inView} className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {STEPS.map(({ Icon, title, body }, i) => (
          <motion.li
            key={title}
            variants={fadeUp}
            className="relative rounded-4xl bg-cream-50 p-7 ring-1 ring-line"
          >
            <span className="absolute right-6 top-5 font-display text-6xl font-bold text-cream-300">
              {i + 1}
            </span>
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-500 text-white shadow-brand">
              <Icon className="h-6 w-6" />
            </span>
            <h3 className="mt-6 font-display text-xl font-semibold text-ink-950">{title}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-500">{body}</p>
          </motion.li>
        ))}
      </motion.ol>
    </div>
  </section>
);

/* ------------------------------------------------------------------ */

export const PartnerSection = () => (
  <section id="partner" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8">
    <SectionHeading eyebrow="Partner with us" title={`Grow with ${BRAND.name}`} />
    <motion.div variants={stagger(0.1)} {...inView} className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {[
        {
          Icon: LuChefHat,
          title: "List your restaurant",
          body: "Reach hungry customers nearby, manage your menu and accept orders in real time.",
          to: "/login?mode=signup&role=seller",
          cta: "Become a partner",
          photo: PHOTOS.interior,
        },
        {
          Icon: LuBike,
          title: "Ride and earn",
          body: "Go online when it suits you, pick up nearby orders and get paid for every delivery.",
          to: "/login?mode=signup&role=rider",
          cta: "Join as a rider",
          photo: PHOTOS.coffee,
        },
      ].map(({ Icon, title, body, to, cta, photo }) => (
        <motion.div key={title} variants={fadeUp}>
          <Link
            to={to}
            className="group relative flex min-h-72 flex-col justify-end overflow-hidden rounded-4xl p-7 text-white sm:p-9"
          >
            <img
              src={unsplash(photo, 900)}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <span className="absolute inset-0 bg-linear-to-t from-ink-950/90 via-ink-950/50 to-ink-950/10" />
            <span className="relative">
              <Icon className="h-8 w-8 text-brand-300" />
              <span className="mt-4 block font-display text-2xl font-bold sm:text-3xl">{title}</span>
              <span className="mt-2 block max-w-md text-sm text-white/80 sm:text-[15px]">{body}</span>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold">
                {cta}
                <LuArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </span>
          </Link>
        </motion.div>
      ))}
    </motion.div>
  </section>
);

/* ------------------------------------------------------------------ */

export const FinalCta = ({ onOrderNow }: { onOrderNow: () => void }) => (
  <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <motion.div
      variants={fadeUp}
      {...inView}
      className="relative overflow-hidden rounded-[2.25rem] bg-ink-950 px-6 py-14 text-center sm:px-12 sm:py-20"
    >
      <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-brand-500/30 blur-3xl" />
      <div className="absolute -bottom-24 -right-10 h-72 w-72 rounded-full bg-saffron-500/20 blur-3xl" />
      <div className="relative">
        <h2 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">Hungry yet?</h2>
        <p className="mx-auto mt-4 max-w-md text-ink-300">
          Create a free account and your first order could be at your door before the episode ends.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onOrderNow} className={buttonClass("primary", "lg")}>
            Order now <LuArrowRight className="h-4 w-4" />
          </button>
          <Link to="/login" className={buttonClass("ghost", "lg", "text-white! hover:bg-white/10!")}>
            I have an account
          </Link>
        </div>
      </div>
    </motion.div>
  </section>
);
