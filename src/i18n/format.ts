import { useMemo } from "react";

import { useLanguage } from "./languages";

const DATE_TIME: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
};

const SHORT_DATE_TIME: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
};

const RELATIVE_STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

function safeDate(value: string): Date | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Formatos de fecha según el idioma activo. Una fecha inválida se muestra
 * como "—".
 */
export function useFormatters() {
  const { intlLocale } = useLanguage();

  return useMemo(() => {
    const dateTimeFormat = new Intl.DateTimeFormat(intlLocale, DATE_TIME);
    const shortDateTimeFormat = new Intl.DateTimeFormat(intlLocale, SHORT_DATE_TIME);
    const dateFormat = new Intl.DateTimeFormat(intlLocale);
    const relativeFormat = new Intl.RelativeTimeFormat(intlLocale, { numeric: "auto" });

    const format = (formatter: Intl.DateTimeFormat) => (value: string) => {
      const date = safeDate(value);
      return date ? formatter.format(date) : "—";
    };

    return {
      /** "17 dic 2026, 14:30" / "Dec 17, 2026, 02:30 PM" */
      dateTime: format(dateTimeFormat),
      /** "17 dic, 14:30" / "Dec 17, 02:30 PM" */
      shortDateTime: format(shortDateTimeFormat),
      /** "17/12/2026" / "12/17/2026" */
      date: format(dateFormat),
      /** "hace 3 horas" / "3 hours ago"; null si pasó menos de un minuto. */
      timeAgo(value: string, now = Date.now()): string | null {
        const date = safeDate(value);
        if (!date) return null;

        const seconds = Math.round((date.getTime() - now) / 1000);

        for (const [unit, size] of RELATIVE_STEPS) {
          if (Math.abs(seconds) >= size) return relativeFormat.format(Math.round(seconds / size), unit);
        }

        return null;
      },
    };
  }, [intlLocale]);
}
