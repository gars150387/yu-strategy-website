export function isoNow() {
  return new Date().toISOString();
}

export function addMonthsOnDayOne(date = new Date()) {
  const target = new Date(date.getTime());
  target.setUTCDate(1);
  target.setUTCMonth(target.getUTCMonth() + 1);
  return target.toISOString();
}

export function addYear(date = new Date()) {
  const target = new Date(date.getTime());
  const day = target.getUTCDate();
  target.setUTCDate(1);
  target.setUTCMonth(target.getUTCMonth() + 1);
  target.setUTCDate(day);
  return target.toISOString();
}

export function isWithinMeetingWindow(nowIso, startIso, durationMinutes, graceMinutes = 15) {
  const start = Date.parse(startIso);
  const end = start + durationMinutes * 60_000;
  const now = Date.parse(nowIso);
  return Number.isFinite(start) && Number.isFinite(end) && now >= start - graceMinutes * 60_000 && now <= end;
}
