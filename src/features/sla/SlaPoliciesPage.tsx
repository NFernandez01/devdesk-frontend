import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

import { getApiErrorMessage } from "../../lib/errors";
import { getSlaPolicies, updateSlaPolicy } from "../incidents/incidentService";
import { priorityStyles } from "../incidents/incidentLabels";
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

type ValidationError = "required" | "min" | "max" | "order";

function validate(draft: Draft): ValidationError | null {
  const first = Number(draft.firstResponse);
  const resolution = Number(draft.resolution);

  if (!draft.firstResponse.trim() || !draft.resolution.trim() || !Number.isFinite(first) || !Number.isFinite(resolution)) {
    return "required";
  }

  if (toMinutes(draft.firstResponse) < 1 || toMinutes(draft.resolution) < 1) {
    return "min";
  }

  if (first > MAX_HOURS || resolution > MAX_HOURS) {
    return "max";
  }

  if (toMinutes(draft.resolution) < toMinutes(draft.firstResponse)) {
    return "order";
  }

  return null;
}

function PolicyRow({ policy, onSaved }: { policy: SlaPolicy; onSaved: (policy: SlaPolicy) => void }) {
  const { t } = useTranslation();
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
      setError(t(`sla.policies.validation.${problem}`));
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
      setError(getApiErrorMessage(requestError, t("sla.policies.saveError")));
    } finally {
      setSaving(false);
    }
  }

  const label = t(`incident.priority.${policy.priority}`);
  const firstId = `sla-${policy.priority}-first`;
  const resolutionId = `sla-${policy.priority}-resolution`;

  return (
    <li className="px-6 py-5">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 lg:flex-row lg:items-end">
        <div className="lg:w-40">
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${priorityStyles[policy.priority]}`}>{label}</span>
          <p className="mt-2 text-xs text-slate-400">
            {t("sla.policies.current", {
              first: formatPolicyMinutes(policy.first_response_minutes, t),
              resolution: formatPolicyMinutes(policy.resolution_minutes, t),
            })}
          </p>
        </div>

        <label htmlFor={firstId} className="text-sm text-slate-600">
          <span className="mb-1.5 block font-medium text-slate-700">{t("sla.policies.firstResponse")}</span>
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
          <span className="mb-1.5 block font-medium text-slate-700">{t("sla.policies.resolution")}</span>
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
            aria-label={t("sla.policies.saveLabel", { priority: label })}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {saving && <LoaderCircle size={15} className="animate-spin" />}
            {t("sla.policies.save")}
          </button>

          {saved && !dirty && (
            <span role="status" className="inline-flex items-center gap-1 text-sm text-emerald-700">
              <CheckCircle2 size={15} /> {t("sla.policies.saved")}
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
  const { t } = useTranslation();
  const [policies, setPolicies] = useState<SlaPolicy[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getSlaPolicies()
      .then((data) => {
        if (active) setPolicies(data);
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiErrorMessage(requestError, t("sla.policies.loadError")));
      });

    return () => {
      active = false;
    };
    // El texto de error se fija al cargar; no se recarga al cambiar de idioma.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function replace(updated: SlaPolicy) {
    setPolicies((current) =>
      current?.map((policy) => (policy.priority === updated.priority ? updated : policy)) ?? null,
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t("sla.policies.title")}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {t("sla.policies.subtitle")}
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-5">
          <h2 className="text-lg font-semibold text-slate-900">{t("sla.policies.targetsTitle")}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {t("sla.policies.targetsSubtitle")}
          </p>
        </div>

        {error ? (
          <p role="alert" className="px-6 py-12 text-center text-sm text-red-600">{error}</p>
        ) : !policies ? (
          <p className="px-6 py-12 text-center text-sm text-slate-500">{t("sla.policies.loading")}</p>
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
