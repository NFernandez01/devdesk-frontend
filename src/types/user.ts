import type { Language } from "../i18n/languages";

export type UserRole = "user" | "admin" | "technician";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at?: string;
  /** Idioma elegido por el usuario; null si nunca eligió. */
  locale?: Language | null;
}
