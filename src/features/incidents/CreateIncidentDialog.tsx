import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, LoaderCircle, X } from "lucide-react";

import { getApiErrorMessage } from "../../lib/errors";
import { createIncident } from "./incidentService";
import { INCIDENT_PRIORITIES, priorityLabels } from "./incidentLabels";
import type { Incident, IncidentPriority } from "../../types/incident";

// Mismos límites que valida la API.
const TITLE_MAX = 150;
const DESCRIPTION_MAX = 5000;

interface CreateIncidentDialogProps {
  onClose: () => void;
  onCreated: (incident: Incident) => void;
}

const fieldClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export default function CreateIncidentDialog({ onClose, onCreated }: CreateIncidentDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<IncidentPriority>("medium");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const titleRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    titleRef.current?.focus();
    return () => {
      dialog.close();
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!title.trim() || !description.trim()) {
      setError("Title and description are required.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const incident = await createIncident({
        title: title.trim(),
        description: description.trim(),
        priority,
      });

      onCreated(incident);
    } catch (submissionError) {
      setError(getApiErrorMessage(submissionError));
      setIsSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="create-incident-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!isSubmitting) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-0 shadow-xl backdrop:bg-slate-950/50"
    >
      <div
        className="p-6"
      >
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h2 id="create-incident-title" className="text-xl font-bold text-slate-900">
              New incident
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Describe the problem so the support team can help.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close form"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="incident-title" className="mb-1.5 block text-sm font-medium text-slate-700">
              Title
            </label>
            <input
              ref={titleRef}
              id="incident-title"
              type="text"
              required
              maxLength={TITLE_MAX}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. VPN disconnects every few minutes"
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="incident-description" className="mb-1.5 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="incident-description"
              required
              rows={6}
              maxLength={DESCRIPTION_MAX}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What happened, since when, and what you already tried."
              className={`${fieldClass} resize-y`}
            />
            <p className="mt-1 text-right text-xs text-slate-400">
              {description.length}/{DESCRIPTION_MAX}
            </p>
          </div>

          <div>
            <label htmlFor="incident-priority" className="mb-1.5 block text-sm font-medium text-slate-700">
              Priority
            </label>
            <select
              id="incident-priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value as IncidentPriority)}
              className={`${fieldClass} bg-white`}
            >
              {INCIDENT_PRIORITIES.map((value) => (
                <option key={value} value={value}>
                  {priorityLabels[value]}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {isSubmitting && <LoaderCircle size={16} className="animate-spin" />}
              {isSubmitting ? "Creating..." : "Create incident"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
