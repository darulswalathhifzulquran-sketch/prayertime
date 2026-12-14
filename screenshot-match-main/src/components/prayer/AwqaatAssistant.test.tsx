import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { AwqaatAssistant } from "./AwqaatAssistant";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("AWQAAT Assistant user experience", () => {
  it("opens a responsive help conversation and answers without a user API key", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ aiEnabled: false }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<AwqaatAssistant lang="ml" onNavigate={vi.fn()} context={{ location: "Tirur" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Open AWQAAT assistant" }));
    expect(screen.getByRole("dialog", { name: "JAMIA AWQAAT assistant" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "GPS സഹായം" }));
    await waitFor(() => expect(screen.getByText(/State\/District selector/)).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText("App guide").length).toBeGreaterThan(0);
  });
  it("navigates to the feature section from a grounded answer", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ aiEnabled: false }) }));
    const navigate = vi.fn();
    render(<AwqaatAssistant lang="en" onNavigate={navigate} context={{}} />);
    fireEvent.click(screen.getByRole("button", { name: "Open AWQAAT assistant" }));
    fireEvent.click(screen.getByRole("button", { name: "Qibla" }));
    await waitFor(() => expect(screen.getByRole("button", { name: /Open this section/ })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /Open this section/ }));
    expect(navigate).toHaveBeenCalledWith("qibla");
  });
});
