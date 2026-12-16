// @vitest-environment jsdom
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import App from "../src/App";

vi.mock("../src/features/auth/useAuth", () => ({
  useAuth: () => ({
    user: { id: "1", name: "Alex Morgan", email: "alex@example.com", role: "user", is_active: true },
    isAuthenticated: true,
    isInitializing: false,
    updateProfile: vi.fn(),
    signOut: vi.fn(),
  }),
}));
vi.mock("../src/features/dashboard/DashboardPage", () => ({ default: () => <h1>Dashboard page</h1> }));
vi.mock("../src/features/notifications/NotificationBell", () => ({ default: () => null }));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("opens the profile from the sidebar account link", async () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  const user = userEvent.setup();
  render(<App />);
  expect(await screen.findByRole("heading", { name: "Dashboard page" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Settings" })).toBeNull();
  await user.click(screen.getByRole("link", { name: /Alex Morgan/ }));
  expect(await screen.findByRole("heading", { name: "Personal information" })).toBeTruthy();
  expect(screen.getByText("Manage your account and security")).toBeTruthy();
  await user.type(screen.getByLabelText("Full name"), " Jr");
  await user.click(screen.getByRole("button", { name: "Sign out" }));
  const dialog = screen.getByRole("dialog", { name: "Sign out of DevDesk?" });
  expect(within(dialog).getByText(/unsaved profile changes will be lost/i)).toBeTruthy();
  await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
});
