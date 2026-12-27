import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { dailyStandup, weeklyRecap } from "../public/js/recap.js";

const habits = [
  { id: "habit-apply", name: "Apply to 2 roles" },
  { id: "habit-wqu", name: "WQU Lab session" },
];

const checkins = {
  "2026-12-26": { "habit-apply": true, "habit-wqu": true },
  "2026-12-27": { "habit-apply": true },
};

const applications = [
  {
    company: "Northwind",
    role: "Ops Engineer",
    status: "Applied",
    dateApplied: "2026-12-18",
    lastContact: "2026-12-20",
  },
  {
    company: "Contoso",
    role: "Analyst",
    status: "Interview",
    dateApplied: "2026-12-26",
    lastContact: "2026-12-26",
  },
];

const timeLogs = [
  { date: "2026-12-27", category: "Job Hunt", minutes: 50, note: "Two applications" },
  { date: "2026-12-25", category: "WQU Labs", minutes: 80, note: "" },
];

describe("markdown recaps", () => {
  it("builds a paste-ready daily standup", () => {
    const markdown = dailyStandup({
      date: "2026-12-27",
      habits,
      checkins,
      applications,
      timeLogs,
      followUpDays: 7,
    });
    assert.match(markdown, /^# Daily standup — /);
    assert.match(markdown, /- \[x\] Apply to 2 roles/);
    assert.match(markdown, /- \[ \] WQU Lab session/);
    assert.match(markdown, /Job Hunt: 50m/);
    assert.match(markdown, /## Time blocks/);
    assert.match(markdown, /Two applications/);
    assert.match(markdown, /Northwind — Ops Engineer \(Applied\)/);
    assert.match(markdown, /Follow-ups due \(≥ 7 days\): 1/);
  });

  it("builds a weekly recap with habit rates and new applications", () => {
    const markdown = weeklyRecap({
      today: "2026-12-27",
      habits,
      checkins,
      applications,
      timeLogs,
      followUpDays: 7,
    });
    assert.match(markdown, /^# Weekly recap — 2026-12-21 to 2026-12-27/);
    assert.match(markdown, /Apply to 2 roles: 2\/7 days/);
    assert.match(markdown, /WQU Lab session: 1\/7 days/);
    assert.match(markdown, /WQU Labs: 1h 20m/);
    assert.match(markdown, /## Applications added\n- Contoso — Analyst \(Interview\)/);
    assert.doesNotMatch(markdown, /## Applications added\n- Northwind/);
  });
});
