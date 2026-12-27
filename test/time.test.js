import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { dailyTotals, weeklyTotals } from "../public/js/time.js";

const logs = [
  { date: "2026-12-27", category: "Job Hunt", minutes: 45 },
  { date: "2026-12-27", category: "WQU Labs", minutes: 90 },
  { date: "2026-12-22", category: "Ops Projects", minutes: 30 },
  { date: "2026-12-20", category: "Content", minutes: 20 },
];

describe("time logs", () => {
  it("totals a single day by category", () => {
    const daily = dailyTotals(logs, "2026-12-27");
    assert.equal(daily.total, 135);
    assert.equal(daily.byCategory["Job Hunt"], 45);
    assert.equal(daily.byCategory["WQU Labs"], 90);
    assert.equal(daily.byCategory.Content, 0);
  });

  it("totals a rolling 7-day window", () => {
    const weekly = weeklyTotals(logs, "2026-12-27");
    assert.equal(weekly.start, "2026-12-21");
    assert.equal(weekly.end, "2026-12-27");
    assert.equal(weekly.total, 165);
    assert.equal(weekly.byCategory["Ops Projects"], 30);
    assert.equal(weekly.byCategory.Content, 0);
  });
});
