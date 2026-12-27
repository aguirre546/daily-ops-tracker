/** Local calendar helpers. Dates are YYYY-MM-DD strings in local time. */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value) {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function todayISO(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(iso) {
  if (!isIsoDate(iso)) {
    throw new Error(`Invalid date: ${iso}`);
  }
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(iso, days) {
  const date = parseLocalDate(iso);
  date.setDate(date.getDate() + days);
  return todayISO(date);
}

export function diffDays(fromIso, toIso) {
  const from = parseLocalDate(fromIso);
  const to = parseLocalDate(toIso);
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}

export function lastNDays(today, count) {
  const days = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    days.push(addDays(today, -i));
  }
  return days;
}

export function formatMinutes(totalMinutes) {
  const minutes = Math.max(0, Math.round(Number(totalMinutes) || 0));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  if (rest === 0) return `${hours}h`;
  return `${hours}h ${rest}m`;
}

export function weekdayShort(iso) {
  return parseLocalDate(iso).toLocaleDateString("en-US", { weekday: "short" });
}

export function formatLongDate(iso) {
  return parseLocalDate(iso).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}
