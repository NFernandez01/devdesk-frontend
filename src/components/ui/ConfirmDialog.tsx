import { useEffect, useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  isLoading?: boolean;
  loadingLabel?: string;
  icon: ReactNode;
  variant?: "primary" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel,
  isLoading = false,
  loadingLabel,
  icon,
  variant = "primary",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  const cancelText = cancelLabel ?? t("common.cancel");
  const loadingText = loadingLabel ?? t("common.pleaseWait");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const isDanger = variant === "danger";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    if (isLoading) dialogRef.current?.focus();
  }, [isLoading]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        if (!isLoading) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-6 sm:p-8">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${
            isDanger ? "bg-rose-50 text-rose-600" : "bg-blue-50 text-blue-600"
          }`}
          aria-hidden="true"
        >
          {icon}
        </div>

        <h2 id={titleId} className="mt-5 text-xl font-semibold tracking-tight">
          {title}
        </h2>
        <p id={descriptionId} className="mt-2 text-sm leading-6 text-slate-500">
          {description}
        </p>

        <span role="status" className="sr-only">
          {isLoading ? loadingText : ""}
        </span>

        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            autoFocus
            disabled={isLoading}
            onClick={onCancel}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-75 ${
              isDanger
                ? "bg-rose-600 hover:bg-rose-700 focus-visible:outline-rose-600"
                : "bg-blue-600 hover:bg-blue-700 focus-visible:outline-blue-600"
            }`}
          >
            {isLoading && <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}
            {isLoading ? loadingText : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
