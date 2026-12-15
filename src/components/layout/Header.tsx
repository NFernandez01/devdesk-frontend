
import { Search, Menu } from "lucide-react";
import type { RefObject } from "react";
import { useLocation } from "react-router-dom";

import { useAuth } from "../../features/auth/useAuth";
import NotificationBell from "../../features/notifications/NotificationBell";
import { getInitials } from "../../lib/initials";

interface HeaderProps {
  onMenuClick: () => void;
  isMenuOpen: boolean;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
}

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/incidents": "Incidents",
  "/users": "Users",
  "/audit": "Audit log",
};

const pageDescriptions: Record<string, string> = {
  "/dashboard": "Overview of your support workspace",
  "/incidents": "Manage and monitor support incidents",
  "/users": "Manage your workspace users",
  "/audit": "Administrative actions history",
};

export default function Header({ onMenuClick, isMenuOpen, menuButtonRef }: HeaderProps) {
  const location = useLocation();
  const { user } = useAuth();
  const userName = user?.name ?? user?.email ?? "User";

  // Las subrutas (por ejemplo /incidents/42) usan el título de su sección.
  const section = `/${location.pathname.split("/")[1] ?? ""}`;
  const title = pageTitles[location.pathname] ?? pageTitles[section] ?? "DevDesk";
  const description =
    pageDescriptions[location.pathname] ?? pageDescriptions[section] ?? "IT Service Management";

  return (
    <header className="sticky top-0 z-20 flex h-20 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-8">
      <div className="flex items-center gap-3">
        <button
          ref={menuButtonRef}
          type="button"
          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isMenuOpen}
          aria-controls="workspace-sidebar"
          onClick={onMenuClick}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Menu size={22} />
        </button>

        <div>
          <h2 className="text-lg font-semibold text-slate-800">
            {title}
          </h2>
          <p className="hidden text-sm text-slate-500 sm:block">
            {description}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 md:gap-5">
        <div className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 lg:flex">
          <Search size={17} className="text-slate-400" />
          <span className="text-sm text-slate-400">Search...</span>
          <kbd className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-500">
            Ctrl K
          </kbd>
        </div>

        <NotificationBell />

        <div
          title={userName}
          aria-label={`Signed in as ${userName}`}
          role="img"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700"
        >
          {getInitials(userName)}
        </div>
      </div>
    </header>
  );
}
