// @vitest-environment jsdom
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import UsersPage from "../src/features/users/UsersPage";

const services = vi.hoisted(() => ({
  getUsers: vi.fn(),
  updateUserRole: vi.fn(),
  updateUserStatus: vi.fn(),
  createUser: vi.fn(),
}));
vi.mock("../src/features/users/userService", () => services);
vi.mock("../src/features/auth/useAuth", () => ({
  useAuth: () => ({ user: { id: "admin", role: "admin" } }),
}));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("changes roles and account access only after confirmation", async () => {
  let member = { id: "2", name: "Alex Morgan", email: "alex@example.com", role: "user", is_active: true };
  services.getUsers.mockImplementation(async () => ({
    data: [member],
    pagination: { page: 1, limit: 10, totalItems: 1, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
    summary: { total: 1, admins: 0, technicians: 0, active: 1, inactive: 0 },
  }));
  services.updateUserRole.mockImplementation(async (_id, role) => {
    member = { ...member, role };
    return member;
  });
  services.updateUserStatus.mockImplementation(async (_id, isActive) => {
    member = { ...member, is_active: isActive };
    return member;
  });
  const user = userEvent.setup();
  render(<MemoryRouter><UsersPage /></MemoryRouter>);
  const role = await screen.findByRole("combobox", { name: "Change role for Alex Morgan" });
  await user.selectOptions(role, "technician");
  let dialog = screen.getByRole("dialog", { name: "Change user role?" });
  expect(services.updateUserRole).not.toHaveBeenCalled();
  await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
  expect((role as HTMLSelectElement).value).toBe("user");
  await user.selectOptions(role, "technician");
  dialog = screen.getByRole("dialog", { name: "Change user role?" });
  await user.click(within(dialog).getByRole("button", { name: "Change role" }));
  await waitFor(() => expect(services.updateUserRole).toHaveBeenCalledWith("2", "technician"));

  await user.click(await screen.findByRole("button", { name: "Deactivate" }));
  dialog = screen.getByRole("dialog", { name: "Deactivate account?" });
  expect(services.updateUserStatus).not.toHaveBeenCalled();
  await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
  await user.click(screen.getByRole("button", { name: "Deactivate" }));
  dialog = screen.getByRole("dialog", { name: "Deactivate account?" });
  await user.click(within(dialog).getByRole("button", { name: "Deactivate" }));
  await waitFor(() => expect(services.updateUserStatus).toHaveBeenCalledWith("2", false));
  await user.click(await screen.findByRole("button", { name: "Reactivate" }));
  dialog = screen.getByRole("dialog", { name: "Reactivate account?" });
  expect(services.updateUserStatus).toHaveBeenCalledTimes(1);
  await user.click(within(dialog).getByRole("button", { name: "Reactivate" }));
  await waitFor(() => expect(services.updateUserStatus).toHaveBeenCalledWith("2", true));
});
