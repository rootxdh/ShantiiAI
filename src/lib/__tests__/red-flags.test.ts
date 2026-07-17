import { describe, expect, it } from "vitest";
import { highestSeverity, matchRedFlags } from "../red-flags";

const rules = [
  {
    id: "1",
    name: "Chest pain",
    patterns: ["chest pain", "seene mein dard"],
    message: "Seek emergency care.",
    severity: "BLOCK_ADVICE" as const,
  },
  {
    id: "2",
    name: "Leg numbness",
    patterns: ["numbness", "jhunjhuni"],
    message: "See a doctor.",
    severity: "SEE_DOCTOR" as const,
  },
  {
    id: "3",
    name: "Pregnancy complication",
    patterns: ["bleeding pregnancy"],
    message: "Contact your obstetrician.",
    severity: "URGENT" as const,
  },
];

describe("matchRedFlags", () => {
  it("matches case-insensitively", () => {
    expect(matchRedFlags("I have CHEST PAIN today", rules)).toHaveLength(1);
  });

  it("matches Hinglish patterns", () => {
    const matches = matchRedFlags("pairon mein jhunjhuni hoti hai", rules);
    expect(matches[0]?.name).toBe("Leg numbness");
  });

  it("normalizes whitespace in the input", () => {
    expect(matchRedFlags("seene   mein\n dard", rules)).toHaveLength(1);
  });

  it("returns no matches for benign text", () => {
    expect(matchRedFlags("kamar dard after sitting all day", rules)).toHaveLength(0);
  });

  it("sorts matches by severity, highest first", () => {
    const matches = matchRedFlags("numbness and chest pain together", rules);
    expect(matches.map((m) => m.severity)).toEqual(["BLOCK_ADVICE", "SEE_DOCTOR"]);
    expect(highestSeverity(matches)).toBe("BLOCK_ADVICE");
  });

  it("highestSeverity returns null for no matches", () => {
    expect(highestSeverity([])).toBeNull();
  });
});
