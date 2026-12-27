import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { applicationsToCsv, escapeCsv } from "../public/js/csv.js";

describe("csv", () => {
  it("leaves simple values unquoted", () => {
    assert.equal(escapeCsv("Northwind"), "Northwind");
    assert.equal(escapeCsv(""), "");
    assert.equal(escapeCsv(null), "");
  });

  it("quotes commas, quotes, and newlines", () => {
    assert.equal(escapeCsv("Acme, Inc"), '"Acme, Inc"');
    assert.equal(escapeCsv('He said "hi"'), '"He said ""hi"""');
    assert.equal(escapeCsv("line1\nline2"), '"line1\nline2"');
  });

  it("serializes applications with a header row", () => {
    const csv = applicationsToCsv([
      {
        company: "Acme, Inc",
        role: "Analyst",
        status: "Applied",
        dateApplied: "2026-12-20",
        lastContact: "2026-12-21",
        link: "https://example.com/jobs/1",
        notes: 'Ping "Sam"',
      },
    ]);
    assert.equal(
      csv,
      [
        "company,role,status,dateApplied,lastContact,link,notes",
        '"Acme, Inc",Analyst,Applied,2026-12-20,2026-12-21,https://example.com/jobs/1,"Ping ""Sam"""',
        "",
      ].join("\n"),
    );
  });

  it("emits only the header when there are no applications", () => {
    assert.equal(applicationsToCsv([]), "company,role,status,dateApplied,lastContact,link,notes\n");
  });
});
