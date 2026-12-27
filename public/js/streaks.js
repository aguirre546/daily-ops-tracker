import { addDays, lastNDays } from "./dates.js";

export function isHabitChecked(checkins, date, habitId) {
  return Boolean(checkins?.[date]?.[habitId]);
}

export function dayCompletion(habits, checkins, date) {
  const total = habits.length;
  const done = habits.filter((habit) => isHabitChecked(checkins, date, habit.id)).length;
  return {
    date,
    done,
    total,
    ratio: total === 0 ? 0 : done / total,
    complete: total > 0 && done === total,
  };
}

export function completedDates(habits, checkins) {
  if (!habits.length) return [];
  return Object.keys(checkins || {})
    .filter((date) => dayCompletion(habits, checkins, date).complete)
    .sort();
}

export function habitCompletedDates(habitId, checkins) {
  return Object.keys(checkins || {})
    .filter((date) => isHabitChecked(checkins, date, habitId))
    .sort();
}

/**
 * Current streak of consecutive completed days.
 * If today is not yet complete, the streak may still continue from yesterday.
 */
export function currentStreak(dates, today) {
  const set = new Set(dates);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function longestStreak(dates) {
  const sorted = [...new Set(dates)].sort();
  let best = 0;
  let run = 0;
  let previous = null;

  for (const date of sorted) {
    if (previous && addDays(previous, 1) === date) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    previous = date;
  }

  return best;
}

export function overallStreaks(habits, checkins, today) {
  const dates = completedDates(habits, checkins);
  return {
    current: currentStreak(dates, today),
    longest: longestStreak(dates),
    completedDates: dates,
  };
}

export function habitStreaks(habitId, checkins, today) {
  const dates = habitCompletedDates(habitId, checkins);
  return {
    current: currentStreak(dates, today),
    longest: longestStreak(dates),
  };
}

export function heatmap(habits, checkins, today, days = 14) {
  return lastNDays(today, days).map((date) => dayCompletion(habits, checkins, date));
}
