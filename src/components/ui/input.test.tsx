import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Input } from "./input";
import { Textarea } from "./textarea";

describe("Input autocomplete", () => {
  it("disables browser suggestions by default", () => {
    render(<Input aria-label="Entry" />);

    expect(screen.getByRole("textbox", { name: "Entry" })).toHaveAttribute("autocomplete", "off");
  });

  it("preserves an explicit autocomplete value", () => {
    render(<Input aria-label="Email" type="email" autoComplete="email" />);

    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("autocomplete", "email");
  });

  it("disables browser suggestions on textareas", () => {
    render(<Textarea aria-label="Notes" />);

    expect(screen.getByRole("textbox", { name: "Notes" })).toHaveAttribute("autocomplete", "off");
  });
});
