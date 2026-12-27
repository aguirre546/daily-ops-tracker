import { addDays, lastNDays } from "./dates.js";

export const FOCUS_CATEGORIES = ["Job Hunt", "WQU Labs", "Ops Projects", "Content"];

export function emptyTotals() {
  return Object.fromEntries(FOCUS_CATEGORIES.map((category) => [category, 0]));
}

export function sumMinutes(logs) {
  return (logs || []).reduce((total, log) => total + (Number(log.minutes) || 0), 0);
}

export function totalsByCategory(logs) {
  const totals = emptyTotals();
  for (const log of logs || []) {
    if (totals[log.category] !== undefined) {
      totals[log.category] += Number(log.minutes) || 0;
    }
  }
  return totals;
}

export function logsOnDate(logs, date) {
  return (logs || []).filter((log) => log.date === date);
}

export function logsInRange(logs, startDate, endDate) {
  return (logs || []).filter((log) => log.date >= startDate && log.date <= endDate);
}

export function dailyTotals(logs, date) {
  const dayLogs = logsOnDate(logs, date);
  return {
    date,
    byCategory: totalsByCategory(dayLogs),
    total: sumMinutes(dayLogs),
    logs: dayLogs,
  };
}

export function weeklyTotals(logs, today) {
  const start = addDays(today, -6);
  const weekLogs = logsInRange(logs, start, today);
  return {
    start,
    end: today,
    days: lastNDays(today, 7),
    byCategory: totalsByCategory(weekLogs),
    total: sumMinutes(weekLogs),
    logs: weekLogs,
  };
}
