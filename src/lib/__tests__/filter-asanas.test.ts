import { describe, expect, it } from "vitest";
import type { ContraindicationFlag } from "@prisma/client";
import { filterAsanas, profileToFlags, type ProfileFlags } from "../filter-asanas";

const baseProfile: ProfileFlags = {
  isPregnant: false,
  pregnancyTrimester: null,
  hasHypertension: false,
  hasHeartCondition: false,
  hasGlaucoma: false,
  recentSurgery: false,
  injuries: [],
  ageBand: "A18_30",
};

const asana = (id: string, flags: ContraindicationFlag[]) => ({
  id,
  contraindications: flags.map((flag) => ({ flag, note: null })),
});

describe("profileToFlags", () => {
  it("returns empty set for a clean profile", () => {
    expect(profileToFlags(baseProfile).size).toBe(0);
  });

  it("maps pregnancy with trimester to both flags", () => {
    const flags = profileToFlags({ ...baseProfile, isPregnant: true, pregnancyTrimester: 3 });
    expect(flags.has("PREGNANCY")).toBe(true);
    expect(flags.has("PREGNANCY_T3")).toBe(true);
    expect(flags.has("PREGNANCY_T1")).toBe(false);
  });

  it("maps injuries to injury flags", () => {
    const flags = profileToFlags({ ...baseProfile, injuries: ["LOWER_BACK", "KNEE"] });
    expect(flags.has("LOWER_BACK_INJURY")).toBe(true);
    expect(flags.has("KNEE_INJURY")).toBe(true);
  });

  it("maps age 60+ to ELDERLY", () => {
    expect(profileToFlags({ ...baseProfile, ageBand: "ABOVE_60" }).has("ELDERLY")).toBe(true);
  });

  it("maps medical booleans", () => {
    const flags = profileToFlags({
      ...baseProfile,
      hasHypertension: true,
      hasHeartCondition: true,
      hasGlaucoma: true,
      recentSurgery: true,
    });
    for (const f of ["HYPERTENSION", "HEART_CONDITION", "GLAUCOMA", "RECENT_SURGERY"] as const) {
      expect(flags.has(f)).toBe(true);
    }
  });
});

describe("filterAsanas", () => {
  it("allows everything for a clean profile", () => {
    const result = filterAsanas(baseProfile, [
      asana("a", ["PREGNANCY"]),
      asana("b", []),
    ]);
    expect(result.allowed.map((a) => a.id)).toEqual(["a", "b"]);
    expect(result.excluded).toHaveLength(0);
  });

  it("excludes asanas matching an active flag, with reasons", () => {
    const result = filterAsanas({ ...baseProfile, hasGlaucoma: true }, [
      asana("inversion", ["GLAUCOMA", "HYPERTENSION"]),
      asana("safe", ["HYPERTENSION"]),
    ]);
    expect(result.allowed.map((a) => a.id)).toEqual(["safe"]);
    expect(result.excluded).toHaveLength(1);
    expect(result.excluded[0].asana.id).toBe("inversion");
    expect(result.excluded[0].reasons.map((r) => r.flag)).toEqual(["GLAUCOMA"]);
  });

  it("pregnancy excludes both generic and trimester-specific contraindications", () => {
    const result = filterAsanas(
      { ...baseProfile, isPregnant: true, pregnancyTrimester: 2 },
      [
        asana("prone", ["PREGNANCY"]),
        asana("recline", ["PREGNANCY_T2"]),
        asana("t3only", ["PREGNANCY_T3"]),
      ]
    );
    expect(result.allowed.map((a) => a.id)).toEqual(["t3only"]);
  });

  it("never mutates input arrays", () => {
    const input = [asana("a", ["ELDERLY"])];
    filterAsanas({ ...baseProfile, ageBand: "ABOVE_60" }, input);
    expect(input).toHaveLength(1);
  });
});
