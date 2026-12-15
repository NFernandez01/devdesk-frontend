import { PAGE_SIZE_OPTIONS } from "../types/pagination";

/**
 * Lectura segura de parámetros de la URL. Cualquier valor raro (escrito a
 * mano o viejo) se ignora y se usa el valor por defecto, así la página
 * nunca le manda a la API algo que va a rechazar.
 */
export function readPage(params: URLSearchParams): number {
  const value = Number(params.get("page"));

  return Number.isSafeInteger(value) && value >= 1 ? value : 1;
}

export function readLimit(params: URLSearchParams): number {
  const value = Number(params.get("limit"));

  return (PAGE_SIZE_OPTIONS as readonly number[]).includes(value)
    ? value
    : PAGE_SIZE_OPTIONS[0];
}

export function readOption<T extends string>(
  params: URLSearchParams,
  key: string,
  allowed: readonly T[],
): T | undefined {
  const value = params.get(key);

  return value !== null && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : undefined;
}

export function readText(params: URLSearchParams, key: string, maxLength = 100): string {
  return (params.get(key) ?? "").slice(0, maxLength);
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Fecha "YYYY-MM-DD" válida, o "" si no hay o no es válida. */
export function readDate(params: URLSearchParams, key: string): string {
  const value = params.get(key) ?? "";

  return DATE_PATTERN.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime())
    ? value
    : "";
}

/**
 * Devuelve una copia de los parámetros con los cambios aplicados. Los
 * valores vacíos o por defecto se quitan para que la URL quede corta.
 * Cualquier cambio de filtro vuelve a la página 1, salvo que se cambie
 * la página misma.
 */
export function withParams(
  current: URLSearchParams,
  changes: Record<string, string | number | undefined>,
  defaults: Record<string, string | number> = {},
): URLSearchParams {
  const next = new URLSearchParams(current);

  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined || value === "" || String(value) === String(defaults[key] ?? "")) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
  }

  if (!("page" in changes)) {
    next.delete("page");
  }

  return next;
}

/** Medianoche local de una fecha "YYYY-MM-DD", en ISO 8601. */
export function startOfDayIso(date: string): string {
  return new Date(`${date}T00:00:00`).toISOString();
}

/** Medianoche local del día siguiente: límite exclusivo de "hasta". */
export function startOfNextDayIso(date: string): string {
  const next = new Date(`${date}T00:00:00`);
  next.setDate(next.getDate() + 1);

  return next.toISOString();
}
