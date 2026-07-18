import { describe, expect, it } from "vitest";
import { computeStreak, dayKeyIST } from "../streak";

// Helper: a Date that falls on the given IST calendar day at ~10:00 IST
const istDay = (key: string) => new Date(`${key}T04:30:00Z`);

describe("dayKeyIST", () => {
  it("converts UTC evening to next IST day", () => {
    // 2026-07-17 20:00 UTC = 2026-07-18 01:30 IST
    expect(dayKeyIST(new Date("2026-07-17T20:00:00Z"))).toBe("2026-07-18");
  });

  it("keeps UTC morning on same IST day", () => {
    expect(dayKeyIST(new Date("2026-07-17T04:30:00Z"))).toBe("2026-07-17");
  });
});

describe("computeStreak", () => {
  const now = istDay("2026-07-18");

  it("returns 0 with no logs", () => {
    expect(computeStreak([], now)).toBe(0);
  });

  it("counts consecutive days ending today", () => {
    const logs = ["2026-07-16", "2026-07-17", "2026-07-18"].map(istDay);
    expect(computeStreak(logs, now)).toBe(3);
  });

  it("keeps streak alive if today not yet logged but yesterday was", () => {
    const logs = ["2026-07-16", "2026-07-17"].map(istDay);
    expect(computeStreak(logs, now)).toBe(2);
  });

  it("resets after a missed day", () => {
    const logs = ["2026-07-14", "2026-07-15", "2026-07-18"].map(istDay);
    expect(computeStreak(logs, now)).toBe(1);
  });

  it("returns 0 when last log is two+ days old", () => {
    const logs = ["2026-07-15", "2026-07-16"].map(istDay);
    expect(computeStreak(logs, now)).toBe(0);
  });

  it("deduplicates multiple sessions per day", () => {
    const logs = [
      new Date("2026-07-18T02:00:00Z"),
      new Date("2026-07-18T10:00:00Z"),
      istDay("2026-07-17"),
    ];
    expect(computeStreak(logs, now)).toBe(2);
  });

  it("spans month boundaries", () => {
    const logs = ["2026-06-30", "2026-07-01"].map(istDay);
    expect(computeStreak(logs, istDay("2026-07-01"))).toBe(2);
  });
});
