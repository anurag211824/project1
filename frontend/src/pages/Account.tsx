import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { startTransition, useState } from "react";
import {
  LuChevronRight,
  LuLogOut,
  LuMail,
  LuMapPin,
  LuPhone,
  LuReceiptText,
  LuShieldCheck,
  LuShoppingBag,
} from "react-icons/lu";
import { useAppData } from "../context/AppContext";
import { useLogout } from "../hooks/useLogout";
import { fadeUp, stagger } from "../lib/motion";
import { humanize, initials } from "../lib/format";
import { Page } from "../components/layout/Page";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import Badge from "../components/ui/Badge";

const Account = () => {
  const { user, quauntity } = useAppData();
  const navigate = useNavigate();
  const logout = useLogout();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const logoutHandler = () => {
    // React Router applies navigation inside a transition. Clearing the session in the same
    // transition commits both together, so this protected page never re-renders as
    // "logged out" and its guard can't redirect to /login instead of the landing page.
    navigate("/", { replace: true });
    startTransition(() => {
      logout({ message: "logout Success" });
    });
  };

  const links = [
    { to: "/orders", label: "Your orders", hint: "Track and reorder", Icon: LuReceiptText },
    { to: "/address", label: "Addresses", hint: "Manage delivery locations", Icon: LuMapPin },
    {
      to: "/cart",
      label: "Cart",
      hint: quauntity > 0 ? `${quauntity} item${quauntity > 1 ? "s" : ""} waiting` : "Nothing yet",
      Icon: LuShoppingBag,
    },
    ...(user?.role === "admin"
      ? [{ to: "/admin", label: "Admin dashboard", hint: "Verify restaurants and riders", Icon: LuShieldCheck }]
      : []),
  ];

  return (
    <Page width="sm">
      <motion.div variants={stagger(0.07)} initial="hidden" animate="show" className="space-y-5">
        <motion.section
          variants={fadeUp}
          className="relative overflow-hidden rounded-4xl bg-ink-950 p-6 text-white sm:p-7"
        >
          <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand-500/35 blur-2xl" />
          <div className="relative flex items-center gap-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-brand-500 font-display text-2xl font-bold ring-4 ring-white/10">
              {user?.image ? <img src={user.image} alt="" className="h-full w-full object-cover" /> : initials(user?.name)}
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-display text-2xl font-bold">{user?.name}</h1>
              {user?.role && (
                <Badge tone="white" className="mt-1 bg-white/15! text-white! ring-white/20!">
                  {humanize(user.role)}
                </Badge>
              )}
            </div>
          </div>
          <div className="relative mt-5 space-y-1.5 border-t border-white/10 pt-4 text-sm text-ink-300">
            <p className="flex items-center gap-2 truncate">
              <LuMail className="h-4 w-4 shrink-0" /> {user?.email}
            </p>
            {user?.phone && (
              <p className="flex items-center gap-2">
                <LuPhone className="h-4 w-4 shrink-0" /> {user.phone}
              </p>
            )}
          </div>
        </motion.section>

        <motion.nav
          variants={fadeUp}
          className="overflow-hidden rounded-[1.75rem] bg-white shadow-card ring-1 ring-line"
          aria-label="Account"
        >
          <ul className="divide-y divide-line">
            {links.map(({ to, label, hint, Icon }) => (
              <li key={to}>
                <Link to={to} className="group flex items-center gap-4 p-4 transition-colors hover:bg-cream-50 sm:p-5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink-900">{label}</span>
                    <span className="block text-sm text-ink-500">{hint}</span>
                  </span>
                  <LuChevronRight className="h-5 w-5 text-ink-300 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </motion.nav>

        <motion.button
          variants={fadeUp}
          type="button"
          onClick={() => setConfirmLogout(true)}
          className="flex w-full items-center gap-4 rounded-[1.75rem] bg-white p-4 text-left shadow-card ring-1 ring-line transition-colors hover:bg-red-50/50 sm:p-5"
        >
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-red-50 text-red-600">
            <LuLogOut className="h-5 w-5" />
          </span>
          <span className="font-semibold text-red-600">Logout</span>
        </motion.button>
      </motion.div>

      <ConfirmDialog
        open={confirmLogout}
        title="Log out?"
        description="You'll need to sign in again to order or track deliveries."
        confirmLabel="Log out"
        icon={<LuLogOut />}
        onConfirm={() => {
          setConfirmLogout(false);
          logoutHandler();
        }}
        onClose={() => setConfirmLogout(false)}
      />
    </Page>
  );
};

export default Account;
