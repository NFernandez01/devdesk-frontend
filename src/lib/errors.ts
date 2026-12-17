import axios from "axios";

import i18n from "../i18n";
import { toLanguage } from "../i18n/languages";
import type { Translations } from "../i18n/locales/en";

type ErrorCode = keyof Translations["errors"]["codes"];
type FieldName = keyof Translations["errors"]["fields"];

interface ApiErrorBody {
  message?: unknown;
  code?: unknown;
  params?: Record<string, unknown>;
}

function isKnownCode(code: unknown): code is ErrorCode {
  return typeof code === "string" && i18n.exists(`errors.codes.${code}`);
}

function isKnownField(field: unknown): field is FieldName {
  return typeof field === "string" && i18n.exists(`errors.fields.${field}`);
}

/**
 * Texto del error según el código que manda la API ("EMAIL_TAKEN", etc.).
 * null si no hay código conocido.
 */
function translateCode(body: ApiErrorBody): string | null {
  const { code, params = {} } = body;

  if (!isKnownCode(code)) return null;

  // Errores de un campo: sin un nombre de campo conocido, el mensaje general.
  if (code === "FIELD_REQUIRED" || code === "FIELD_TOO_LONG" || code === "FIELD_INVALID_CHARACTERS") {
    if (!isKnownField(params.field)) return i18n.t("errors.codes.INVALID_INPUT");

    return i18n.t(`errors.codes.${code}`, { ...params, field: i18n.t(`errors.fields.${params.field}`) });
  }

  return i18n.t(`errors.codes.${code}`, params);
}

/**
 * Mensaje para mostrar al usuario. Primero se traduce el código de la API;
 * si no hay código conocido, en inglés se muestra el texto de la API (que ya
 * filtra los detalles internos) y en otro idioma, el mensaje de respaldo.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback = i18n.t("common.genericError"),
): string {
  if (!axios.isAxiosError(error)) return fallback;

  const body = (error.response?.data ?? {}) as ApiErrorBody;
  const translated = translateCode(body);

  if (translated) return translated;

  const message = body.message;
  const isEnglish = toLanguage(i18n.resolvedLanguage ?? i18n.language) === "en";

  if (isEnglish && typeof message === "string" && message.trim()) {
    return message;
  }

  return fallback;
}

/** Código HTTP de un error de la API, si lo tiene. */
export function getApiErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}
