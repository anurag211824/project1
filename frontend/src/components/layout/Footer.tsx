import { Link } from "react-router-dom";
import { LuCreditCard, LuMapPinned, LuShieldCheck } from "react-icons/lu";
import Logo from "../ui/Logo";
import { BRAND } from "../../lib/auth";

const Footer = () => (
  <footer className="mt-20 bg-ink-950 text-ink-300">
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo light />
          <p className="mt-4 text-sm leading-relaxed text-ink-400">
            {BRAND.tagline}. Discover kitchens around you, order in a few taps and follow your rider live
            on the map.
          </p>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-ink-500">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/" className="hover:text-white">
                Restaurants near you
              </Link>
            </li>
            <li>
              <Link to="/orders" className="hover:text-white">
                Track an order
              </Link>
            </li>
            <li>
              <Link to="/login?mode=signup" className="hover:text-white">
                Create an account
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-ink-500">Partner with us</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/login?mode=signup&role=seller" className="hover:text-white">
                List your restaurant
              </Link>
            </li>
            <li>
              <Link to="/login?mode=signup&role=rider" className="hover:text-white">
                Ride with {BRAND.name}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs text-ink-500 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} {BRAND.name}. Made with appetite.
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <span className="inline-flex items-center gap-1.5">
            <LuShieldCheck className="h-3.5 w-3.5" /> Verified kitchens
          </span>
          <span className="inline-flex items-center gap-1.5">
            <LuCreditCard className="h-3.5 w-3.5" /> Razorpay & Stripe
          </span>
          <span className="inline-flex items-center gap-1.5">
            <LuMapPinned className="h-3.5 w-3.5" /> Live tracking
          </span>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
