// Pure presentation helpers shared by the web app (and mirrored by the iOS app later).
// Business rules live in the database; these only format what it returns.

export type Unit = 'rep' | 's' | 'round';

/** "4 × 6", "3 × 45s" or, for a combo, "10 vòng". */
export function dose(item: { sets: number; reps: number; unit: Unit }): string {
  if (item.unit === 'round') return `${item.sets} vòng`;
  return `${item.sets} × ${item.reps}${item.unit === 's' ? 's' : ''}`;
}

/** One round of a combo: "5 Pull-up + 10 Push-up". */
export function comboText(parts: Array<{ exercise: string; reps: number }>, names: Record<string, string>): string {
  return parts.map((p) => `${p.reps} ${names[p.exercise] ?? p.exercise}`).join(' + ');
}

const DAY_MS = 86_400_000;
const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (d: Date) => d.toISOString().slice(0, 10);

/** Adds days to an ISO date (YYYY-MM-DD). */
export function addDays(iso: string, n: number): string {
  return toIso(new Date(toDate(iso).getTime() + n * DAY_MS));
}

/** Weekday 0 (Sunday) … 6 (Saturday), as stored in the database. */
export function weekday(iso: string): number {
  return toDate(iso).getUTCDay();
}

/** Monday to Sunday of the week that contains the day. */
export function weekDays(iso: string): string[] {
  const monday = addDays(iso, -((weekday(iso) + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const;
const ORDER = [1, 2, 3, 4, 5, 6, 0];

/** "Tập mỗi ngày", "Nghỉ T4 · CN" or "Tập T2 · T4 · T6" — whichever list is shorter. */
export function planLabel(days: number[]): string {
  const train = ORDER.filter((d) => days.includes(d));
  const rest = ORDER.filter((d) => !days.includes(d));
  if (rest.length === 0) return 'Tập mỗi ngày';
  const names = (l: number[]) => l.map((d) => WEEKDAY_SHORT[d]).join(' · ');
  return rest.length <= train.length ? `Nghỉ ${names(rest)}` : `Tập ${names(train)}`;
}

/** "T5, 26/11". */
export function dayLabel(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${WEEKDAY_SHORT[weekday(iso)]}, ${d}/${m}`;
}

/** Today's date in Asia/Ho_Chi_Minh (UTC+7, no daylight saving). */
export function vnToday(now: Date = new Date()): string {
  return toIso(new Date(now.getTime() + 7 * 3_600_000));
}

/** Size that fits a photo inside max × max without enlarging it (knowledge/decisions/photo-storage.md). */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
