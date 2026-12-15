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
}
