// 주차 계산 유틸 — 한국 표준시 기준 월요일 시작.

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

function toKstDate(d: Date = new Date()): Date {
  return new Date(d.getTime() + KST_OFFSET_MS);
}

export function currentWeekStart(now: Date = new Date()): string {
  const kst = toKstDate(now);
  const day = kst.getUTCDay(); // 0=일, 1=월, ..., 6=토
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(kst);
  monday.setUTCDate(kst.getUTCDate() + diff);
  return monday.toISOString().slice(0, 10);
}

export function weeksOld(assignedWeekStart: string, now: Date = new Date()): number {
  const assigned = new Date(assignedWeekStart + 'T00:00:00Z');
  const current = new Date(currentWeekStart(now) + 'T00:00:00Z');
  return Math.round((current.getTime() - assigned.getTime()) / (7 * 24 * 60 * 60 * 1000));
}
