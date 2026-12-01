import { describe, expect, it } from "vitest";
import { inactivityState } from "@/lib/session-policy";

describe("Inactive sessions", () => {
  it("expires after 30 minutes without interaction", () => {
    expect(inactivityState(0, 30 * 60 * 1000).expired).toBe(true);
    expect(inactivityState(0, 30 * 60 * 1000 - 1).expired).toBe(false);
  });
  it("warns during the final minute", () => {
    expect(inactivityState(0, 29 * 60 * 1000).warning).toBe(true);
    expect(inactivityState(0, 29 * 60 * 1000 - 1).warning).toBe(false);
  });
  it("a new interaction restarts the period", () => {
    expect(inactivityState(29 * 60 * 1000, 30 * 60 * 1000).remaining).toBe(29 * 60 * 1000);
  });
});