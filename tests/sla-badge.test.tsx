// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

import i18n from "../src/i18n";
import SlaBadge from "../src/features/sla/SlaBadge";
import { formatDuration, formatPolicyMinutes, relativeDue } from "../src/features/sla/slaLabels";
import type { Incident, IncidentSla } from "../src/types/incident";

afterEach(cleanup);

const NOW = new Date("2026-12-16T12:00:00Z").getTime();
const at = (minutes: number) => new Date(NOW + minutes * 60_000).toISOString();

function incident(status: Incident["status"], sla: IncidentSla): Incident {
  return {
    id: "1", title: "VPN", description: "Down", status, priority: "high",
    created_by: "1", assigned_to: null,
    created_at: at(-120), updated_at: at(-120),
    sla,
  };
}

it("shows the time left to the next pending target", () => {
  render(<SlaBadge now={NOW} incident={incident("open", {
    state: "on_track", overdue: false, next_due_at: at(135),
    first_response: { due_at: at(135), completed_at: null, state: "on_track" },
    resolution: { due_at: at(600), completed_at: null, state: "on_track" },
  })} />);

  expect(screen.getByText("Due in 2h 15m")).toBeTruthy();
});

it("uses the pending target, not a target already missed", () => {
  const { container } = render(<SlaBadge now={NOW} incident={incident("in_progress", {
    state: "breached", overdue: false, next_due_at: at(300),
    first_response: { due_at: at(-60), completed_at: at(-30), state: "breached" },
    resolution: { due_at: at(300), completed_at: null, state: "on_track" },
  })} />);

  expect(screen.getByText("Due in 5h")).toBeTruthy();
  expect(container.querySelector(".bg-red-50")).toBeNull();
});

it("turns overdue as time passes, even if the page loaded before", () => {
  render(<SlaBadge now={NOW} incident={incident("open", {
    state: "at_risk", overdue: false, next_due_at: at(-45),
    first_response: { due_at: at(-45), completed_at: null, state: "at_risk" },
    resolution: { due_at: at(600), completed_at: null, state: "on_track" },
  })} />);

  expect(screen.getByText("Overdue 45m")).toBeTruthy();
});

it("shows the outcome once resolved", () => {
  render(<SlaBadge now={NOW} incident={incident("resolved", {
    state: "met", overdue: false, next_due_at: null,
    first_response: { due_at: at(-60), completed_at: at(-90), state: "met" },
    resolution: { due_at: at(60), completed_at: at(-10), state: "met" },
  })} />);

  expect(screen.getByText("SLA met")).toBeTruthy();
});

it("formats durations and policy times", () => {
  expect(formatDuration(30 * 60_000)).toBe("30m");
  expect(formatDuration(-(3 * 60 + 5) * 60_000)).toBe("3h 5m");
  expect(formatDuration(50 * 3_600_000)).toBe("2d 2h");
  expect(formatPolicyMinutes(60, i18n.t)).toBe("1 hour");
  expect(formatPolicyMinutes(4320, i18n.t)).toBe("3 days");
  expect(formatPolicyMinutes(90, i18n.t)).toBe("90 min");
});

it("formats policy times and due dates in Spanish", () => {
  const es = i18n.getFixedT("es");
  expect(formatPolicyMinutes(60, es)).toBe("1 hora");
  expect(formatPolicyMinutes(240, es)).toBe("4 horas");
  expect(formatPolicyMinutes(1440, es)).toBe("1 día");
  expect(relativeDue(at(200), NOW, es)).toBe("en 3h 20m");
  expect(relativeDue(at(-120), NOW, es)).toBe("hace 2h");
});
