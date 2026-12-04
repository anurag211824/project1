import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { LuMapPin, LuShieldCheck, LuShoppingBag } from "react-icons/lu";
import { useAppData } from "../context/AppContext";
import Logo from "./ui/Logo";
import { buttonClass } from "./ui/Button";
import { initials } from "../lib/format";

const navLink = ({ isActive }: { isActive: boolean }) =>
  `relative rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
    isActive ? "text-ink-900" : "text-ink-500 hover:text-ink-900"
  }`;

const Navbar = () => {
  const { isAuth, user, city, loadingLocation, quauntity } = useAppData();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The auth screen has its own full-bleed layout.
  if (pathname === "/login" || pathname === "/select-role") return null;

  const isGuestLanding = !isAuth && pathname === "/";

  return (
    <header
      className={`sticky top-0 z-50 transition-[background-color,box-shadow,border-color] duration-300 ${
        scrolled
          ? "border-b border-line/80 bg-cream-50/85 shadow-[0_8px_30px_-20px_rgb(30_22_28/0.35)] backdrop-blur-xl"
          : "border-b border-transparent bg-cream-50/0"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 md:h-18 lg:px-8">
        <Link to="/" aria-label="Savorly home" className="shrink-0">
          <Logo />
        </Link>

        {isAuth && (
          <div
            className="ml-1 hidden min-w-0 items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm shadow-card ring-1 ring-line sm:flex"
            title={city}
          >
            <LuMapPin className="h-4 w-4 shrink-0 text-brand-500" />
            <span className="truncate font-semibold text-ink-800 sm:max-w-40 lg:max-w-56">
              {loadingLocation ? "Locating…" : city}
            </span>
          </div>
        )}

        {isGuestLanding && (
          <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Sections">
            <a href="#cravings" className={navLink({ isActive: false })}>
              Cuisines
            </a>
            <a href="#how" className={navLink({ isActive: false })}>
              How it works
            </a>
            <a href="#partner" className={navLink({ isActive: false })}>
              Partner with us
            </a>
          </nav>
        )}

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {isAuth ? (
            <>
              <nav className="mr-1 hidden items-center md:flex" aria-label="Primary">
                <NavLink to="/" end className={navLink}>
                  Home
                </NavLink>
                <NavLink to="/orders" className={navLink}>
                  Orders
                </NavLink>
                {user?.role === "admin" && (
                  <NavLink to="/admin" className={navLink}>
                    <span className="inline-flex items-center gap-1.5">
                      <LuShieldCheck className="h-4 w-4 text-brand-500" /> Admin
                    </span>
                  </NavLink>
                )}
              </nav>

              <Link
                to="/cart"
                aria-label={`Cart, ${quauntity || 0} items`}
                className="relative grid h-11 w-11 place-items-center rounded-full bg-white text-ink-800 shadow-card ring-1 ring-line transition-transform hover:-translate-y-0.5"
              >
                <LuShoppingBag className="h-5 w-5" />
                <AnimatePresence>
                  {quauntity > 0 && (
                    <motion.span
                      key={quauntity}
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.4, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 500, damping: 22 }}
                      className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[11px] font-bold text-white ring-2 ring-cream-50"
                    >
                      {quauntity}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>

              <Link
                to="/account"
                aria-label="Your account"
                className="hidden h-11 w-11 place-items-center rounded-full bg-ink-900 text-sm font-bold text-white ring-2 ring-white transition-transform hover:-translate-y-0.5 md:grid"
              >
                {user?.image ? (
                  <img src={user.image} alt="" className="h-full w-full rounded-full object-cover" />
                ) : (
                  initials(user?.name)
                )}
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className={buttonClass("ghost", "sm", "h-10 px-4")}>
                Log in
              </Link>
              <Link
                to="/login?mode=signup"
                className={buttonClass("primary", "sm", "h-10 px-5")}
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
