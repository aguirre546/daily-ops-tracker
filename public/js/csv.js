export const APPLICATION_CSV_HEADERS = [
  "company",
  "role",
  "status",
  "dateApplied",
  "lastContact",
  "link",
  "notes",
];

export function escapeCsv(value) {
  const text = value == null ? "" : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function applicationsToCsv(applications) {
  const rows = [APPLICATION_CSV_HEADERS.join(",")];
  for (const application of applications || []) {
    rows.push(
      APPLICATION_CSV_HEADERS.map((header) => escapeCsv(application?.[header])).join(","),
    );
  }
  return `${rows.join("\n")}\n`;
}
