import { NavLink, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { LuHouse, LuReceiptText, LuShoppingBag, LuUserRound } from "react-icons/lu";
import { useAppData } from "../../context/AppContext";

const TABS = [
  { to: "/", label: "Home", Icon: LuHouse, end: true },
  { to: "/orders", label: "Orders", Icon: LuReceiptText, end: false },
  { to: "/cart", label: "Cart", Icon: LuShoppingBag, end: false },
  { to: "/account", label: "Account", Icon: LuUserRound, end: false },
];

/** Paths where a full-width action bar replaces the tab bar. */
const HIDDEN_ON = ["/login", "/select-role", "/checkout"];

export const useMobileNavVisible = () => {
  const { isAuth } = useAppData();
  const { pathname } = useLocation();
  return isAuth && !HIDDEN_ON.includes(pathname);
};

const MobileNav = () => {
  const { quauntity } = useAppData();
  const visible = useMobileNavVisible();
  if (!visible) return null;

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white/90 pb-safe backdrop-blur-xl md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4 px-2 pt-1.5">
        {TABS.map(({ to, label, Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className="relative flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold"
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="mobile-tab"
                      className="absolute inset-x-3 inset-y-0 rounded-2xl bg-brand-50"
                      transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    />
                  )}
                  <span className="relative">
                    <Icon className={`h-5.5 w-5.5 ${isActive ? "text-brand-600" : "text-ink-400"}`} />
                    {to === "/cart" && quauntity > 0 && (
                      <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">
                        {quauntity}
                      </span>
                    )}
                  </span>
                  <span className={`relative ${isActive ? "text-brand-700" : "text-ink-500"}`}>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default MobileNav;
