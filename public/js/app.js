import { applicationsToCsv } from "./csv.js";
import { formatLongDate, formatMinutes, todayISO, weekdayShort } from "./dates.js";
import {
  APPLICATION_STATUSES,
  daysSinceContact,
  followUpDue,
  needsFollowUp,
  statusCounts,
} from "./followups.js";
import { dailyStandup, weeklyRecap } from "./recap.js";
import { habitStreaks, heatmap, overallStreaks } from "./streaks.js";
import {
  createDefaultState,
  createId,
  loadState,
  parseBackup,
  saveState,
  serializeBackup,
} from "./store.js";
import { FOCUS_CATEGORIES, dailyTotals, weeklyTotals } from "./time.js";

const state = loadState();
let checkinDate = todayISO();
let followUpOnly = false;
let editingApplicationId = null;

const els = {
  todayLabel: document.querySelector("#today-label"),
  checkinDate: document.querySelector("#checkin-date"),
  jumpToday: document.querySelector("#jump-today"),
  habitList: document.querySelector("#habit-list"),
  habitForm: document.querySelector("#habit-form"),
  habitName: document.querySelector("#habit-name"),
  streakStats: document.querySelector("#streak-stats"),
  heatmap: document.querySelector("#heatmap"),
  followupDays: document.querySelector("#followup-days"),
  filterFollowups: document.querySelector("#filter-followups"),
  pipelineStats: document.querySelector("#pipeline-stats"),
  applicationForm: document.querySelector("#application-form"),
  applicationId: document.querySelector("#application-id"),
  appCompany: document.querySelector("#app-company"),
  appRole: document.querySelector("#app-role"),
  appStatus: document.querySelector("#app-status"),
  appApplied: document.querySelector("#app-applied"),
  appContact: document.querySelector("#app-contact"),
  appLink: document.querySelector("#app-link"),
  appNotes: document.querySelector("#app-notes"),
  applicationSubmit: document.querySelector("#application-submit"),
  applicationCancel: document.querySelector("#application-cancel"),
  applicationRows: document.querySelector("#application-rows"),
  applicationEmpty: document.querySelector("#application-empty"),
  timeForm: document.querySelector("#time-form"),
  timeDate: document.querySelector("#time-date"),
  timeCategory: document.querySelector("#time-category"),
  timeMinutes: document.querySelector("#time-minutes"),
  timeNote: document.querySelector("#time-note"),
  timeTotals: document.querySelector("#time-totals"),
  timeLogList: document.querySelector("#time-log-list"),
  focusStats: document.querySelector("#focus-stats"),
  exportCsv: document.querySelector("#export-csv"),
  copyDaily: document.querySelector("#copy-daily"),
  copyWeekly: document.querySelector("#copy-weekly"),
  exportJson: document.querySelector("#export-json"),
  importJson: document.querySelector("#import-json"),
  recapPreview: document.querySelector("#recap-preview"),
  toast: document.querySelector("#toast"),
};

function persist() {
  saveState(state);
}

function toast(message) {
  els.toast.hidden = false;
  els.toast.textContent = message;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2400);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeHref(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
  } catch {
    return "";
  }
  return "";
}

function download(filename, contents, type) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  document.body.append(area);
  area.select();
  document.execCommand("copy");
  area.remove();
}

function heatLevel(ratio) {
  if (ratio <= 0) return 0;
  if (ratio < 0.34) return 1;
  if (ratio < 0.67) return 2;
  if (ratio < 1) return 3;
  return 4;
}

function recapInput() {
  return {
    date: todayISO(),
    today: todayISO(),
    habits: state.habits,
    checkins: state.checkins,
    applications: state.applications,
    timeLogs: state.timeLogs,
    followUpDays: state.followUpDays,
  };
}

function renderHeader() {
  const today = todayISO();
  els.todayLabel.textContent = formatLongDate(today);
  els.checkinDate.value = checkinDate;
  els.followupDays.value = String(state.followUpDays);
  els.timeDate.value = els.timeDate.value || today;
  els.appApplied.value = els.appApplied.value || today;
}

function renderStreaks() {
  const today = todayISO();
  const streaks = overallStreaks(state.habits, state.checkins, today);
  const due = followUpDue(state.applications, today, state.followUpDays);
  els.streakStats.innerHTML = `
    <div class="stat"><b>${streaks.current}</b><span>Current streak</span></div>
    <div class="stat"><b>${streaks.longest}</b><span>Longest streak</span></div>
    <div class="stat"><b>${due.length}</b><span>Follow-ups due</span></div>
  `;
}

function renderHabits() {
  if (!state.habits.length) {
    els.habitList.innerHTML = `<li class="empty">Add a daily habit to start a streak.</li>`;
    return;
  }

  els.habitList.innerHTML = state.habits
    .map((habit) => {
      const done = Boolean(state.checkins[checkinDate]?.[habit.id]);
      const streak = habitStreaks(habit.id, state.checkins, todayISO());
      return `
        <li class="habit-item ${done ? "done" : ""}">
          <button type="button" class="habit-toggle" data-habit-id="${escapeHtml(habit.id)}" aria-pressed="${done}">
            <span class="check" aria-hidden="true">${done ? "✓" : ""}</span>
            <span>
              <strong>${escapeHtml(habit.name)}</strong>
              <div class="habit-meta">current ${streak.current} · longest ${streak.longest}</div>
            </span>
          </button>
          <button type="button" class="icon-btn" data-remove-habit="${escapeHtml(habit.id)}">Remove</button>
        </li>
      `;
    })
    .join("");
}

function renderHeatmap() {
  const cells = heatmap(state.habits, state.checkins, todayISO(), 14);
  els.heatmap.innerHTML = cells
    .map((cell) => {
      const day = cell.date.slice(-2);
      const active = cell.date === checkinDate ? "active" : "";
      return `
        <button
          type="button"
          class="heat-cell ${active}"
          data-level="${heatLevel(cell.ratio)}"
          data-heat-date="${cell.date}"
          title="${cell.date}: ${cell.done}/${cell.total} · ${weekdayShort(cell.date)}"
        >${day}</button>
      `;
    })
    .join("");
}

function renderPipelineStats() {
  const today = todayISO();
  const counts = statusCounts(state.applications);
  const due = followUpDue(state.applications, today, state.followUpDays);
  els.pipelineStats.innerHTML = `
    <div class="stat"><b>${state.applications.length}</b><span>Tracked</span></div>
    <div class="stat"><b>${counts.Interview}</b><span>Interview</span></div>
    <div class="stat"><b>${due.length}</b><span>Need follow-up</span></div>
  `;
  els.filterFollowups.setAttribute("aria-pressed", String(followUpOnly));
  els.filterFollowups.textContent = followUpOnly ? "Show all applications" : "Show follow-ups due";
}

function renderApplications() {
  const today = todayISO();
  const rows = followUpOnly
    ? followUpDue(state.applications, today, state.followUpDays)
    : state.applications;

  els.applicationEmpty.hidden = rows.length > 0;
  els.applicationEmpty.textContent = followUpOnly
    ? "No applications currently need a follow-up."
    : "No applications yet. Add the first role above.";

  els.applicationRows.innerHTML = rows
    .map((application) => {
      const due = needsFollowUp(application, today, state.followUpDays);
      const days = daysSinceContact(application, today);
      const href = safeHref(application.link);
      const company = href
        ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(application.company)}</a>`
        : escapeHtml(application.company);
      const follow = due
        ? `<span class="due-flag">${Number.isFinite(days) ? `${days}d` : "—"} · due</span>`
        : Number.isFinite(days)
          ? `${days}d ago`
          : "—";
      return `
        <tr class="${due ? "due" : ""}">
          <td data-label="Company">${company}<div class="habit-meta">${escapeHtml(application.notes)}</div></td>
          <td data-label="Role">${escapeHtml(application.role)}</td>
          <td data-label="Status"><span class="status" data-status="${escapeHtml(application.status)}">${escapeHtml(application.status)}</span></td>
          <td data-label="Applied">${escapeHtml(application.dateApplied)}</td>
          <td data-label="Last contact">${escapeHtml(application.lastContact || "—")}</td>
          <td data-label="Follow-up">${follow}</td>
          <td>
            <div class="row-actions">
              <button type="button" class="icon-btn" data-edit-app="${escapeHtml(application.id)}">Edit</button>
              <button type="button" class="icon-btn" data-remove-app="${escapeHtml(application.id)}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function totalsCard(title, totals) {
  const items = FOCUS_CATEGORIES.map(
    (category) => `<li><span>${category}</span><b>${formatMinutes(totals.byCategory[category])}</b></li>`,
  ).join("");
  return `
    <article class="total-card">
      <h3>${title}</h3>
      <ul>${items}</ul>
      <p class="lede">Total ${formatMinutes(totals.total)}</p>
    </article>
  `;
}

function renderFocus() {
  const today = todayISO();
  const daily = dailyTotals(state.timeLogs, today);
  const weekly = weeklyTotals(state.timeLogs, today);
  els.focusStats.innerHTML = `
    <div class="stat"><b>${formatMinutes(daily.total)}</b><span>Today</span></div>
    <div class="stat"><b>${formatMinutes(weekly.total)}</b><span>Last 7 days</span></div>
  `;
  els.timeTotals.innerHTML = `${totalsCard("Today", daily)}${totalsCard("Last 7 days", weekly)}`;

  const recent = [...state.timeLogs].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 12);
  els.timeLogList.innerHTML = recent.length
    ? recent
        .map(
          (log) => `
            <li class="log-item">
              <div>
                <strong>${escapeHtml(log.category)}</strong>
                <div class="habit-meta">${escapeHtml(log.date)} · ${formatMinutes(log.minutes)}${log.note ? ` · ${escapeHtml(log.note)}` : ""}</div>
              </div>
              <button type="button" class="icon-btn" data-remove-log="${escapeHtml(log.id)}">Remove</button>
            </li>
          `,
        )
        .join("")
    : `<li class="empty">No time blocks yet. Log a session above.</li>`;
}

function renderRecap() {
  els.recapPreview.textContent = dailyStandup(recapInput());
}

function render() {
  renderHeader();
  renderStreaks();
  renderHabits();
  renderHeatmap();
  renderPipelineStats();
  renderApplications();
  renderFocus();
  renderRecap();
}

function resetApplicationForm() {
  editingApplicationId = null;
  els.applicationForm.reset();
  els.applicationId.value = "";
  els.appApplied.value = todayISO();
  els.appStatus.value = APPLICATION_STATUSES[0];
  els.applicationSubmit.textContent = "Add application";
  els.applicationCancel.hidden = true;
}

function fillApplicationForm(application) {
  editingApplicationId = application.id;
  els.applicationId.value = application.id;
  els.appCompany.value = application.company;
  els.appRole.value = application.role;
  els.appStatus.value = application.status;
  els.appApplied.value = application.dateApplied;
  els.appContact.value = application.lastContact || "";
  els.appLink.value = application.link || "";
  els.appNotes.value = application.notes || "";
  els.applicationSubmit.textContent = "Save application";
  els.applicationCancel.hidden = false;
  els.appCompany.focus();
}

els.jumpToday.addEventListener("click", () => {
  checkinDate = todayISO();
  render();
});

els.checkinDate.addEventListener("change", () => {
  checkinDate = els.checkinDate.value || todayISO();
  render();
});

els.habitList.addEventListener("click", (event) => {
  const toggle = event.target.closest("[data-habit-id]");
  const remove = event.target.closest("[data-remove-habit]");
  if (toggle) {
    const habitId = toggle.getAttribute("data-habit-id");
    const day = { ...(state.checkins[checkinDate] || {}) };
    if (day[habitId]) delete day[habitId];
    else day[habitId] = true;
    if (Object.keys(day).length) state.checkins[checkinDate] = day;
    else delete state.checkins[checkinDate];
    persist();
    render();
  }
  if (remove) {
    const habitId = remove.getAttribute("data-remove-habit");
    state.habits = state.habits.filter((habit) => habit.id !== habitId);
    persist();
    render();
  }
});

els.habitForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = els.habitName.value.trim();
  if (!name) return;
  state.habits.push({ id: createId("habit"), name, createdAt: todayISO() });
  els.habitName.value = "";
  persist();
  render();
});

els.heatmap.addEventListener("click", (event) => {
  const cell = event.target.closest("[data-heat-date]");
  if (!cell) return;
  checkinDate = cell.getAttribute("data-heat-date");
  render();
});

els.followupDays.addEventListener("change", () => {
  const value = Math.max(0, Math.round(Number(els.followupDays.value) || 0));
  state.followUpDays = value;
  persist();
  render();
});

els.filterFollowups.addEventListener("click", () => {
  followUpOnly = !followUpOnly;
  render();
});

els.applicationForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const payload = {
    company: els.appCompany.value.trim(),
    role: els.appRole.value.trim(),
    status: els.appStatus.value,
    dateApplied: els.appApplied.value,
    lastContact: els.appContact.value,
    link: els.appLink.value.trim(),
    notes: els.appNotes.value.trim(),
  };
  if (!payload.company || !payload.role || !payload.dateApplied) return;

  if (editingApplicationId) {
    state.applications = state.applications.map((application) =>
      application.id === editingApplicationId ? { ...application, ...payload } : application,
    );
  } else {
    state.applications.unshift({ id: createId("app"), ...payload });
  }
  persist();
  resetApplicationForm();
  render();
});

els.applicationCancel.addEventListener("click", () => {
  resetApplicationForm();
});

els.applicationRows.addEventListener("click", (event) => {
  const edit = event.target.closest("[data-edit-app]");
  const remove = event.target.closest("[data-remove-app]");
  if (edit) {
    const application = state.applications.find((item) => item.id === edit.getAttribute("data-edit-app"));
    if (application) fillApplicationForm(application);
  }
  if (remove) {
    const id = remove.getAttribute("data-remove-app");
    state.applications = state.applications.filter((application) => application.id !== id);
    if (editingApplicationId === id) resetApplicationForm();
    persist();
    render();
  }
});

els.timeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const minutes = Math.round(Number(els.timeMinutes.value));
  if (!els.timeDate.value || !Number.isFinite(minutes) || minutes <= 0) return;
  state.timeLogs.unshift({
    id: createId("log"),
    date: els.timeDate.value,
    category: els.timeCategory.value,
    minutes,
    note: els.timeNote.value.trim(),
  });
  els.timeMinutes.value = "";
  els.timeNote.value = "";
  persist();
  render();
});

els.timeLogList.addEventListener("click", (event) => {
  const remove = event.target.closest("[data-remove-log]");
  if (!remove) return;
  const id = remove.getAttribute("data-remove-log");
  state.timeLogs = state.timeLogs.filter((log) => log.id !== id);
  persist();
  render();
});

els.exportCsv.addEventListener("click", () => {
  download(`applications-${todayISO()}.csv`, applicationsToCsv(state.applications), "text/csv;charset=utf-8");
  toast("Applications CSV downloaded");
});

els.copyDaily.addEventListener("click", async () => {
  const text = dailyStandup(recapInput());
  els.recapPreview.textContent = text;
  await copyText(text);
  toast("Daily standup copied");
});

els.copyWeekly.addEventListener("click", async () => {
  const text = weeklyRecap(recapInput());
  els.recapPreview.textContent = text;
  await copyText(text);
  toast("Weekly recap copied");
});

els.exportJson.addEventListener("click", () => {
  download(`daily-ops-backup-${todayISO()}.json`, serializeBackup(state), "application/json");
  toast("JSON backup downloaded");
});

els.importJson.addEventListener("change", async () => {
  const file = els.importJson.files?.[0];
  els.importJson.value = "";
  if (!file) return;
  try {
    const imported = parseBackup(await file.text());
    Object.assign(state, imported);
    persist();
    resetApplicationForm();
    render();
    toast("Backup restored");
  } catch (error) {
    toast(error.message || "Could not import backup");
  }
});

if (!state.habits.length) {
  Object.assign(state, createDefaultState());
  persist();
}

resetApplicationForm();
render();
