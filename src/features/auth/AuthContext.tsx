
import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import i18n from "../../i18n";
import { toLanguage, type Language } from "../../i18n/languages";
import {
  login,
  register,
  refreshSession,
  logout,
  updatePreferences,
  updateProfile as updateProfileRequest,
} from "./authService";

import { AuthContext } from "./auth-context";
import {
  clearSession,
  saveSession,
  saveUser,
} from "./authStorage";

import type {
  LoginCredentials,
  RegisterData,
  ProfileData,
} from "../../types/auth";

import type { User } from "../../types/user";

interface AuthProviderProps {
  children: ReactNode;
}

function currentLanguage(): Language {
  return toLanguage(i18n.resolvedLanguage ?? i18n.language);
}

/**
 * Al iniciar sesión: si la cuenta tiene idioma guardado, se usa ese. Si no
 * tiene, se guarda el que está usando (así lo sigue en otros dispositivos).
 * Devuelve el usuario con el idioma que quedó.
 */
async function syncLanguage(user: User): Promise<User> {
  if (user.locale) {
    if (user.locale !== currentLanguage()) {
      await i18n.changeLanguage(user.locale);
    }

    return user;
  }

  try {
    return await updatePreferences(currentLanguage());
  } catch {
    // Si falla, el idioma igual queda guardado en este navegador.
    return user;
  }
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    let active = true;

    function handleSessionExpired(): void {
      clearSession();
      setUser(null);
    }

    window.addEventListener(
      "devdesk:session-expired",
      handleSessionExpired,
    );

    async function initializeSession(): Promise<void> {
      try {
        const response = await refreshSession();

        if (!active) {
          return;
        }

        saveSession(
          response.data.token,
          response.data.user,
        );

        const signedInUser = response.data.user;
        setUser(signedInUser);

        void syncLanguage(signedInUser).then((synced) => {
          if (active && synced !== signedInUser) {
            saveUser(synced);
            setUser(synced);
          }
        });
      } catch {
        clearSession();

        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    }

    initializeSession();

    return () => {
      active = false;

      window.removeEventListener(
        "devdesk:session-expired",
        handleSessionExpired,
      );
    };
  }, []);

  async function signIn(
    credentials: LoginCredentials,
  ): Promise<void> {
    const response = await login(credentials);

    saveSession(
      response.data.token,
      response.data.user,
    );

    setUser(response.data.user);
    void applyLanguage(response.data.user);
  }

  async function signUp(
    data: RegisterData,
  ): Promise<void> {
    // La cuenta nueva arranca con el idioma de la pantalla de registro.
    const response = await register({ ...data, locale: currentLanguage() });

    saveSession(
      response.data.token,
      response.data.user,
    );

    setUser(response.data.user);
  }

  async function signOut(): Promise<void> {
    try {
      await logout();
    } finally {
      clearSession();
      setUser(null);
    }
  }

  async function updateProfile(data: ProfileData): Promise<void> {
    const updatedUser = await updateProfileRequest(data);
    saveUser(updatedUser);
    setUser(updatedUser);
  }

  function rememberUser(updatedUser: User): void {
    saveUser(updatedUser);
    setUser(updatedUser);
  }

  async function applyLanguage(signedInUser: User): Promise<void> {
    const synced = await syncLanguage(signedInUser);

    if (synced !== signedInUser) rememberUser(synced);
  }

  async function updateLanguage(language: Language): Promise<void> {
    await i18n.changeLanguage(language);

    if (!user || user.locale === language) return;

    try {
      rememberUser(await updatePreferences(language));
    } catch {
      // Sin conexión o con la sesión vencida: el idioma queda en este
      // navegador y se vuelve a guardar en el próximo inicio de sesión.
    }
  }

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isInitializing,
    signIn,
    signUp,
    signOut,
    updateProfile,
    updateLanguage,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
