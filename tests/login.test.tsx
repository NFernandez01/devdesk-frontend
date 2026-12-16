// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import LoginPage from "../src/features/auth/LoginPage";

const signIn = vi.fn();
vi.mock("../src/features/auth/useAuth", () => ({ useAuth: () => ({ signIn }) }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("signs in with entered credentials and opens the dashboard", async () => {
  signIn.mockResolvedValue(undefined);
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<h1>Dashboard</h1>} />
      </Routes>
    </MemoryRouter>,
  );
  await user.type(screen.getByLabelText("Email address"), "alex@example.com");
  await user.type(screen.getByLabelText("Password"), "examplepassword");
  await user.click(screen.getByRole("button", { name: "Sign in to workspace" }));
  await waitFor(() => expect(signIn).toHaveBeenCalledWith({ email: "alex@example.com", password: "examplepassword" }));
  expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeTruthy();
});
