import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { MoodQuickPick } from "../MoodQuickPick";
import type { Mood } from "../../types";

// A tiny harness to reflect selected state back into the component
function Harness({
  initial = null as Mood | null,
}: {
  initial?: Mood | null;
}) {
  const [value, setValue] = React.useState<Mood | null>(initial);
  return (
    <MoodQuickPick
      value={value}
      onChange={(m: Mood) => setValue(m)}
    />
  );
}

describe("MoodQuickPick", () => {
  it("renders 3 mood buttons", () => {
    render(<Harness />);
    expect(screen.getByTestId("mood-calm")).toBeInTheDocument();
    expect(screen.getByTestId("mood-upset")).toBeInTheDocument();
    expect(screen.getByTestId("mood-overtired")).toBeInTheDocument();
  });

  it("calls onChange with the selected mood", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<MoodQuickPick value={null} onChange={onChange} />);

    await user.click(screen.getByTestId("mood-calm"));
    expect(onChange).toHaveBeenCalledWith("calm");
  });

  it("calls onChange again when the same mood is clicked a second time", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<MoodQuickPick value={null} onChange={onChange} />);

    await user.click(screen.getByTestId("mood-calm"));
    onChange.mockClear();

    rerender(<MoodQuickPick value={"calm"} onChange={onChange} />);
    await user.click(screen.getByTestId("mood-calm"));
    expect(onChange).toHaveBeenCalledWith("calm");
  });

  it("updates aria-checked when value changes", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const calm = screen.getByTestId("mood-calm");

    expect(calm).toHaveAttribute("aria-checked", "false");
    await user.click(calm);
    expect(calm).toHaveAttribute("aria-checked", "true");
  });

  it("marks the correct button as aria-checked when initial value is set", () => {
    render(<Harness initial="upset" />);
    expect(screen.getByTestId("mood-upset")).toHaveAttribute("aria-checked", "true");
    expect(screen.getByTestId("mood-calm")).toHaveAttribute("aria-checked", "false");
  });

  it("does nothing when disabled", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<MoodQuickPick value={null} onChange={onChange} disabled />);

    await user.click(screen.getByTestId("mood-overtired"));
    expect(onChange).not.toHaveBeenCalled();
  });
});
