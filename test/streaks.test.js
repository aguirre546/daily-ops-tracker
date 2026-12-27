import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  completedDates,
  currentStreak,
  dayCompletion,
  habitStreaks,
  heatmap,
  longestStreak,
  overallStreaks,
} from "../public/js/streaks.js";

const habits = [
  { id: "a", name: "Apply" },
  { id: "b", name: "Lab" },
];

describe("streaks", () => {
  it("counts a current streak that includes today", () => {
    assert.equal(currentStreak(["2026-12-25", "2026-12-26", "2026-12-27"], "2026-12-27"), 3);
  });

  it("keeps yesterday's streak alive when today is still open", () => {
    assert.equal(currentStreak(["2026-12-25", "2026-12-26"], "2026-12-27"), 2);
  });

  it("returns zero when the streak is broken before yesterday", () => {
    assert.equal(currentStreak(["2026-12-24", "2026-12-25"], "2026-12-27"), 0);
  });

  it("finds the longest consecutive run across gaps", () => {
    assert.equal(
      longestStreak(["2026-12-01", "2026-12-02", "2026-12-04", "2026-12-05", "2026-12-06"]),
      3,
    );
    assert.equal(longestStreak([]), 0);
  });

  it("treats a day as complete only when every habit is checked", () => {
    const checkins = {
      "2026-12-26": { a: true, b: true },
      "2026-12-27": { a: true },
    };
    assert.equal(dayCompletion(habits, checkins, "2026-12-26").complete, true);
    assert.equal(dayCompletion(habits, checkins, "2026-12-27").complete, false);
    assert.deepEqual(completedDates(habits, checkins), ["2026-12-26"]);
  });

  it("computes overall and per-habit streaks", () => {
    const checkins = {
      "2026-12-25": { a: true, b: true },
      "2026-12-26": { a: true, b: true },
      "2026-12-27": { a: true },
    };
    assert.deepEqual(overallStreaks(habits, checkins, "2026-12-27"), {
      current: 2,
      longest: 2,
      completedDates: ["2026-12-25", "2026-12-26"],
    });
    assert.deepEqual(habitStreaks("a", checkins, "2026-12-27"), { current: 3, longest: 3 });
    assert.deepEqual(habitStreaks("b", checkins, "2026-12-27"), { current: 2, longest: 2 });
  });

  it("builds a 14-day heatmap ending today", () => {
    const checkins = {
      "2026-12-27": { a: true, b: true },
      "2026-12-26": { a: true },
    };
    const cells = heatmap(habits, checkins, "2026-12-27", 14);
    assert.equal(cells.length, 14);
    assert.equal(cells[0].date, "2026-12-14");
    assert.equal(cells.at(-1).date, "2026-12-27");
    assert.equal(cells.at(-1).ratio, 1);
    assert.equal(cells.at(-2).ratio, 0.5);
    assert.equal(cells[0].ratio, 0);
  });
});
