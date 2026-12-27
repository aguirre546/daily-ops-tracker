import { diffDays, isIsoDate } from "./dates.js";

export const APPLICATION_STATUSES = [
  "Applied",
  "Interview",
  "Offer",
  "Rejected",
  "Ghosted",
];

export const FOLLOW_UP_STATUSES = ["Applied", "Interview", "Ghosted"];

export const DEFAULT_FOLLOW_UP_DAYS = 7;

export function lastTouchDate(application) {
  if (isIsoDate(application?.lastContact)) return application.lastContact;
  if (isIsoDate(application?.dateApplied)) return application.dateApplied;
  return null;
}

export function daysSinceContact(application, today) {
  const touch = lastTouchDate(application);
  if (!touch) return Number.POSITIVE_INFINITY;
  return diffDays(touch, today);
}

export function needsFollowUp(application, today, thresholdDays = DEFAULT_FOLLOW_UP_DAYS) {
  if (!application || !FOLLOW_UP_STATUSES.includes(application.status)) {
    return false;
  }
  const threshold = Number(thresholdDays);
  const days = Number.isFinite(threshold) && threshold >= 0 ? threshold : DEFAULT_FOLLOW_UP_DAYS;
  return daysSinceContact(application, today) >= days;
}

export function followUpDue(applications, today, thresholdDays = DEFAULT_FOLLOW_UP_DAYS) {
  return (applications || []).filter((application) =>
    needsFollowUp(application, today, thresholdDays),
  );
}

export function statusCounts(applications) {
  const counts = Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, 0]));
  for (const application of applications || []) {
    if (counts[application.status] !== undefined) {
      counts[application.status] += 1;
    }
  }
  return counts;
}
