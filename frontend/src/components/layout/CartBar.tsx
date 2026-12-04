import { AnimatePresence, motion } from "motion/react";
import { Link, useLocation } from "react-router-dom";
import { LuArrowRight, LuShoppingBag } from "react-icons/lu";
import { useAppData } from "../../context/AppContext";
import { formatINR } from "../../lib/format";
import type { IRestaurant } from "../../types";
import { useMobileNavVisible } from "./MobileNav";

/** Floating "view cart" pill shown while browsing with items in the cart. */
const CartBar = () => {
  const { cart, quauntity, subTotal } = useAppData();
  const { pathname } = useLocation();
  const navVisible = useMobileNavVisible();

  const browsing = pathname === "/" || pathname.startsWith("/restaurant/");
  const show = browsing && !!cart && cart.length > 0 && quauntity > 0;
  const restaurant = show ? (cart![0].restaurantId as IRestaurant) : null;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: "spring", stiffness: 340, damping: 30 }}
          className={`fixed inset-x-0 z-40 px-4 md:bottom-6 ${
            navVisible ? "bottom-[calc(4.6rem+env(safe-area-inset-bottom))]" : "bottom-4"
          }`}
        >
          <Link
            to="/cart"
            className="mx-auto flex max-w-xl items-center gap-3 rounded-full bg-ink-900 py-2 pl-2 pr-5 text-white shadow-float ring-1 ring-white/10 transition-transform hover:-translate-y-0.5"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-500">
              <LuShoppingBag className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold">
                {quauntity} item{quauntity > 1 ? "s" : ""} · {formatINR(subTotal)}
              </span>
              {restaurant?.name && (
                <span className="block truncate text-xs text-ink-300">from {restaurant.name}</span>
              )}
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold">
              View cart <LuArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CartBar;
