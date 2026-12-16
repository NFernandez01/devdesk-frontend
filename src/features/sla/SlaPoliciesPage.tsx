import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";

import { getApiErrorMessage } from "../../lib/errors";
import { getSlaPolicies, updateSlaPolicy } from "../incidents/incidentService";
import { priorityLabels, priorityStyles } from "../incidents/incidentLabels";
import type { SlaPolicy } from "../../types/incident";
import { formatPolicyMinutes } from "./slaLabels";

// Hasta un año, como la API.
const MAX_HOURS = 8760;

const fieldClass =
  "w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50";

interface Draft {
  firstResponse: string;
  resolution: string;
}

// Las políticas se guardan en minutos; acá se editan en horas.
const toHours = (minutes: number) => String(Math.round((minutes / 60) * 100) / 100);
const toMinutes = (hours: string) => Math.round(Number(hours) * 60);

function validate(draft: Draft): string | null {
  const first = Number(draft.firstResponse);
  const resolution = Number(draft.resolution);

  if (!draft.firstResponse.trim() || !draft.resolution.trim() || !Number.isFinite(first) || !Number.isFinite(resolution)) {
    return "Enter both times in hours.";
  }

  if (toMinutes(draft.firstResponse) < 1 || toMinutes(draft.resolution) < 1) {
    return "Times must be at least one minute.";
  }

  if (first > MAX_HOURS || resolution > MAX_HOURS) {
    return "Times cannot exceed one year.";
  }

  if (toMinutes(draft.resolution) < toMinutes(draft.firstResponse)) {
    return "Resolution cannot be shorter than first response.";
  }

  return null;
}

function PolicyRow({ policy, onSaved }: { policy: SlaPolicy; onSaved: (policy: SlaPolicy) => void }) {
  const [draft, setDraft] = useState<Draft>({
    firstResponse: toHours(policy.first_response_minutes),
    resolution: toHours(policy.resolution_minutes),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const dirty =
    toMinutes(draft.firstResponse) !== policy.first_response_minutes ||
    toMinutes(draft.resolution) !== policy.resolution_minutes;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const problem = validate(draft);
    setSaved(false);

    if (problem) {
      setError(problem);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const updated = await updateSlaPolicy(policy.priority, {
        firstResponseMinutes: toMinutes(draft.firstResponse),
        resolutionMinutes: toMinutes(draft.resolution),
      });
      onSaved(updated);
      setDraft({ firstResponse: toHours(updated.first_response_minutes), resolution: toHours(updated.resolution_minutes) });
      setSaved(true);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Unable to save the policy."));
    } finally {
      setSaving(false);
    }
  }

  const label = priorityLabels[policy.priority];
  const firstId = `sla-${policy.priority}-first`;
  const resolutionId = `sla-${policy.priority}-resolution`;

  return (
    <li className="px-6 py-5">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 lg:flex-row lg:items-end">
        <div className="lg:w-40">
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${priorityStyles[policy.priority]}`}>{label}</span>
          <p className="mt-2 text-xs text-slate-400">
            Now: {formatPolicyMinutes(policy.first_response_minutes)} / {formatPolicyMinutes(policy.resolution_minutes)}
          </p>
        </div>

        <label htmlFor={firstId} className="text-sm text-slate-600">
          <span className="mb-1.5 block font-medium text-slate-700">First response (hours)</span>
          <input
            id={firstId}
            type="number"
            min="0.25"
            max={MAX_HOURS}
            step="0.25"
            inputMode="decimal"
            value={draft.firstResponse}
            disabled={saving}
            onChange={(event) => setDraft((current) => ({ ...current, firstResponse: event.target.value }))}
            className={fieldClass}
          />
        </label>

        <label htmlFor={resolutionId} className="text-sm text-slate-600">
          <span className="mb-1.5 block font-medium text-slate-700">Resolution (hours)</span>
          <input
            id={resolutionId}
            type="number"
            min="0.25"
            max={MAX_HOURS}
            step="0.25"
            inputMode="decimal"
            value={draft.resolution}
            disabled={saving}
            onChange={(event) => setDraft((current) => ({ ...current, resolution: event.target.value }))}
            className={fieldClass}
          />
        </label>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={!dirty || saving}
            aria-label={`Save ${label} policy`}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {saving && <LoaderCircle size={15} className="animate-spin" />}
            Save
          </button>

          {saved && !dirty && (
            <span role="status" className="inline-flex items-center gap-1 text-sm text-emerald-700">
              <CheckCircle2 size={15} /> Saved
            </span>
          )}
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-3 flex items-center gap-2 text-sm text-red-600">
          <AlertCircle size={15} /> {error}
        </p>
      )}
    </li>
  );
}

export default function SlaPoliciesPage() {
  const [policies, setPolicies] = useState<SlaPolicy[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getSlaPolicies()
      .then((data) => {
        if (active) setPolicies(data);
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiErrorMessage(requestError, "Unable to load SLA policies."));
      });

    return () => {
      active = false;
    };
  }, []);

  function replace(updated: SlaPolicy) {
    setPolicies((current) =>
      current?.map((policy) => (policy.priority === updated.priority ? updated : policy)) ?? null,
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">SLA policies</h1>
        <p className="mt-1 text-sm text-slate-500">
          Maximum time to first response and to resolution for each priority, in calendar hours.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-5">
          <h2 className="text-lg font-semibold text-slate-900">Targets by priority</h2>
          <p className="mt-1 text-sm text-slate-500">
            Changes apply to incidents created or re-prioritized from now on. Every change is recorded in the audit log.
          </p>
        </div>

        {error ? (
          <p role="alert" className="px-6 py-12 text-center text-sm text-red-600">{error}</p>
        ) : !policies ? (
          <p className="px-6 py-12 text-center text-sm text-slate-500">Loading policies...</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {policies.map((policy) => (
              <PolicyRow key={policy.priority} policy={policy} onSaved={replace} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
