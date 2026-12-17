import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Trans, useTranslation } from "react-i18next";

import { useLanguage } from "../../i18n/languages";

import type { IncidentActivityDay, StatsPeriod } from "../../types/stats";

interface IncidentChartProps {
  activity: IncidentActivityDay[];
  days: StatsPeriod;
}

// Paleta categórica validada (orden fijo): azul = creados, naranja = resueltos.
// El naranja tiene poco contraste sobre blanco, por eso hay leyenda y tabla.
const SERIES = {
  created: { color: "#257de0" },
  resolved: { color: "#f47230" },
} as const;

// La API devuelve "YYYY-MM-DD" ya en la zona del usuario: se arma la fecha
// local sin pasar por UTC para no correr el día.
function parseDay(date: string): Date {
  const [year, month, day] = date.split("-").map(Number);

  return new Date(year, month - 1, day);
}

function formatDay(date: string, days: StatsPeriod, locale: string): string {
  return parseDay(date).toLocaleDateString(locale, days === 7 ? { weekday: "short" } : { month: "short", day: "numeric" });
}

function formatFullDay(date: string, locale: string): string {
  return parseDay(date).toLocaleDateString(locale, { weekday: "short", month: "short", day: "numeric" });
}

export default function IncidentChart({ activity, days }: IncidentChartProps) {
  const { t } = useTranslation();
  const { intlLocale } = useLanguage();
  const totalCreated = activity.reduce((sum, day) => sum + day.created, 0);
  const totalResolved = activity.reduce((sum, day) => sum + day.resolved, 0);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{t("dashboard.chart.title")}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {t("dashboard.chart.subtitle", { days })}
          </p>
        </div>
        <p className="text-sm text-slate-500">
          <Trans
            i18nKey="dashboard.chart.totals"
            values={{ created: totalCreated, resolved: totalResolved }}
            components={{ strong: <span className="font-semibold text-slate-900" /> }}
          />
        </p>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={activity} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />

            <XAxis
              dataKey="date"
              tickFormatter={(value: string) => formatDay(value, days, intlLocale)}
              axisLine={false}
              tickLine={false}
              minTickGap={16}
              tick={{ fill: "#64748b", fontSize: 12 }}
              dy={10}
            />

            <YAxis
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748b", fontSize: 12 }}
            />

            <Tooltip
              labelFormatter={(value) => formatFullDay(String(value), intlLocale)}
              cursor={{ stroke: "#94a3b8", strokeWidth: 1 }}
              contentStyle={{ borderRadius: "10px", border: "1px solid #e2e8f0", fontSize: "12px", color: "#0f172a" }}
              itemStyle={{ color: "#0f172a" }}
            />

            <Legend
              verticalAlign="top"
              align="right"
              iconType="plainline"
              height={28}
              wrapperStyle={{ fontSize: "12px", color: "#475569" }}
            />

            {(Object.keys(SERIES) as Array<keyof typeof SERIES>).map((key) => (
              <Line
                key={key}
                type="linear"
                dataKey={key}
                name={t(`dashboard.chart.${key}`)}
                stroke={SERIES[key].color}
                strokeWidth={2}
                isAnimationActive={false}
                dot={days === 7 ? { r: 4, strokeWidth: 2, stroke: "#ffffff", fill: SERIES[key].color } : false}
                activeDot={{ r: 5, strokeWidth: 2, stroke: "#ffffff" }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Los mismos datos en una tabla: accesible sin depender del color. */}
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium text-slate-600 hover:text-slate-900">
          {t("dashboard.chart.viewTable")}
        </summary>
        <div className="mt-3 max-h-64 overflow-y-auto rounded-lg border border-slate-200">
          <table className="w-full text-left">
            <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2 font-semibold">{t("dashboard.chart.day")}</th>
                <th className="px-4 py-2 text-right font-semibold">{t("dashboard.chart.created")}</th>
                <th className="px-4 py-2 text-right font-semibold">{t("dashboard.chart.resolved")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {[...activity].reverse().map((day) => (
                <tr key={day.date}>
                  <td className="px-4 py-2">{formatFullDay(day.date, intlLocale)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{day.created}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{day.resolved}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
