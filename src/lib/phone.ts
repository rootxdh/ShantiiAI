// Indian mobile numbers only for MVP: 10 digits starting 6-9,
// optionally prefixed with +91 / 91 / 0. Stored as E.164 (+91XXXXXXXXXX).
const INDIAN_MOBILE = /^[6-9]\d{9}$/;

export function normalizeIndianPhone(input: string): string | null {
  const digits = input.replace(/[\s()-]/g, "");
  const stripped = digits.replace(/^(\+91|91|0)/, "");
  if (!INDIAN_MOBILE.test(stripped)) return null;
  return `+91${stripped}`;
}
