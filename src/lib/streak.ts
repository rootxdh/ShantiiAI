// Streak logic in the app's canonical timezone (Asia/Kolkata) — a "day" is
// an IST calendar day regardless of server timezone.

const IST_FORMAT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// "YYYY-MM-DD" in IST
export function dayKeyIST(date: Date): string {
  return IST_FORMAT.format(date);
}

function previousDayKey(key: string): string {
  // Noon UTC avoids any DST/offset edge cases when stepping calendar days
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

// Consecutive practice days ending today or yesterday (a streak survives
// until the end of the current day). `logDates` may be unsorted/duplicated.
export function computeStreak(logDates: Date[], now: Date = new Date()): number {
  if (logDates.length === 0) return 0;
  const days = new Set(logDates.map(dayKeyIST));
  const today = dayKeyIST(now);

  let cursor = days.has(today) ? today : previousDayKey(today);
  if (!days.has(cursor)) return 0;

  let streak = 0;
  while (days.has(cursor)) {
    streak++;
    cursor = previousDayKey(cursor);
  }
  return streak;
}
