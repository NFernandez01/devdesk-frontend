// Iniciales para avatares: primera letra de las dos primeras palabras.
// "Ana Admin" → "AA", "tomás" → "T". Un nombre vacío devuelve "?".
export function getInitials(name: string | null | undefined): string {
  const initials = (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toUpperCase();

  return initials || "?";
}
