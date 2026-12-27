import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  daysSinceContact,
  followUpDue,
  lastTouchDate,
  needsFollowUp,
  statusCounts,
} from "../public/js/followups.js";

const applied = {
  company: "Northwind",
  role: "Ops Engineer",
  status: "Applied",
  dateApplied: "2026-12-18",
  lastContact: "2026-12-20",
};

describe("follow-ups", () => {
  it("prefers last contact over the applied date", () => {
    assert.equal(lastTouchDate(applied), "2026-12-20");
    assert.equal(lastTouchDate({ ...applied, lastContact: "" }), "2026-12-18");
  });

  it("flags applications at or beyond the threshold", () => {
    assert.equal(daysSinceContact(applied, "2026-12-27"), 7);
    assert.equal(needsFollowUp(applied, "2026-12-27", 7), true);
    assert.equal(needsFollowUp(applied, "2026-12-26", 7), false);
  });

  it("does not flag closed statuses", () => {
    assert.equal(needsFollowUp({ ...applied, status: "Offer" }, "2026-12-27", 7), false);
    assert.equal(needsFollowUp({ ...applied, status: "Rejected" }, "2026-12-27", 7), false);
  });

  it("still watches Interview and Ghosted roles", () => {
    assert.equal(needsFollowUp({ ...applied, status: "Interview" }, "2026-12-27", 7), true);
    assert.equal(needsFollowUp({ ...applied, status: "Ghosted" }, "2026-12-27", 7), true);
  });

  it("filters the due list and counts statuses", () => {
    const applications = [
      applied,
      { ...applied, company: "Fresh", lastContact: "2026-12-26" },
      { ...applied, company: "Closed", status: "Rejected" },
    ];
    assert.deepEqual(
      followUpDue(applications, "2026-12-27", 7).map((item) => item.company),
      ["Northwind"],
    );
    assert.deepEqual(statusCounts(applications), {
      Applied: 2,
      Interview: 0,
      Offer: 0,
      Rejected: 1,
      Ghosted: 0,
    });
  });
});
