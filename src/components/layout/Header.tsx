
import { Menu } from "lucide-react";
import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

import { useAuth } from "../../features/auth/useAuth";
import NotificationBell from "../../features/notifications/NotificationBell";
import { getInitials } from "../../lib/initials";

interface HeaderProps {
  onMenuClick: () => void;
  isMenuOpen: boolean;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
}

// Secciones con título propio en el encabezado.
const sections = ["dashboard", "incidents", "queues", "users", "sla", "audit", "profile"] as const;
type Section = (typeof sections)[number];

function toSection(segment: string | undefined): Section | undefined {
  return sections.find((section) => section === segment);
}

export default function Header({ onMenuClick, isMenuOpen, menuButtonRef }: HeaderProps) {
  const location = useLocation();
  const { user } = useAuth();
  const { t } = useTranslation();
  const userName = user?.name ?? user?.email ?? t("common.user");

  // Las subrutas (por ejemplo /incidents/42) usan el título de su sección.
  const section = toSection(location.pathname.split("/")[1]);
  const title = section ? t(`header.titles.${section}`) : t("common.appName");
  const description = section ? t(`header.descriptions.${section}`) : t("common.tagline");

  return (
    <header className="sticky top-0 z-20 flex h-20 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-8">
      <div className="flex items-center gap-3">
        <button
          ref={menuButtonRef}
          type="button"
          aria-label={isMenuOpen ? t("nav.closeMenu") : t("nav.openMenu")}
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
        <NotificationBell />

        <div
          title={userName}
          aria-label={t("header.signedInAs", { name: userName })}
          role="img"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700"
        >
          {getInitials(userName)}
        </div>
      </div>
    </header>
  );
}
