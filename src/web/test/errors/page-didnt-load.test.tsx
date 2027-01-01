import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageDidntLoad } from "@/components/shared/page-didnt-load";

afterEach(() => {
  cleanup();
});

describe("PageDidntLoad", () => {
  it("shows the Satellite logo and recovery actions", () => {
    const onRetry = vi.fn();
    render(<PageDidntLoad onRetry={onRetry} />);

    expect(screen.getByRole("link", { name: "Satellite" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "This page didn't load" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go home" })).toHaveAttribute("href", "/");
    expect(document.querySelector('img[src="/logo.svg"]')).toBeTruthy();
  });
});
