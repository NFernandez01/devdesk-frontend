// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";

import LanguageSwitcher from "../src/components/ui/LanguageSwitcher";
import { AuthProvider } from "../src/features/auth/AuthContext";
import i18n from "../src/i18n";
import { getApiErrorMessage } from "../src/lib/errors";

const service = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  refreshSession: vi.fn(),
  logout: vi.fn(),
  updateProfile: vi.fn(),
  updatePreferences: vi.fn(),
}));
vi.mock("../src/features/auth/authService", () => service);

const baseUser = { id: "7", name: "Ana", email: "ana@example.com", role: "user", is_active: true };

afterEach(async () => {
  cleanup();
  vi.clearAllMocks();
  await i18n.changeLanguage("en");
  localStorage.clear();
});

function apiError(data: unknown) {
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
    status: 400, statusText: "Bad Request", headers: {}, config: { headers: new AxiosHeaders() }, data,
  });
}

it("translates API error codes, with their params", async () => {
  const tooLong = apiError({ message: "Title must not exceed 150 characters", code: "FIELD_TOO_LONG", params: { field: "title", max: 150 } });
  const taken = apiError({ message: "Email is already registered", code: "EMAIL_TAKEN" });
  const unknown = apiError({ message: "Something specific", code: "SOMETHING_NEW" });

  expect(getApiErrorMessage(tooLong)).toBe("Title can have up to 150 characters.");
  expect(getApiErrorMessage(unknown, "Fallback")).toBe("Something specific");

  await i18n.changeLanguage("es");
  expect(getApiErrorMessage(tooLong)).toBe("El título puede tener hasta 150 caracteres.");
  expect(getApiErrorMessage(taken)).toBe("Ese correo electrónico ya está registrado.");
  // Sin código conocido, en español no se muestra el texto en inglés.
  expect(getApiErrorMessage(unknown, "Respaldo")).toBe("Respaldo");
});

it("uses the language saved in the account when the session starts", async () => {
  service.refreshSession.mockResolvedValue({ success: true, message: "", data: { token: "t", user: { ...baseUser, locale: "es" } } });

  render(<AuthProvider><LanguageSwitcher /></AuthProvider>);

  await waitFor(() => expect(i18n.resolvedLanguage).toBe("es"));
  expect(service.updatePreferences).not.toHaveBeenCalled();
});

it("saves the current language when the account has none, and every later change", async () => {
  service.refreshSession.mockResolvedValue({ success: true, message: "", data: { token: "t", user: { ...baseUser, locale: null } } });
  service.updatePreferences.mockImplementation(async (locale: string) => ({ ...baseUser, locale }));
  const user = userEvent.setup();

  render(<AuthProvider><LanguageSwitcher /></AuthProvider>);

  await waitFor(() => expect(service.updatePreferences).toHaveBeenCalledWith("en"));

  await user.click(screen.getByRole("button", { name: "Español" }));

  await waitFor(() => expect(service.updatePreferences).toHaveBeenLastCalledWith("es"));
  expect(i18n.resolvedLanguage).toBe("es");
});

it("changes the language without saving it when nobody is signed in", async () => {
  service.refreshSession.mockRejectedValue(new Error("no session"));
  const user = userEvent.setup();

  render(<AuthProvider><LanguageSwitcher /></AuthProvider>);
  await user.click(screen.getByRole("button", { name: "Español" }));

  expect(i18n.resolvedLanguage).toBe("es");
  expect(service.updatePreferences).not.toHaveBeenCalled();
});
