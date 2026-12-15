// "Volver" a la pantalla de origen, con sus filtros (la URL completa).
// Solo se aceptan rutas propias conocidas: el valor viaja en el estado del
// historial y no se usa como URL arbitraria.
const ORIGINS: { pattern: RegExp; label: string }[] = [
  { pattern: /^\/incidents(\?|$)/, label: "Back to incidents" },
  { pattern: /^\/dashboard(\?|$)/, label: "Back to dashboard" },
  { pattern: /^\/audit(\?|$)/, label: "Back to audit log" },
];

export interface ReturnState {
  from?: string;
}

export function readReturnTo(state: unknown, fallback = { to: "/incidents", label: "Back to incidents" }) {
  const from = (state as ReturnState | null)?.from;

  if (typeof from === "string") {
    const origin = ORIGINS.find((item) => item.pattern.test(from));

    if (origin) return { to: from, label: origin.label };
  }

  return fallback;
}
