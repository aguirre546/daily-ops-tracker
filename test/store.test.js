import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createDefaultState,
  normalizeState,
  parseBackup,
  serializeBackup,
} from "../public/js/store.js";

describe("store", () => {
  it("seeds the default daily habits", () => {
    const state = createDefaultState(new Date(2026, 11, 27));
    assert.deepEqual(
      state.habits.map((habit) => habit.name),
      ["Apply to 2 roles", "WQU Lab session", "1 GitHub commit"],
    );
    assert.equal(state.followUpDays, 7);
  });

  it("round-trips a backup through JSON", () => {
    const original = createDefaultState(new Date(2026, 11, 27));
    original.applications.push({
      id: "app-1",
      company: "Northwind",
      role: "Ops Engineer",
      status: "Applied",
      dateApplied: "2026-12-20",
      lastContact: "2026-12-21",
      link: "https://example.com",
      notes: "Referred",
    });
    original.checkins["2026-12-27"] = { "habit-apply": true };
    const restored = parseBackup(serializeBackup(original));
    assert.equal(restored.applications[0].company, "Northwind");
    assert.equal(restored.checkins["2026-12-27"]["habit-apply"], true);
    assert.equal(restored.habits.length, 3);
  });

  it("rejects invalid backup JSON", () => {
    assert.throws(() => parseBackup("not-json"), /valid JSON/);
    assert.throws(() => parseBackup("[]"), /JSON object/);
  });

  it("drops malformed records while keeping valid ones", () => {
    const state = normalizeState({
      habits: [{ id: "h1", name: "Ship it" }, { name: "" }],
      applications: [
        { company: "Ok", role: "Role", status: "Nope", dateApplied: "bad" },
        { company: "", role: "Missing company" },
      ],
      timeLogs: [
        { date: "2026-12-27", category: "Content", minutes: 25 },
        { date: "2026-12-27", category: "Content", minutes: 0 },
      ],
      followUpDays: 10,
    });
    assert.equal(state.habits.length, 1);
    assert.equal(state.applications.length, 1);
    assert.equal(state.applications[0].status, "Applied");
    assert.equal(state.timeLogs.length, 1);
    assert.equal(state.followUpDays, 10);
  });
});
