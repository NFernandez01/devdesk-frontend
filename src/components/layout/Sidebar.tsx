
import {
  LayoutDashboard,
  Ticket,
  Users,
  ScrollText,
  Settings,
  Headset,
  LogOut,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import ConfirmDialog from "../ui/ConfirmDialog";
import { useAuth } from "../../features/auth/useAuth";

interface SidebarProps {
  onNavigate: () => void;
  onClose: () => void;
}

// adminOnly: solo se muestra a administradores (la API igual rechaza al resto).
const navigation = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard, adminOnly: false },
  { label: "Incidents", path: "/incidents", icon: Ticket, adminOnly: false },
  { label: "Users", path: "/users", icon: Users, adminOnly: true },
  { label: "Audit log", path: "/audit", icon: ScrollText, adminOnly: true },
];

export default function Sidebar({ onNavigate, onClose }: SidebarProps) {
  const [isSignOutOpen, setIsSignOutOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const signingOutRef = useRef(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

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
  const userInitials = userName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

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

        {navigation.filter((item) => !item.adminOnly || user?.role === "admin").map((item) => {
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
              {item.label}
            </NavLink>
          );
        })}

        <div className="!mt-10">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Preferences
          </p>

          <button
            type="button"
            onClick={onNavigate}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-400 transition hover:bg-slate-900 hover:text-white"
          >
            <Settings size={19} />
            Settings
          </button>
        </div>
      </nav>

      <div className="shrink-0 border-t border-slate-800 p-4">
        <div className="mb-4 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-700 font-semibold text-white">
            {userInitials}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">
              {userName}
            </p>
            <p className="text-xs text-slate-400">
              {user?.role ?? "User"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsSignOutOpen(true)}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-400 transition hover:bg-slate-900 hover:text-white"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </div>

      {isSignOutOpen && (
        <ConfirmDialog
          title="Sign out of DevDesk?"
          description="You'll need to sign in again to access your workspace."
          confirmLabel="Sign out"
          isLoading={isSigningOut}
          loadingLabel="Signing out..."
          icon={<LogOut size={22} />}
          variant="danger"
          onCancel={() => setIsSignOutOpen(false)}
          onConfirm={handleSignOut}
        />
      )}
    </aside>
  );
}
