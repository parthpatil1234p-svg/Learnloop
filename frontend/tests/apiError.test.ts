import { describe, expect, it } from "vitest";
import { formatNetworkError, isNetworkFetchError, resolveRequestBaseUrl } from "../src/lib/api";

describe("API network error diagnostics", () => {
  it("resolves direct URLs on localhost/SSR and keeps displayUrl intact", () => {
    expect(resolveRequestBaseUrl("http://localhost:8000")).toEqual({
      baseUrl: "http://localhost:8000",
      displayUrl: "http://localhost:8000",
    });
    expect(resolveRequestBaseUrl("https://learnloop-t9b1.onrender.com/")).toEqual({
      baseUrl: "https://learnloop-t9b1.onrender.com",
      displayUrl: "https://learnloop-t9b1.onrender.com",
    });
  });
  it("recognizes browser fetch TypeErrors and AbortErrors across browsers", () => {
    expect(isNetworkFetchError(new TypeError("Failed to fetch"))).toBe(true);
    expect(isNetworkFetchError(new Error("NetworkError when attempting to fetch resource."))).toBe(true);
    expect(isNetworkFetchError(new Error("Load failed"))).toBe(true);

    const abortErr = new Error("Aborted");
    abortErr.name = "AbortError";
    expect(isNetworkFetchError(abortErr)).toBe(true);

    expect(isNetworkFetchError(new Error("Invalid YouTube URL"))).toBe(false);
  });

  it("formats actionable local vs remote API error messages naming the target baseUrl", () => {
    const localErr = formatNetworkError("http://localhost:8000", new TypeError("Failed to fetch"));
    expect(localErr.message).toContain("http://localhost:8000");
    expect(localErr.message).toContain("FastAPI");

    const remoteErr = formatNetworkError(
      "https://learnloop-t9b1.onrender.com",
      new TypeError("Failed to fetch")
    );
    expect(remoteErr.message).toContain("https://learnloop-t9b1.onrender.com");
    expect(remoteErr.message).toContain("retry");

    const abortErr = new Error("Aborted");
    abortErr.name = "AbortError";
    const timeoutErr = formatNetworkError("https://learnloop-t9b1.onrender.com", abortErr);
    expect(timeoutErr.message).toContain("timed out");
    expect(timeoutErr.message).toContain("https://learnloop-t9b1.onrender.com");
  });
});
