// src/components/__tests__/QuickSleepAction.test.tsx
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi, afterEach, describe, it, expect } from "vitest";
import QuickSleepAction from "../QuickSleepAction";

// 1) Mock the "current child" hook so the component has a child
vi.mock("../../state/currentChild", () => ({
  useCurrentChild: () => ({
    child: { id: 1, name: "Test Child" },
    setChild: vi.fn(),
  }),
}));

// 2) Mock API helpers used by the component.
//    IMPORTANT: we DO NOT mock useActiveSession. We let the real hook run so it can see cache updates.
vi.mock("../../lib/api", async () => {
  const actual = await vi.importActual<typeof import("../../lib/api")>("../../lib/api");
  return {
    ...actual,
    startSleep: vi.fn().mockResolvedValue({ id: 123, child_id: 1, active: true }),
    stopSleep: vi.fn().mockResolvedValue({ id: 123, child_id: 1, active: false }),
    // If your useActiveSession's queryFn calls api.get, you can return an empty list initially:
    get: vi.fn().mockResolvedValue([]),
  };
});

const Providers = ({ children }: { children: React.ReactNode }) => {
  const qc = new QueryClient();
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("QuickSleepAction", () => {
  it("toggles start → stop via optimistic update", async () => {
    render(
      <Providers>
        <QuickSleepAction />
      </Providers>
    );

    const btn = screen.getByTestId("quick-sleep-action");
    expect(btn).toHaveTextContent("Start");

    // Click should trigger onMutate → optimistic cache set → re-render to "Stop"
    fireEvent.click(btn);

    await waitFor(() => expect(btn).toHaveTextContent("Stop"));
  });
});
