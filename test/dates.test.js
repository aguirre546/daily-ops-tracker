import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  diffDays,
  formatMinutes,
  isIsoDate,
  lastNDays,
  todayISO,
} from "../public/js/dates.js";

describe("dates", () => {
  it("formats a local Date as YYYY-MM-DD", () => {
    assert.equal(todayISO(new Date(2026, 11, 27, 23, 15)), "2026-12-27");
  });

  it("validates real calendar dates", () => {
    assert.equal(isIsoDate("2026-12-27"), true);
    assert.equal(isIsoDate("2026-02-29"), false);
    assert.equal(isIsoDate("12-27-2026"), false);
  });

  it("adds and diffs calendar days across month boundaries", () => {
    assert.equal(addDays("2026-12-27", 5), "2027-01-01");
    assert.equal(addDays("2026-03-01", -1), "2026-02-28");
    assert.equal(diffDays("2026-12-20", "2026-12-27"), 7);
  });

  it("returns the last N days including today", () => {
    assert.deepEqual(lastNDays("2026-12-27", 3), ["2026-12-25", "2026-12-26", "2026-12-27"]);
  });

  it("formats minute totals", () => {
    assert.equal(formatMinutes(45), "45m");
    assert.equal(formatMinutes(60), "1h");
    assert.equal(formatMinutes(135), "2h 15m");
  });
});
