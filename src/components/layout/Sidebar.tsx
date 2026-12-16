
import {
  LayoutDashboard,
  Ticket,
  Users,
  ScrollText,
  Headset,
  Inbox,
  Gauge,
  LogOut,
  UserRound,
  ChevronsUpDown,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import ConfirmDialog from "../ui/ConfirmDialog";
import { useAuth } from "../../features/auth/useAuth";
import { getInitials } from "../../lib/initials";
import { useQueueCounts } from "../../features/queues/useQueueCounts";
import type { UserRole } from "../../types/user";

interface SidebarProps {
  onNavigate: () => void;
  onClose: () => void;
  hasUnsavedChanges: RefObject<boolean>;
}

// roles: a quién se muestra (la API igual rechaza al resto). Sin roles, a todos.
const navigation: { label: string; path: string; icon: typeof Ticket; roles?: UserRole[] }[] = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Incidents", path: "/incidents", icon: Ticket },
  { label: "Work queues", path: "/queues", icon: Inbox, roles: ["admin", "technician"] },
  { label: "Users", path: "/users", icon: Users, roles: ["admin"] },
  { label: "SLA policies", path: "/sla", icon: Gauge, roles: ["admin"] },
  { label: "Audit log", path: "/audit", icon: ScrollText, roles: ["admin"] },
];

export default function Sidebar({ onNavigate, onClose, hasUnsavedChanges }: SidebarProps) {
  const [isSignOutOpen, setIsSignOutOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const signingOutRef = useRef(false);
  const restoreAccountFocusRef = useRef(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  // Incidentes vencidos: se marcan en "Work queues" como alerta.
  const { counts } = useQueueCounts();
  const overdue = counts?.overdue ?? 0;

  useEffect(() => {
    if (!isSignOutOpen && restoreAccountFocusRef.current) {
      restoreAccountFocusRef.current = false;
      accountButtonRef.current?.focus();
    }
  }, [isSignOutOpen]);

  useEffect(() => {
    if (!isAccountOpen) return;

    function closeOutside(event: Event) {
      if (event.target instanceof Node && !accountRef.current?.contains(event.target)) {
        setIsAccountOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setIsAccountOpen(false);
        accountButtonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isAccountOpen]);

  async function handleSignOut() {
    if (signingOutRef.current) return;
    signingOutRef.current = true;
    setIsSigningOut(true);

    try {
      await signOut();
    } catch (error) {
      console.error("Unable to sign out from the server:", error);
    } finally {
      navigate("/login", { replace: true });
    }
  }

  const userName = user?.name ?? user?.email ?? "User";
  const userInitials = getInitials(userName);

  return (
    <aside className="flex h-full w-64 flex-col overflow-y-auto bg-slate-950 text-slate-300">
      <div className="flex h-20 shrink-0 items-center gap-3 border-b border-slate-800 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600">
          <Headset size={22} className="text-white" />
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold text-white">DevDesk</h1>
          <p className="text-xs text-slate-400">IT Service Management</p>
        </div>

        <button
          type="button"
          data-sidebar-close
          aria-label="Close navigation menu"
          onClick={onClose}
          className="-mr-2 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 md:hidden"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="flex-1 space-y-2 px-4 py-8">
        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Workspace
        </p>

        {navigation.filter((item) => !item.roles || (user?.role !== undefined && item.roles.includes(user.role))).map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-400 hover:bg-slate-900 hover:text-white"
                }`
              }
            >
              <Icon size={19} />
              <span className="flex-1">{item.label}</span>
              {item.path === "/queues" && overdue > 0 && (
                <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-semibold text-white">
                  {overdue > 99 ? "99+" : overdue}
                  <span className="sr-only"> overdue</span>
                </span>
              )}
            </NavLink>
          );
        })}

      </nav>

      <div ref={accountRef} className="relative shrink-0 border-t border-slate-800 p-4">
        <button
          ref={accountButtonRef}
          type="button"
          aria-expanded={isAccountOpen}
          aria-controls={isAccountOpen ? "account-options" : undefined}
          onClick={() => setIsAccountOpen((open) => !open)}
          className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-700 font-semibold text-white">
            {userInitials}
          </span>

          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-white">
              {userName}
            </span>
            <span className="block text-xs text-slate-400">
              {user?.role ?? ""}
            </span>
          </span>
          <ChevronsUpDown size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
        </button>

        {isAccountOpen && (
          <div
            id="account-options"
            role="group"
            aria-label="Account options"
            className="absolute bottom-full left-4 right-4 z-10 mb-2 rounded-xl border border-slate-700 bg-slate-900 p-1.5 shadow-xl"
          >
            <NavLink
              to="/profile"
              onClick={() => {
                setIsAccountOpen(false);
                onNavigate();
              }}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-blue-400"
            >
              <UserRound size={18} aria-hidden="true" />
              Edit profile
            </NavLink>
            <button
              type="button"
              onClick={() => {
                setIsAccountOpen(false);
                setIsSignOutOpen(true);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-blue-400"
            >
              <LogOut size={18} aria-hidden="true" />
              Sign out
            </button>
          </div>
        )}
      </div>

      {isSignOutOpen && (
        <ConfirmDialog
          title="Sign out of DevDesk?"
          description={hasUnsavedChanges.current
            ? "Your unsaved profile changes will be lost. You'll need to sign in again to access your workspace."
            : "You'll need to sign in again to access your workspace."}
          confirmLabel="Sign out"
          isLoading={isSigningOut}
          loadingLabel="Signing out..."
          icon={<LogOut size={22} />}
          variant="danger"
          onCancel={() => {
            restoreAccountFocusRef.current = true;
            setIsSignOutOpen(false);
          }}
          onConfirm={handleSignOut}
        />
      )}
    </aside>
  );
}
