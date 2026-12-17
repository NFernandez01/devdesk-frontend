import { useCallback, useEffect, useRef, useState } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { AlarmClock, Bell, CheckCheck, LoaderCircle, MessageSquare, RefreshCw, TimerOff, UserCheck } from "lucide-react";

import { useAuth } from "../auth/useAuth";
import { useFormatters } from "../../i18n/format";
import {
  getNotifications,
  getUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notificationService";
import type { AppNotification } from "../../types/notification";

// Cada cuánto se consulta el contador mientras la pestaña está visible.
const POLL_INTERVAL_MS = 30_000;

function describe(
  notification: AppNotification,
  myId: string | undefined,
  t: TFunction,
  formatDue: (value: string) => string,
): string {
  const incident = `#${notification.incident_id} ${notification.incident_title ?? ""}`.trim();
  const actor = notification.actor_name;

  if (notification.type === "incident.assigned") {
    // Al técnico anterior: se lo sacaron.
    if (myId && notification.data.previousTechnicianId === myId) {
      return t("notifications.reassignedFromYou", {
        actor,
        incident,
        technician: notification.data.technicianName ?? t("notifications.anotherTechnician"),
      });
    }

    const target =
      notification.data.technicianId === myId
        ? t("notifications.you")
        : notification.data.technicianName ?? t("notifications.aTechnician");

    return t("notifications.assigned", { actor, incident, target });
  }

  if (notification.type === "incident.sla_warning" || notification.type === "incident.sla_breached") {
    const target = t(`sla.target.${notification.data.target === "first_response" ? "first_response" : "resolution"}`);
    const due = notification.data.dueAt ? ` (${formatDue(notification.data.dueAt)})` : "";

    return notification.type === "incident.sla_breached"
      ? t("notifications.slaBreached", { target: target.toLowerCase(), incident, due })
      : t("notifications.slaWarning", { target, incident, due });
  }

  if (notification.type === "incident.commented") {
    const excerpt = notification.data.excerpt ? t("notifications.excerpt", { text: notification.data.excerpt }) : "";

    return t("notifications.commented", { actor, incident, excerpt });
  }

  const status = notification.data.to ? t(`incident.status.${notification.data.to}`) : t("notifications.newStatus");

  return t("notifications.statusChanged", { actor, incident, status });
}

export default function NotificationBell() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { shortDateTime, timeAgo } = useFormatters();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState(false);

  const refreshCount = useCallback(() => {
    getUnreadCount()
      .then(setUnread)
      .catch(() => {
        // Un fallo puntual no se muestra: se reintenta en el próximo ciclo.
      });
  }, []);

  // Contador: al montar, cada 30 s con la pestaña visible y al volver a ella.
  useEffect(() => {
    const first = window.setTimeout(refreshCount, 0);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") refreshCount();
    }, POLL_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshCount();
    };

    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refreshCount]);

  // Cerrar con un clic afuera o con Escape (y devolver el foco al botón).
  useEffect(() => {
    if (!open) return;

    const onPointer = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function loadList() {
    setLoadingList(true);
    setListError(false);

    getNotifications(10)
      .then((result) => {
        setItems(result.data);
        setUnread(result.unreadCount);
      })
      .catch(() => setListError(true))
      .finally(() => setLoadingList(false));
  }

  function toggle() {
    const next = !open;

    setOpen(next);
    if (next) loadList();
  }

  function openNotification(notification: AppNotification) {
    if (!notification.read_at) {
      const now = new Date().toISOString();

      setItems((current) => current?.map((item) => (item.id === notification.id ? { ...item, read_at: now } : item)) ?? null);
      setUnread((count) => Math.max(0, count - 1));
      markNotificationRead(notification.id).catch(refreshCount);
    }

    setOpen(false);
    navigate(
      notification.type === "incident.commented"
        ? `/incidents/${notification.incident_id}#comments`
        : `/incidents/${notification.incident_id}`,
    );
  }

  function markAll() {
    const now = new Date().toISOString();

    setItems((current) => current?.map((item) => ({ ...item, read_at: item.read_at ?? now })) ?? null);
    setUnread(0);
    markAllNotificationsRead().catch(() => {
      refreshCount();
      loadList();
    });
  }

  const badge = unread > 9 ? "9+" : String(unread);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label={unread > 0 ? t("notifications.unreadLabel", { unread }) : t("notifications.title")}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="notifications-panel"
        className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <Bell size={21}  className="cursor-pointer"/>
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white">
            {badge}
          </span>
        )}
      </button>

      {open && (
        <div
          id="notifications-panel"
          role="dialog"
          aria-label={t("notifications.title")}
          className="absolute right-0 top-full z-30 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-semibold text-slate-800">{t("notifications.title")}</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAll}
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-blue-600 transition hover:bg-blue-50"
              >
                <CheckCheck size={14} />
                {t("notifications.markAll")}
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loadingList && !items ? (
              <div className="flex justify-center py-10">
                <LoaderCircle size={22} className="animate-spin text-blue-600" />
              </div>
            ) : listError ? (
              <div className="px-4 py-8 text-center text-sm text-red-600">
                {t("notifications.loadError")}
                <button type="button" onClick={loadList} className="mt-2 flex w-full items-center justify-center gap-1.5 text-xs font-medium text-blue-600 hover:underline">
                  <RefreshCw size={13} />
                  {t("notifications.retry")}
                </button>
              </div>
            ) : !items || items.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-slate-500">
                <Bell size={22} className="mx-auto mb-2 text-slate-300" />
                {t("notifications.empty")}
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => openNotification(item)}
                      className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${item.read_at ? "" : "bg-blue-50/50"}`}
                    >
                      <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${item.read_at ? "bg-slate-100 text-slate-400" : "bg-blue-100 text-blue-600"}`}>
                        {item.type === "incident.assigned" ? (
                          <UserCheck size={16} />
                        ) : item.type === "incident.commented" ? (
                          <MessageSquare size={15} />
                        ) : item.type === "incident.sla_breached" ? (
                          <TimerOff size={15} />
                        ) : item.type === "incident.sla_warning" ? (
                          <AlarmClock size={15} />
                        ) : (
                          <RefreshCw size={15} />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm ${item.read_at ? "text-slate-600" : "font-medium text-slate-800"}`}>
                          {describe(item, user?.id === undefined ? undefined : String(user.id), t, shortDateTime)}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-400">{timeAgo(item.created_at) ?? t("notifications.justNow")}</span>
                      </span>
                      {!item.read_at && (
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600">
                          <span className="sr-only">{t("notifications.unread")}</span>
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
