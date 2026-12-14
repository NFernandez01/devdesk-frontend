import { lazy, Suspense } from "react";
import {
  Ticket,
  Clock,
  LoaderCircle,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  UserX,
} from "lucide-react";

import StatCard from "../../components/ui/StatCard";
import IncidentTable from "../incidents/IncidentTable";
import { useIncidents } from "../incidents/useIncidents";

const IncidentChart = lazy(() => import("./IncidentChart"));

export default function DashboardPage() {
  const { incidents, isLoading, error } = useIncidents();

  const activeIncidents = incidents.filter(
    (incident) =>
      incident.status === "open" ||
      incident.status === "in_progress",
  );

  const statistics = [
    {
      title: "Total incidents",
      value: isLoading || error ? "—" : incidents.length,
      description: "Incidents in your workspace",
      icon: Ticket,
      iconColor: "text-blue-600",
      iconBackground: "bg-blue-50",
    },
    {
      title: "Open incidents",
      value: isLoading || error ? "—" : incidents.filter((incident) => incident.status === "open").length,
      description: "Waiting for attention",
      icon: Clock,
      iconColor: "text-amber-600",
      iconBackground: "bg-amber-50",
    },
    {
      title: "In progress",
      value: isLoading || error ? "—" : incidents.filter(
        (incident) => incident.status === "in_progress",
      ).length,
      description: "Currently being handled",
      icon: LoaderCircle,
      iconColor: "text-violet-600",
      iconBackground: "bg-violet-50",
    },
    {
      title: "Resolved",
      value: isLoading || error ? "—" : incidents.filter(
        (incident) =>
          incident.status === "resolved" ||
          incident.status === "closed",
      ).length,
      description: "Resolved or closed incidents",
      icon: CheckCircle2,
      iconColor: "text-emerald-600",
      iconBackground: "bg-emerald-50",
    },
  ];

  const criticalIncidents = activeIncidents.filter(
    (incident) => incident.priority === "critical",
  ).length;

  const highPriorityIncidents = activeIncidents.filter(
    (incident) => incident.priority === "high",
  ).length;

  const unassignedIncidents = activeIncidents.filter(
    (incident) => incident.assigned_to === null,
  ).length;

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
          {isLoading ? (
            <div className="flex h-72 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm text-slate-500">
              Loading incident analytics...
            </div>
          ) : error ? (
            <div className="flex h-72 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm text-red-600">
              Incident analytics unavailable.
            </div>
          ) : (
            <Suspense
              fallback={
                <div className="flex h-72 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm text-slate-500">
                  Loading incident analytics...
                </div>
              }
            >
              <IncidentChart incidents={incidents} />
            </Suspense>
          )}
        </div>

        <div className="xl:col-span-1">
          <div className="h-full rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">
              Quick summary
            </h2>

            {isLoading ? (
              <p className="mt-6 text-sm text-slate-500">
                Loading incident summary...
              </p>
            ) : error ? (
              <p className="mt-6 text-sm text-red-600">
                Summary unavailable.
              </p>
            ) : (
              <div className="mt-6 space-y-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="text-red-600" size={20} />
                    <div>
                      <p className="text-sm font-medium text-slate-700">
                        Critical incidents
                      </p>
                      <p className="text-xs text-slate-400">
                        Active incidents
                      </p>
                    </div>
                  </div>

                  <p className="text-2xl font-bold text-red-600">
                    {criticalIncidents}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="text-orange-600" size={20} />
                    <div>
                      <p className="text-sm font-medium text-slate-700">
                        High priority
                      </p>
                      <p className="text-xs text-slate-400">
                        Active incidents
                      </p>
                    </div>
                  </div>

                  <p className="text-2xl font-bold text-orange-600">
                    {highPriorityIncidents}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <UserX className="text-amber-600" size={20} />
                    <div>
                      <p className="text-sm font-medium text-slate-700">
                        Unassigned
                      </p>
                      <p className="text-xs text-slate-400">
                        Active incidents
                      </p>
                    </div>
                  </div>

                  <p className="text-2xl font-bold text-slate-900">
                    {unassignedIncidents}
                  </p>
                </div>
              </div>
            )}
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
