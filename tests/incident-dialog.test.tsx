// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, beforeAll, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import CreateIncidentDialog from "../src/features/incidents/CreateIncidentDialog";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
});
afterEach(cleanup);

function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open incident form</button>
      {open && <CreateIncidentDialog onClose={() => setOpen(false)} onCreated={() => setOpen(false)} />}
    </>
  );
}

it("focuses the incident form and restores focus after dismissal", async () => {
  const user = userEvent.setup();
  render(<Example />);
  const opener = screen.getByRole("button", { name: "Open incident form" });
  await user.click(opener);
  const dialog = screen.getByRole("dialog", { name: "New incident" });
  expect(document.activeElement).toBe(screen.getByLabelText("Title"));
  fireEvent(dialog, new Event("cancel", { bubbles: true, cancelable: true }));
  expect(screen.queryByRole("dialog", { name: "New incident" })).toBeNull();
  expect(document.activeElement).toBe(opener);
});
