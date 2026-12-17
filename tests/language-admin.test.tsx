// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import AuditLogPage from "../src/features/audit/AuditLogPage";
import UsersPage from "../src/features/users/UsersPage";
import i18n from "../src/i18n";

const services = vi.hoisted(() => ({
  getAuditLogs: vi.fn(),
  getUsers: vi.fn(),
  updateUserRole: vi.fn(),
  updateUserStatus: vi.fn(),
  createUser: vi.fn(),
}));
vi.mock("../src/features/audit/auditService", () => ({ getAuditLogs: services.getAuditLogs }));
vi.mock("../src/features/users/userService", () => ({
  getUsers: services.getUsers,
  updateUserRole: services.updateUserRole,
  updateUserStatus: services.updateUserStatus,
  createUser: services.createUser,
}));
vi.mock("../src/features/auth/useAuth", () => ({
  useAuth: () => ({ user: { id: "admin", role: "admin" } }),
}));

const pagination = { page: 1, limit: 10, totalItems: 1, totalPages: 1, hasNextPage: false, hasPreviousPage: false };

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
});

beforeEach(async () => {
  await i18n.changeLanguage("es");
});

afterEach(async () => {
  cleanup();
  vi.clearAllMocks();
  await i18n.changeLanguage("en");
  localStorage.clear();
});

it("describes audit entries in Spanish", async () => {
  services.getAuditLogs.mockResolvedValue({
    data: [{
      id: "1", actor_id: "1", actor_name: "Ana Admin", action: "sla.policy_update",
      target_type: "sla_policy", target_id: "high", target_label: null,
      details: { priority: "high", from: { firstResponseMinutes: 60, resolutionMinutes: 1440 }, to: { firstResponseMinutes: 120, resolutionMinutes: 2880 } },
      ip_address: null, user_agent: null, created_at: "2026-03-05T12:00:00Z",
    }],
    pagination,
  });

  render(
    <MemoryRouter>
      <AuditLogPage />
    </MemoryRouter>,
  );

  expect(await screen.findByText("Política de SLA cambiada")).toBeTruthy();
  expect(screen.getByText("Alta: primera respuesta 1 hora → 2 horas, resolución 1 día → 2 días")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Auditoría" })).toBeTruthy();
  expect(screen.getByText("Mostrando 1–1 de 1 registros")).toBeTruthy();
});

it("confirms a role change in Spanish", async () => {
  services.getUsers.mockResolvedValue({
    data: [{ id: "2", name: "Alex Morgan", email: "alex@example.com", role: "user", is_active: true, created_at: "2026-03-05T12:00:00Z" }],
    pagination,
    summary: { total: 1, admins: 0, technicians: 0, active: 1, inactive: 0 },
  });
  const user = userEvent.setup();

  render(
    <MemoryRouter>
      <UsersPage />
    </MemoryRouter>,
  );

  await user.selectOptions(await screen.findByRole("combobox", { name: "Cambiar el rol de Alex Morgan" }), "technician");

  const dialog = screen.getByRole("dialog", { name: "¿Cambiar el rol del usuario?" });
  expect(within(dialog).getByText("¿Seguro que querés cambiar el rol de Alex Morgan de Usuario a Técnico?")).toBeTruthy();
  expect(within(dialog).getByRole("button", { name: "Cancelar" })).toBeTruthy();
  expect(screen.getByText("Gestión de usuarios")).toBeTruthy();
});
