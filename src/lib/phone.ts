// Indian mobile numbers only for MVP: 10 digits starting 6-9,
// optionally prefixed with +91 / 91 / 0. Stored as E.164 (+91XXXXXXXXXX).
const INDIAN_MOBILE = /^[6-9]\d{9}$/;

export function normalizeIndianPhone(input: string): string | null {
  const digits = input.replace(/[\s()-]/g, "");
  // Strip prefix only when the length says it is one: +91XXXXXXXXXX (13),
  // 91XXXXXXXXXX (12), 0XXXXXXXXXX (11) — a bare 10-digit number may itself
  // start with 91 (e.g. 9123456789) and must not be truncated.
  let stripped = digits;
  if (digits.startsWith("+91") && digits.length === 13) stripped = digits.slice(3);
  else if (digits.startsWith("91") && digits.length === 12) stripped = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) stripped = digits.slice(1);
  if (!INDIAN_MOBILE.test(stripped)) return null;
  return `+91${stripped}`;
}
