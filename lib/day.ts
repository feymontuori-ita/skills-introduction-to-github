// A "day" starts at 4am local time, so a 1am spiral still counts as yesterday.
const DAY_START_HOUR = 4;

export function dayKey(d: Date | string): string {
  const t = new Date(typeof d === "string" ? d : d.getTime());
  t.setHours(t.getHours() - DAY_START_HOUR);
  const y = t.getFullYear();
  const m = String(t.getMonth() + 1).padStart(2, "0");
  const day = String(t.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function minutesFromNow(min: number): string {
  return new Date(Date.now() + min * 60_000).toISOString();
}

/** Tonight = 8pm today, or 30 minutes from now if it's already later than 7:30pm. */
export function tonight(): string {
  const t = new Date();
  t.setHours(20, 0, 0, 0);
  const floor = Date.now() + 30 * 60_000;
  return new Date(Math.max(t.getTime(), floor)).toISOString();
}

export function tomorrowMorning(): string {
  const t = new Date();
  t.setDate(t.getDate() + 1);
  t.setHours(9, 0, 0, 0);
  return t.toISOString();
}

export function formatDue(iso: string, now = new Date()): { label: string; overdue: boolean } {
  const due = new Date(iso);
  const diffMin = Math.round((due.getTime() - now.getTime()) / 60_000);
  const time = due.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const sameDay = dayKey(due) === dayKey(now);
  const when = sameDay ? time : `${due.toLocaleDateString(undefined, { weekday: "short" })} ${time}`;
  if (diffMin < 0) return { label: `Was due ${when}`, overdue: true };
  if (diffMin < 60) return { label: diffMin <= 1 ? "Now" : `In ${diffMin} min`, overdue: false };
  return { label: when, overdue: false };
}
