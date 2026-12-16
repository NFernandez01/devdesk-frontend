// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";

import IncidentComments from "../src/features/incidents/IncidentComments";
import type { IncidentComment } from "../src/types/incident";

const getIncidentComments = vi.fn();
const addIncidentComment = vi.fn();

vi.mock("../src/features/incidents/incidentService", () => ({
  getIncidentComments: (...args: unknown[]) => getIncidentComments(...args),
  addIncidentComment: (...args: unknown[]) => addIncidentComment(...args),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function comment(overrides: Partial<IncidentComment>): IncidentComment {
  return {
    id: "1",
    incident_id: "7",
    author_id: "1",
    author_name: "Alex Morgan",
    author_role: "user",
    body: "It does not print",
    created_at: "2026-12-16T10:00:00.000Z",
    ...overrides,
  };
}

function apiError(status: number, message: string) {
  return new AxiosError(message, String(status), undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { success: false, message },
  });
}

describe("incident comments", () => {
  it("shows the conversation in order, with roles and the user's own comments marked", async () => {
    getIncidentComments.mockResolvedValue([
      comment({ id: "1" }),
      comment({ id: "2", author_id: "5", author_name: "Tina Tech", author_role: "technician", body: "<b>Restart it</b>" }),
    ]);

    render(<IncidentComments incidentId="7" currentUserId="1" closed={false} />);

    expect(await screen.findByText("It does not print")).toBeTruthy();
    expect(getIncidentComments).toHaveBeenCalledWith("7");
    // El texto se muestra tal cual, sin interpretarse como HTML.
    expect(screen.getByText("<b>Restart it</b>")).toBeTruthy();
    expect(screen.getByText("Technician")).toBeTruthy();
    expect(screen.getByText("(you)")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("posts a trimmed comment, appends it and clears the box", async () => {
    getIncidentComments.mockResolvedValue([]);
    addIncidentComment.mockResolvedValue(comment({ id: "9", body: "Any update?" }));
    const onCommentAdded = vi.fn();
    const user = userEvent.setup();

    render(<IncidentComments incidentId="7" currentUserId="1" closed={false} onCommentAdded={onCommentAdded} />);

    expect(await screen.findByText("No comments yet.")).toBeTruthy();
    const button = screen.getByRole("button", { name: "Comment" });
    expect(button.hasAttribute("disabled")).toBe(true);

    await user.type(screen.getByLabelText("Add a comment"), "  Any update?  ");
    await user.click(button);

    await waitFor(() => expect(addIncidentComment).toHaveBeenCalledWith("7", "Any update?"));
    expect(await screen.findByText("Any update?")).toBeTruthy();
    expect((screen.getByLabelText("Add a comment") as HTMLTextAreaElement).value).toBe("");
    expect(onCommentAdded).toHaveBeenCalledTimes(1);
  });

  it("sends with Ctrl+Enter and keeps the text when posting fails", async () => {
    getIncidentComments.mockResolvedValue([]);
    addIncidentComment.mockRejectedValue(apiError(409, "Closed incidents cannot receive comments"));
    const user = userEvent.setup();

    render(<IncidentComments incidentId="7" currentUserId="1" closed={false} />);

    const box = await screen.findByLabelText("Add a comment");
    await user.type(box, "Still broken");
    await user.keyboard("{Control>}{Enter}{/Control}");

    expect(await screen.findByText("Closed incidents cannot receive comments")).toBeTruthy();
    expect((box as HTMLTextAreaElement).value).toBe("Still broken");
  });

  it("is read-only when the incident is closed", async () => {
    getIncidentComments.mockResolvedValue([comment({})]);

    render(<IncidentComments incidentId="7" currentUserId="1" closed />);

    expect(await screen.findByText("It does not print")).toBeTruthy();
    expect(screen.getByText(/conversation is read-only/)).toBeTruthy();
    expect(screen.queryByLabelText("Add a comment")).toBeNull();
  });

  it("shows an error when the conversation cannot be loaded", async () => {
    getIncidentComments.mockRejectedValue(new Error("network"));

    render(<IncidentComments incidentId="7" currentUserId="1" closed={false} />);

    expect(await screen.findByText("Unable to load the conversation.")).toBeTruthy();
    expect(screen.queryByLabelText("Add a comment")).toBeNull();
  });
});
