import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { AlertCircle, LoaderCircle, Lock, MessageSquare, Send } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useFormatters } from "../../i18n/format";
import { getApiErrorMessage } from "../../lib/errors";
import { getInitials } from "../../lib/initials";
import { addIncidentComment, getIncidentComments } from "./incidentService";
import type { IncidentComment } from "../../types/incident";

// El mismo límite que aplica la API.
export const COMMENT_MAX_LENGTH = 5000;

const roleStyles: Record<IncidentComment["author_role"], string> = {
  admin: "bg-violet-100 text-violet-700",
  technician: "bg-blue-100 text-blue-700",
  user: "bg-slate-100 text-slate-600",
};

interface Loaded {
  incidentId: string;
  comments: IncidentComment[];
  error: string | null;
}

interface Props {
  incidentId: string;
  currentUserId: string | undefined;
  closed: boolean;
  /** Se llama después de publicar (por ejemplo, para refrescar "Last update"). */
  onCommentAdded?: () => void;
}

export default function IncidentComments({ incidentId, currentUserId, closed, onCommentAdded }: Props) {
  const { t } = useTranslation();
  const { dateTime: formatDateTime } = useFormatters();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;

    getIncidentComments(incidentId)
      .then((comments) => {
        if (active) setLoaded({ incidentId, comments, error: null });
      })
      .catch((error) => {
        if (active) {
          setLoaded({
            incidentId,
            comments: [],
            error: getApiErrorMessage(error, t("incident.comments.loadError")),
          });
        }
      });

    return () => {
      active = false;
    };
    // El texto de error se fija al cargar; no se recarga al cambiar de idioma.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incidentId]);

  const isLoading = loaded?.incidentId !== incidentId;
  const comments = isLoading ? [] : loaded?.comments ?? [];

  // Al llegar desde una notificación de comentario (#comments), mostrar la
  // conversación una vez cargada.
  useEffect(() => {
    if (!isLoading && window.location.hash === "#comments") {
      sectionRef.current?.scrollIntoView?.({ block: "start" });
    }
  }, [isLoading]);

  const trimmed = draft.trim();
  const tooLong = trimmed.length > COMMENT_MAX_LENGTH;
  const canSend = !closed && !sending && trimmed.length > 0 && !tooLong;

  async function send() {
    if (!canSend) return;

    setSending(true);
    setSendError("");

    try {
      const comment = await addIncidentComment(incidentId, trimmed);

      setLoaded((current) =>
        current && current.incidentId === incidentId
          ? { ...current, comments: [...current.comments, comment] }
          : current,
      );
      setDraft("");
      onCommentAdded?.();
    } catch (error) {
      // El texto se conserva para poder reintentar.
      setSendError(getApiErrorMessage(error, t("incident.comments.sendError")));
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void send();
  }

  // Ctrl/Cmd + Enter publica; Enter solo agrega un salto de línea.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void send();
    }
  }

  return (
    <section
      id="comments"
      ref={sectionRef}
      aria-labelledby="comments-heading"
      className="scroll-mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h2 id="comments-heading" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-500">
        {t("incident.comments.title")}
        {!isLoading && comments.length > 0 && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium normal-case tracking-normal text-slate-600">
            {comments.length}
          </span>
        )}
      </h2>

      {isLoading ? (
        <div className="flex justify-center py-8">
          <LoaderCircle size={22} className="animate-spin text-blue-600" />
        </div>
      ) : loaded?.error ? (
        <p role="alert" className="mt-4 flex items-center gap-2 text-sm text-red-600">
          <AlertCircle size={16} />
          {loaded.error}
        </p>
      ) : comments.length === 0 ? (
        <div className="py-8 text-center">
          <MessageSquare size={24} className="mx-auto text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">{t("incident.comments.empty")}</p>
        </div>
      ) : (
        <ol className="mt-4 space-y-5">
          {comments.map((comment) => {
            const mine = currentUserId !== undefined && String(comment.author_id) === currentUserId;

            return (
              <li key={comment.id} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${roleStyles[comment.author_role]}`}
                >
                  {getInitials(comment.author_name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="font-medium text-slate-800">
                      {comment.author_name}
                      {mine && <span className="font-normal text-slate-400"> {t("incident.comments.you")}</span>}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${roleStyles[comment.author_role]}`}>
                      {t(`incident.comments.roles.${comment.author_role}`)}
                    </span>
                    <time dateTime={comment.created_at} className="text-xs text-slate-400">
                      {formatDateTime(comment.created_at)}
                    </time>
                  </p>
                  {/* React escapa el texto: el contenido del usuario nunca se interpreta como HTML. */}
                  <p className="mt-1.5 whitespace-pre-wrap break-words rounded-lg bg-slate-50 px-3 py-2 text-sm leading-6 text-slate-700">
                    {comment.body}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {closed ? (
        <p className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-4 text-sm text-slate-500">
          <Lock size={15} />
          {t("incident.comments.closed")}
        </p>
      ) : (
        !isLoading &&
        !loaded?.error && (
          <form onSubmit={handleSubmit} className="mt-6 border-t border-slate-100 pt-4">
            <label htmlFor="new-comment" className="sr-only">
              {t("incident.comments.label")}
            </label>
            <textarea
              id="new-comment"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={3}
              placeholder={t("incident.comments.placeholder")}
              disabled={sending}
              aria-invalid={tooLong}
              aria-describedby="new-comment-hint"
              className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
            />

            {sendError && (
              <p role="alert" className="mt-2 flex items-center gap-2 text-sm text-red-600">
                <AlertCircle size={15} />
                {sendError}
              </p>
            )}

            <div className="mt-2 flex items-center justify-between gap-3">
              <p id="new-comment-hint" className={`text-xs ${tooLong ? "text-red-600" : "text-slate-400"}`}>
                {tooLong
                  ? t("incident.comments.tooLong", { max: COMMENT_MAX_LENGTH, length: trimmed.length })
                  : t("incident.comments.hint")}
              </p>
              <button
                type="submit"
                disabled={!canSend}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
              >
                {sending ? <LoaderCircle size={15} className="animate-spin" /> : <Send size={15} />}
                {t("incident.comments.submit")}
              </button>
            </div>
          </form>
        )
      )}
    </section>
  );
}
