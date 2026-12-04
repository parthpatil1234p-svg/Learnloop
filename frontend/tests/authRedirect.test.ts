import { describe, expect, it } from "vitest";
import { sanitizeRedirectPath } from "../src/lib/authRedirect";

describe("Auth redirect path sanitizer", () => {
  it("allows relative app routes and rejects protocol-relative or external URLs", () => {
    expect(sanitizeRedirectPath("/study/123")).toBe("/study/123");
    expect(sanitizeRedirectPath("  /signin?next=/  ")).toBe("/signin?next=/");
    expect(sanitizeRedirectPath("//evil.example")).toBe("/");
    expect(sanitizeRedirectPath("https://evil.example")).toBe("/");
    expect(sanitizeRedirectPath("/\\evil")).toBe("/");
    expect(sanitizeRedirectPath(null)).toBe("/");
  });
});
