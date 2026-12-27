import { addDays, formatLongDate, formatMinutes, lastNDays } from "./dates.js";
import { followUpDue, statusCounts } from "./followups.js";
import { dayCompletion, habitStreaks, heatmap, overallStreaks } from "./streaks.js";
import { dailyTotals, weeklyTotals } from "./time.js";

function checkbox(done) {
  return done ? "[x]" : "[ ]";
}

function categoryLines(byCategory) {
  return Object.entries(byCategory)
    .map(([category, minutes]) => `- ${category}: ${formatMinutes(minutes)}`)
    .join("\n");
}

function pipelineLines(applications, today, followUpDays) {
  const counts = statusCounts(applications);
  const due = followUpDue(applications, today, followUpDays);
  const lines = [
    `- Follow-ups due (≥ ${followUpDays} days): ${due.length}`,
    `- Applied: ${counts.Applied} | Interview: ${counts.Interview} | Offer: ${counts.Offer} | Rejected: ${counts.Rejected} | Ghosted: ${counts.Ghosted}`,
  ];
  if (due.length) {
    lines.push("- Due now:");
    for (const application of due) {
      lines.push(`  - ${application.company} — ${application.role} (${application.status})`);
    }
  }
  return lines.join("\n");
}

export function dailyStandup({
  date,
  habits,
  checkins,
  applications,
  timeLogs,
  followUpDays,
}) {
  const completion = dayCompletion(habits, checkins, date);
  const streaks = overallStreaks(habits, checkins, date);
  const focus = dailyTotals(timeLogs, date);
  const habitLines = habits.length
    ? habits
        .map((habit) => {
          const done = Boolean(checkins?.[date]?.[habit.id]);
          const streak = habitStreaks(habit.id, checkins, date);
          return `- ${checkbox(done)} ${habit.name} (streak ${streak.current})`;
        })
        .join("\n")
    : "- No habits defined";

  const focusLogs = focus.logs.length
    ? focus.logs
        .map((log) => `- ${log.category}: ${formatMinutes(log.minutes)}${log.note ? ` — ${log.note}` : ""}`)
        .join("\n")
    : "- No time blocks logged";

  return [
    `# Daily standup — ${formatLongDate(date)}`,
    "",
    "## Habits",
    habitLines,
    `Completed ${completion.done}/${completion.total}. Current streak: ${streaks.current}. Longest: ${streaks.longest}.`,
    "",
    "## Focus time",
    categoryLines(focus.byCategory),
    `Total: ${formatMinutes(focus.total)}`,
    "",
    "## Time blocks",
    focusLogs,
    "",
    "## Job pipeline",
    pipelineLines(applications, date, followUpDays),
    "",
  ].join("\n");
}

export function weeklyRecap({
  today,
  habits,
  checkins,
  applications,
  timeLogs,
  followUpDays,
}) {
  const start = addDays(today, -6);
  const days = lastNDays(today, 7);
  const streaks = overallStreaks(habits, checkins, today);
  const weekHeat = heatmap(habits, checkins, today, 7);
  const fullDays = weekHeat.filter((day) => day.complete).length;
  const focus = weeklyTotals(timeLogs, today);

  const habitLines = habits.length
    ? habits
        .map((habit) => {
          const doneDays = days.filter((date) => checkins?.[date]?.[habit.id]).length;
          return `- ${habit.name}: ${doneDays}/7 days`;
        })
        .join("\n")
    : "- No habits defined";

  const newApps = (applications || []).filter(
    (application) => application.dateApplied >= start && application.dateApplied <= today,
  );

  const newAppLines = newApps.length
    ? newApps.map((application) => `- ${application.company} — ${application.role} (${application.status})`).join("\n")
    : "- None logged this week";

  return [
    `# Weekly recap — ${start} to ${today}`,
    "",
    "## Habits",
    habitLines,
    `Full-completion days: ${fullDays}/7. Current streak: ${streaks.current}. Longest: ${streaks.longest}.`,
    "",
    "## Focus time",
    categoryLines(focus.byCategory),
    `Total: ${formatMinutes(focus.total)}`,
    "",
    "## Applications added",
    newAppLines,
    "",
    "## Job pipeline",
    pipelineLines(applications, today, followUpDays),
    "",
  ].join("\n");
}
