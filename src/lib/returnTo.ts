// "Volver" a la pantalla de origen, con sus filtros (la URL completa).
// Solo se aceptan rutas propias conocidas: el valor viaja en el estado del
// historial y no se usa como URL arbitraria.
// label: clave del texto en incident.back.
export type ReturnLabel = "incidents" | "dashboard" | "audit";

const ORIGINS: { pattern: RegExp; label: ReturnLabel }[] = [
  { pattern: /^\/incidents(\?|$)/, label: "incidents" },
  { pattern: /^\/dashboard(\?|$)/, label: "dashboard" },
  { pattern: /^\/audit(\?|$)/, label: "audit" },
];

export interface ReturnState {
  from?: string;
}

export function readReturnTo(
  state: unknown,
  fallback: { to: string; label: ReturnLabel } = { to: "/incidents", label: "incidents" },
): { to: string; label: ReturnLabel } {
  const from = (state as ReturnState | null)?.from;

  if (typeof from === "string") {
    const origin = ORIGINS.find((item) => item.pattern.test(from));

    if (origin) return { to: from, label: origin.label };
  }

  return fallback;
}
