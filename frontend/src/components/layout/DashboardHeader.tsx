import type { ReactNode } from "react";
import { LuLogOut } from "react-icons/lu";
import Logo from "../ui/Logo";
import { initials } from "../../lib/format";
import type { User } from "../../types";

interface DashboardHeaderProps {
  user: User | null;
  roleLabel: string;
  onLogout?: () => void;
  children?: ReactNode;
}

/**
 * Header for the seller and rider apps. These render outside the router,
 * so this component must not use router hooks or <Link>.
 */
const DashboardHeader = ({ user, roleLabel, onLogout, children }: DashboardHeaderProps) => (
  <header className="sticky top-0 z-40 border-b border-line/80 bg-cream-50/85 backdrop-blur-xl">
    <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
      <Logo />
      <span className="hidden rounded-full bg-ink-900 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white sm:inline">
        {roleLabel}
      </span>
      <div className="ml-auto flex items-center gap-2">
        {children}
        <div className="hidden text-right leading-tight sm:block">
          <p className="text-sm font-semibold text-ink-900">{user?.name}</p>
          <p className="text-xs text-ink-400">{user?.email}</p>
        </div>
        <div className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-brand-500 text-sm font-bold text-white ring-2 ring-white">
          {user?.image ? <img src={user.image} alt="" className="h-full w-full object-cover" /> : initials(user?.name)}
        </div>
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            aria-label="Log out"
            className="grid h-10 w-10 place-items-center rounded-full text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900"
          >
            <LuLogOut className="h-4.5 w-4.5" />
          </button>
        )}
      </div>
    </div>
  </header>
);

export default DashboardHeader;
