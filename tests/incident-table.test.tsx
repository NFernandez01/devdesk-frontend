// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

import IncidentTable from "../src/features/incidents/IncidentTable";

afterEach(cleanup);

function Detail() {
  const location = useLocation();
  return <p>Return to: {location.state?.from}</p>;
}

it("shows mobile cards with incident details and preserves the return path", async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={["/incidents?status=open"]}>
      <Routes>
        <Route path="/incidents" element={<IncidentTable showViewAll={false} incidents={[{
          id: "42", title: "VPN issue", description: "Cannot connect", status: "open", priority: "high",
          created_by: "1", created_by_name: "Alex", assigned_to: null,
          created_at: "2026-01-01T12:00:00Z", updated_at: "2026-01-01T12:00:00Z",
        }]} />} />
        <Route path="/incidents/:id" element={<Detail />} />
      </Routes>
    </MemoryRouter>,
  );
  const card = within(screen.getByRole("list"));
  expect(card.getByText("Alex")).toBeTruthy();
  expect(card.getByText("Unassigned")).toBeTruthy();
  expect(screen.getByRole("table")).toBeTruthy();
  await user.click(card.getByRole("link", { name: "VPN issue" }));
  expect(await screen.findByText("Return to: /incidents?status=open")).toBeTruthy();
});
