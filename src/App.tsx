import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { createBrowserRouter, createRoutesFromElements, Navigate, Outlet, Route, RouterProvider } from "react-router-dom";

import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";

import DashboardPage from "./features/dashboard/DashboardPage";
import IncidentsPage from "./features/incidents/IncidentsPage";
import IncidentDetailPage from "./features/incidents/IncidentDetailPage";
import UsersPage from "./features/users/UsersPage";
import AuditLogPage from "./features/audit/AuditLogPage";
import QueuesPage from "./features/queues/QueuesPage";
import SlaPoliciesPage from "./features/sla/SlaPoliciesPage";
import StaffRoute from "./features/auth/StaffRoute";
import AdminRoute from "./features/auth/AdminRoute";
import ProfilePage from "./features/auth/ProfilePage";

import LoginPage from "./features/auth/LoginPage";
import RegisterPage from "./features/auth/RegisterPage";
import ProtectedRoute from "./features/auth/ProtectedRoute";
import PublicRoute from "./features/auth/PublicRoute";

function AppLayout() {
  const { t } = useTranslation();
  const [isDesktop, setIsDesktop] = useState(
    () => window.matchMedia("(min-width: 48rem)").matches,
  );
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const hasUnsavedProfileChanges = useRef(false);
  const isSidebarOpen = isDesktop ? isDesktopSidebarOpen : isMobileSidebarOpen;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 48rem)");

    function handleChange(event: MediaQueryListEvent) {
      setIsDesktop(event.matches);
      setIsMobileSidebarOpen(false);
    }

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    if (isDesktop || !isMobileSidebarOpen) return;

    sidebarRef.current?.querySelector<HTMLButtonElement>("[data-sidebar-close]")?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        !(event.target instanceof Element && event.target.closest("dialog"))
      ) {
        setIsMobileSidebarOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDesktop, isMobileSidebarOpen]);

  function closeSidebar() {
    setIsMobileSidebarOpen(false);
    if (!isDesktop && isMobileSidebarOpen) menuButtonRef.current?.focus();
  }

  function toggleSidebar() {
    if (isDesktop) {
      setIsDesktopSidebarOpen((open) => !open);
    } else {
      setIsMobileSidebarOpen((open) => !open);
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {isMobileSidebarOpen && !isDesktop && (
        <button
          type="button"
          aria-label={t("nav.closeMenu")}
          onClick={closeSidebar}
          className="fixed inset-0 z-30 bg-slate-950/50 md:hidden"
        />
      )}

      <div
        ref={sidebarRef}
        id="workspace-sidebar"
        inert={!isSidebarOpen}
        className={`fixed inset-y-0 left-0 z-40 h-dvh w-64 transition-transform duration-300 motion-reduce:transition-none md:sticky md:top-0 md:shrink-0 md:overflow-hidden md:translate-x-0 md:transition-[width] ${
          isSidebarOpen
            ? "translate-x-0 md:w-64"
            : "-translate-x-full md:w-0"
        }`}
      >
        <Sidebar onNavigate={closeSidebar} onClose={closeSidebar} hasUnsavedChanges={hasUnsavedProfileChanges} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onMenuClick={toggleSidebar}
          isMenuOpen={isSidebarOpen}
          menuButtonRef={menuButtonRef}
        />

        <main className="flex-1 p-4 md:p-8">
          <Outlet context={hasUnsavedProfileChanges} />
        </main>
      </div>
    </div>
  );
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/incidents" element={<IncidentsPage />} />
          <Route path="/incidents/:id" element={<IncidentDetailPage />} />
          <Route element={<StaffRoute />}>
            <Route path="/queues" element={<QueuesPage />} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/users" element={<UsersPage />} />
            <Route path="/audit" element={<AuditLogPage />} />
            <Route path="/sla" element={<SlaPoliciesPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </>,
  ),
);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
