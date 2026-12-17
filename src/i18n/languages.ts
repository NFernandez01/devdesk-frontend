import { useTranslation } from "react-i18next";

export const SUPPORTED_LANGUAGES = ["es", "en"] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = "es";
export const LANGUAGE_STORAGE_KEY = "devdesk.language";

/** Locale completo para Intl (fechas, números, tiempos relativos). */
const INTL_LOCALES: Record<Language, string> = {
  es: "es-AR",
  en: "en-US",
};

export function toLanguage(value: string | undefined): Language {
  const base = value?.split("-")[0];
  return SUPPORTED_LANGUAGES.find((language) => language === base) ?? DEFAULT_LANGUAGE;
}

/** Idioma activo y su locale para Intl; se actualiza al cambiar de idioma. */
export function useLanguage() {
  const { i18n } = useTranslation();
  const language = toLanguage(i18n.resolvedLanguage ?? i18n.language);

  return {
    language,
    intlLocale: INTL_LOCALES[language],
    setLanguage: (next: Language) => i18n.changeLanguage(next),
  };
}
