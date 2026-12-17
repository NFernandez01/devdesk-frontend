// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import App from "../src/App";
import LoginPage from "../src/features/auth/LoginPage";
import IncidentTable from "../src/features/incidents/IncidentTable";
import i18n from "../src/i18n";
import { LANGUAGE_STORAGE_KEY } from "../src/i18n/languages";

vi.mock("../src/features/auth/useAuth", () => ({
  useAuth: () => ({
    user: { id: "1", name: "Alex Morgan", email: "alex@example.com", role: "technician", is_active: true },
    isAuthenticated: true,
    isInitializing: false,
    signIn: vi.fn(),
    updateProfile: vi.fn(),
    signOut: vi.fn(),
  }),
}));
vi.mock("../src/features/dashboard/DashboardPage", () => ({ default: () => <h1>Dashboard page</h1> }));
vi.mock("../src/features/notifications/NotificationBell", () => ({ default: () => null }));
vi.mock("../src/features/queues/useQueueCounts", () => ({ useQueueCounts: () => ({ counts: null }) }));

afterEach(async () => {
  cleanup();
  vi.unstubAllGlobals();
  await i18n.changeLanguage("en");
  localStorage.clear();
});

it("switches the workspace to Spanish from the account menu and remembers it", async () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  const user = userEvent.setup();
  render(<App />);
  expect(await screen.findByRole("heading", { name: "Dashboard page" })).toBeTruthy();

  await user.click(screen.getByRole("button", { name: /Alex Morgan/ }));
  const switcher = screen.getByRole("group", { name: "Language" });
  await user.click(within(switcher).getByRole("button", { name: "Español" }));

  expect(screen.getByRole("link", { name: "Incidentes" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Colas de trabajo" })).toBeTruthy();
  expect(screen.getByText("Técnico")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Panel" })).toBeTruthy();
  expect(within(screen.getByRole("group", { name: "Idioma" })).getByRole("button", { name: "Español" }).getAttribute("aria-pressed")).toBe("true");
  expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("es");
  expect(document.documentElement.lang).toBe("es");
});

it("lets visitors pick a language on the sign-in page", async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  );

  await user.click(screen.getByRole("button", { name: "Español" }));

  expect(screen.getByRole("heading", { name: "Hola de nuevo" })).toBeTruthy();
  expect(screen.getByLabelText("Correo electrónico")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Iniciar sesión" })).toBeTruthy();
});

it("shows incidents with Spanish labels and Argentine date format", async () => {
  await i18n.changeLanguage("es");
  render(
    <MemoryRouter>
      <IncidentTable
        showViewAll={false}
        incidents={[{
          id: "42", title: "VPN caída", description: "No conecta", status: "in_progress", priority: "critical",
          created_by: "1", created_by_name: "Alex", assigned_to: null,
          created_at: "2026-03-05T12:00:00Z", updated_at: "2026-03-05T12:00:00Z",
        }]}
      />
    </MemoryRouter>,
  );

  const card = within(screen.getByRole("list"));
  expect(screen.getByRole("heading", { name: "Incidentes recientes" })).toBeTruthy();
  expect(card.getByText("Crítica")).toBeTruthy();
  expect(card.getByText("En curso")).toBeTruthy();
  expect(card.getByText("Sin asignar")).toBeTruthy();
  expect(card.getByText("5/3/2026")).toBeTruthy();
  expect(screen.getByRole("columnheader", { name: "Asignado a" })).toBeTruthy();
});
