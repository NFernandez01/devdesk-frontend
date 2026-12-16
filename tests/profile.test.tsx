// @vitest-environment jsdom
import { useRef } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, Link, Outlet, RouterProvider } from "react-router-dom";

import ProfilePage from "../src/features/auth/ProfilePage";

const updateProfile = vi.fn();
vi.mock("../src/features/auth/useAuth", () => ({
  useAuth: () => ({
    user: { id: "1", name: "Alex Morgan", email: "alex@example.com", role: "user", is_active: true },
    updateProfile,
  }),
}));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function Layout() {
  const unsaved = useRef(false);
  return <><Link to="/other">Leave profile</Link><Outlet context={unsaved} /></>;
}

function renderProfile() {
  const router = createMemoryRouter([
    { element: <Layout />, children: [
      { path: "/profile", element: <ProfilePage /> },
      { path: "/other", element: <h1>Other page</h1> },
    ] },
  ], { initialEntries: ["/profile"] });
  render(<RouterProvider router={router} />);
}

describe("profile", () => {
  it("saves personal information without requesting a password", async () => {
    updateProfile.mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderProfile();
    expect(screen.getByRole("button", { name: "Save details" }).hasAttribute("disabled")).toBe(true);
    await user.clear(screen.getByLabelText("Full name"));
    await user.type(screen.getByLabelText("Full name"), "Alex Updated");
    await user.click(screen.getByRole("button", { name: "Save details" }));
    await waitFor(() => expect(updateProfile).toHaveBeenCalledWith({
      name: "Alex Updated", email: "alex@example.com",
    }));
    expect(await screen.findByText("Your account details have been updated.")).toBeTruthy();
  });

  it("blocks navigation and browser unload until unsaved changes are discarded", async () => {
    const user = userEvent.setup();
    renderProfile();
    await user.type(screen.getByLabelText("Full name"), " Jr");
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);

    await user.click(screen.getByRole("link", { name: "Leave profile" }));
    expect(screen.getByRole("dialog", { name: "Discard unsaved changes?" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.getByDisplayValue("Alex Morgan Jr")).toBeTruthy();
    await user.click(screen.getByRole("link", { name: "Leave profile" }));
    await user.click(screen.getByRole("button", { name: "Discard and leave" }));
    expect(await screen.findByRole("heading", { name: "Other page" })).toBeTruthy();
  });
});
