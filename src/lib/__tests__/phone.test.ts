import { describe, expect, it } from "vitest";
import { normalizeIndianPhone } from "../phone";

describe("normalizeIndianPhone", () => {
  it("accepts a bare 10-digit number", () => {
    expect(normalizeIndianPhone("9876543210")).toBe("+919876543210");
  });

  it("does not truncate 10-digit numbers starting with 91", () => {
    expect(normalizeIndianPhone("9123456789")).toBe("+919123456789");
  });

  it("strips +91 prefix", () => {
    expect(normalizeIndianPhone("+919876543210")).toBe("+919876543210");
  });

  it("strips 91 prefix on 12-digit input", () => {
    expect(normalizeIndianPhone("919876543210")).toBe("+919876543210");
  });

  it("strips leading 0 on 11-digit input", () => {
    expect(normalizeIndianPhone("09876543210")).toBe("+919876543210");
  });

  it("tolerates spaces and dashes", () => {
    expect(normalizeIndianPhone("+91 98765-43210")).toBe("+919876543210");
  });

  it("rejects numbers not starting 6-9", () => {
    expect(normalizeIndianPhone("1234567890")).toBeNull();
  });

  it("rejects wrong lengths", () => {
    expect(normalizeIndianPhone("98765")).toBeNull();
    expect(normalizeIndianPhone("98765432101")).toBeNull();
  });
});
