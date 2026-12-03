import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Toaster, toast } from "./sonner";

describe("Alert toasts", () => {
  afterEach(() => {
    act(() => toast.dismiss());
    cleanup();
  });

  it("renders response types with their semantic colors and dismissible errors", () => {
    render(<Toaster />);

    act(() => {
      toast.success("Saved", "Changes were saved.", { duration: Infinity });
      toast.error("Request failed", "Try again.", { duration: Infinity });
      toast.warning("Check details", "Some values need attention.", { duration: Infinity });
      toast.info("Information", "The operation is processing.", { duration: Infinity });
    });

    expect(screen.getByText("Saved").closest('[role="status"]')).toHaveClass("border-emerald-500/35");
    const errorAlert = screen.getByRole("alert");
    expect(errorAlert).toHaveClass("border-rose-500/35");
    expect(screen.getByText("Check details").closest('[role="status"]')).toHaveClass("border-amber-500/35");
    expect(screen.getByText("Information").closest('[role="status"]')).toHaveClass("border-violet-500/35");

    fireEvent.click(within(errorAlert).getByRole("button", { name: "Dismiss notification" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
