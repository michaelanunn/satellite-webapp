import { describe, expect, it } from "vitest";
import { renderErrorPage } from "@/lib/errors/error-page";

describe("error page", () => {
  it("renders a branded Satellite fallback with the logo", () => {
    const html = renderErrorPage();

    expect(html).toContain("This page didn't load");
    expect(html).toContain('src="/logo.svg"');
    expect(html).toContain('alt="Satellite"');
    expect(html).toContain("Try again");
    expect(html).toContain('href="/"');
  });
});
