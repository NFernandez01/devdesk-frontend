import { lazy, Suspense } from "react";
import {
  Ticket,
  Clock,
  LoaderCircle,
  CheckCircle2,
} from "lucide-react";

import StatCard from "../../components/ui/StatCard";
import IncidentTable from "../incidents/IncidentTable";
import { useIncidents } from "../incidents/useIncidents";

const IncidentChart = lazy(() => import("./IncidentChart"));

export default function DashboardPage() {
  const { incidents, isLoading, error } = useIncidents();

  const statistics = [
    {
      title: "Total incidents",
      value: incidents.length,
      description: "Incidents returned by the API",
      icon: Ticket,
      iconColor: "text-blue-600",
      iconBackground: "bg-blue-50",
    },
    {
      title: "Open incidents",
      value: incidents.filter((incident) => incident.status === "open").length,
      description: "Waiting for assignment",
      icon: Clock,
      iconColor: "text-amber-600",
      iconBackground: "bg-amber-50",
    },
    {
      title: "In progress",
      value: incidents.filter((incident) => incident.status === "in_progress").length,
      description: "Currently being handled",
      icon: LoaderCircle,
      iconColor: "text-violet-600",
      iconBackground: "bg-violet-50",
    },
    {
      title: "Resolved",
      value: incidents.filter((incident) => incident.status === "resolved").length,
      description: "Successfully resolved",
      icon: CheckCircle2,
      iconColor: "text-emerald-600",
      iconBackground: "bg-emerald-50",
    },
  ];

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor and manage your IT support activity.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {statistics.map((statistic) => (
            <StatCard key={statistic.title} {...statistic} />
          ))}
        </div>

        {isLoading && (
          <p className="mt-3 text-sm text-slate-500">
            Loading incident statistics...
          </p>
        )}

        {error && (
          <p className="mt-3 text-sm text-red-600">
            {error}
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Suspense
            fallback={
              <div className="flex h-72 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm text-slate-500">
                Loading incident analytics...
              </div>
            }
          >
            <IncidentChart />
          </Suspense>
        </div>

        <div className="xl:col-span-1">
          <div className="h-full rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">
              Quick summary
            </h2>

            <div className="mt-6 space-y-6">
              <div>
                <p className="text-sm text-slate-500">Resolution rate</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">72%</p>
                <div className="mt-2 h-2 rounded-full bg-slate-100">
                  <div className="h-2 w-[72%] rounded-full bg-emerald-500" />
                </div>
              </div>

              <div>
                <p className="text-sm text-slate-500">Average response time</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">2.4h</p>
                <p className="mt-1 text-xs text-slate-400">
                  Average across all incidents
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Critical incidents</p>
                <p className="mt-1 text-2xl font-bold text-red-600">6</p>
                <p className="mt-1 text-xs text-slate-400">
                  Require immediate attention
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <IncidentTable
        incidents={incidents}
        isLoading={isLoading}
        error={error}
        limit={5}
      />
    </div>
  );
}
