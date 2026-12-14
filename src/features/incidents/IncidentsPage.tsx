import IncidentTable from "./IncidentTable";
import { useIncidents } from "./useIncidents";

export default function IncidentsPage() {
  const { incidents, isLoading, error } = useIncidents();

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Incidents
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage and monitor support incidents.
        </p>
      </div>

      <IncidentTable
        incidents={incidents}
        isLoading={isLoading}
        error={error}
      />
    </section>
  );
}
