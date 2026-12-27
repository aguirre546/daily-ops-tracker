import { isIsoDate, todayISO } from "./dates.js";
import { APPLICATION_STATUSES, DEFAULT_FOLLOW_UP_DAYS } from "./followups.js";
import { FOCUS_CATEGORIES } from "./time.js";

export const STORAGE_KEY = "daily-ops-tracker:v1";
export const STATE_VERSION = 1;

export const DEFAULT_HABITS = [
  { id: "habit-apply", name: "Apply to 2 roles" },
  { id: "habit-wqu", name: "WQU Lab session" },
  { id: "habit-github", name: "1 GitHub commit" },
];

export function createId(prefix = "id") {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultState(now = new Date()) {
  const createdAt = todayISO(now);
  return {
    version: STATE_VERSION,
    habits: DEFAULT_HABITS.map((habit) => ({ ...habit, createdAt })),
    checkins: {},
    applications: [],
    followUpDays: DEFAULT_FOLLOW_UP_DAYS,
    timeLogs: [],
  };
}

function asString(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function normalizeHabit(raw, index) {
  const name = asString(raw?.name).trim();
  if (!name) return null;
  return {
    id: asString(raw?.id).trim() || `habit-${index + 1}`,
    name,
    createdAt: isIsoDate(raw?.createdAt) ? raw.createdAt : todayISO(),
  };
}

function normalizeCheckins(raw, habitIds) {
  const checkins = {};
  if (!raw || typeof raw !== "object") return checkins;
  for (const [date, day] of Object.entries(raw)) {
    if (!isIsoDate(date) || !day || typeof day !== "object") continue;
    const cleaned = {};
    for (const habitId of habitIds) {
      if (day[habitId]) cleaned[habitId] = true;
    }
    if (Object.keys(cleaned).length) checkins[date] = cleaned;
  }
  return checkins;
}

function normalizeApplication(raw, index) {
  const company = asString(raw?.company).trim();
  const role = asString(raw?.role).trim();
  if (!company || !role) return null;
  const status = APPLICATION_STATUSES.includes(raw?.status) ? raw.status : "Applied";
  return {
    id: asString(raw?.id).trim() || `app-${index + 1}`,
    company,
    role,
    status,
    dateApplied: isIsoDate(raw?.dateApplied) ? raw.dateApplied : todayISO(),
    lastContact: isIsoDate(raw?.lastContact) ? raw.lastContact : "",
    link: asString(raw?.link).trim(),
    notes: asString(raw?.notes),
  };
}

function normalizeTimeLog(raw, index) {
  const minutes = Math.round(Number(raw?.minutes));
  if (!Number.isFinite(minutes) || minutes <= 0) return null;
  const category = FOCUS_CATEGORIES.includes(raw?.category) ? raw.category : FOCUS_CATEGORIES[0];
  return {
    id: asString(raw?.id).trim() || `log-${index + 1}`,
    date: isIsoDate(raw?.date) ? raw.date : todayISO(),
    category,
    minutes,
    note: asString(raw?.note),
  };
}

export function normalizeState(raw) {
  const fallback = createDefaultState();
  if (!raw || typeof raw !== "object") return fallback;

  const parsedHabits = Array.isArray(raw.habits)
    ? raw.habits.map(normalizeHabit).filter(Boolean)
    : fallback.habits;
  const habits = parsedHabits.length ? parsedHabits : fallback.habits;
  const habitIds = habits.map((habit) => habit.id);

  const followUpDays = Number(raw.followUpDays);
  return {
    version: STATE_VERSION,
    habits,
    checkins: normalizeCheckins(raw.checkins, habitIds),
    applications: Array.isArray(raw.applications)
      ? raw.applications.map(normalizeApplication).filter(Boolean)
      : [],
    followUpDays:
      Number.isFinite(followUpDays) && followUpDays >= 0
        ? Math.round(followUpDays)
        : DEFAULT_FOLLOW_UP_DAYS,
    timeLogs: Array.isArray(raw.timeLogs)
      ? raw.timeLogs.map(normalizeTimeLog).filter(Boolean)
      : [],
  };
}

export function serializeBackup(state) {
  return `${JSON.stringify(normalizeState(state), null, 2)}\n`;
}

export function parseBackup(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Backup is not valid JSON.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Backup must be a JSON object.");
  }
  return normalizeState(parsed);
}

export function loadState(storage = globalThis.localStorage) {
  if (!storage) return createDefaultState();
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return createDefaultState();
  try {
    return parseBackup(raw);
  } catch {
    return createDefaultState();
  }
}

export function saveState(state, storage = globalThis.localStorage) {
  if (!storage) return;
  storage.setItem(STORAGE_KEY, serializeBackup(state));
}
