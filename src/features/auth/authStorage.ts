
import type { User } from "../../types/user";

const LEGACY_TOKEN_KEY = "devdesk_token";
const USER_KEY = "devdesk_user";

// The access token exists only in memory.
let accessToken: string | null = null;

export function saveSession(token: string, user: User): void {
  accessToken = token;
  localStorage.setItem(USER_KEY, JSON.stringify(user));

  // Remove tokens saved by the previous implementation.
  localStorage.removeItem(LEGACY_TOKEN_KEY);
}

export function getToken(): string | null {
  return accessToken;
}

export function saveUser(user: User): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getUser(): User | null {
  const storedUser = localStorage.getItem(USER_KEY);

  if (!storedUser) {
    return null;
  }

  try {
    return JSON.parse(storedUser) as User;
  } catch {
    clearSession();
    return null;
  }
}

export function clearSession(): void {
  accessToken = null;

  localStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
