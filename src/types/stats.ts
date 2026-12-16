export type StatsPeriod = 7 | 30 | 90;

export interface IncidentActivityDay {
  date: string; // YYYY-MM-DD en la zona horaria pedida
  created: number;
  resolved: number;
}

export interface IncidentStats {
  period: { days: StatsPeriod; timeZone: string };
  totals: {
    total: number;
    open: number;
    in_progress: number;
    resolved: number;
    closed: number;
  };
  active: {
    total: number;
    unassigned: number;
    byPriority: { critical: number; high: number; medium: number; low: number };
  };
  activity: IncidentActivityDay[];
  resolution: {
    count: number;
    averageHours: number | null;
    medianHours: number | null;
  };
  // Cumplimiento del SLA en el período (compliance: % a tiempo, o null si no
  // hubo nada que medir) y estado actual de los activos.
  sla: {
    firstResponse: SlaCompliance;
    resolution: SlaCompliance;
    active: { overdue: number; atRisk: number };
  };
}

export interface SlaCompliance {
  total: number;
  inTime: number;
  compliance: number | null;
}
