import {
  act,
  cleanup,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { WorldPreview } from "@/features/landing/landing-previews";

afterEach(() => {
  cleanup();
});

describe("landing World preview", () => {
  it("seeds Growtopia characters and lets a sphere move", () => {
    render(<WorldPreview tall />);
    expect(screen.getByRole("button", { name: "Move Growtopia Guide" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Move Hamumu" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Move Makers" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Move Shockinator" })).toHaveStyle({
      left: "74%",
      top: "23%",
    });
    expect(screen.getByRole("button", { name: "Move Carnival" })).toHaveStyle({
      left: "70%",
      top: "22%",
    });
    expect(screen.getByRole("button", { name: "Move Builder (Classic)" })).toHaveStyle({
      width: "14%",
    });
    expect(screen.getByRole("button", { name: "Move Father Winter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Move Startopia" })).toBeInTheDocument();

    const jim = screen.getByRole("button", { name: "Move Crazy Jim" });
    const canvas = jim.parentElement;
    expect(canvas).toBeTruthy();
    Object.defineProperty(canvas, "getBoundingClientRect", {
      value: () => ({ left: 0, top: 0, width: 1000, height: 500, right: 1000, bottom: 500 }),
    });

    const before = jim.style.left;
    act(() => {
      jim.dispatchEvent(
        Object.assign(new Event("pointerdown", { bubbles: true }), {
          clientX: 360,
          clientY: 90,
          pointerId: 1,
        }),
      );
      window.dispatchEvent(
        Object.assign(new Event("pointermove", { bubbles: true }), { clientX: 520, clientY: 180 }),
      );
      window.dispatchEvent(new Event("pointerup", { bubbles: true }));
    });
    expect(jim.style.left).not.toBe(before);
  });
});
