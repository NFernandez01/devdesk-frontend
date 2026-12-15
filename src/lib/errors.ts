import axios from "axios";

/**
 * Mensaje para mostrar al usuario. Solo se usa el texto que manda la API
 * (que ya filtra los detalles internos); cualquier otro error muestra un
 * mensaje genérico.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  return fallback;
}

/** Código HTTP de un error de la API, si lo tiene. */
export function getApiErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}
