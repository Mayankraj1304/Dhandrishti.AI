import { DEFAULT_PROFILE, compareScenarios, createForecast, parseCsv } from "./src/forecast.mjs";

const STORAGE_KEY = "dhandrishti.mvp.session.v1";
const money = (value) => `${value < 0 ? "-" : ""}Rs ${Math.abs(Math.round(value)).toLocaleString("en-IN")}`;
const shortMoney = (value) => {
  const abs = Math.abs(value);
  if (abs >= 100000) return `${value < 0 ? "-" : ""}Rs ${(abs / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `${value < 0 ? "-" : ""}Rs ${(abs / 1000).toFixed(0)}k`;
  return money(value);
};
const dateLabel = (date) => date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

let transactions = [];
let baseline;
let current;
let consentActive = true;
let auditLog = [];
let lastCaseNote = "";
let hindi = false;

const translations = {
  "Overview": "Saransh",
  "Cash ledger": "Cash bahi",
  "Forecast": "Purvanuman",
  "Risk flags": "Jokhim sanket",
  "Scenario lab": "Scenario lab",
  "Partner view": "Partner view"
};

async function boot() {
  const response = await fetch("./data/demo_transactions.csv", { cache: "no-store" });
  transactions = parseCsv(await response.text());
  restoreSession();
  baseline = createForecast({ transactions });
  current = baseline;
  recordAudit("Demo ledger loaded", `${transactions.length} records available in this browser session.`);
  renderAll();
  bindEvents();
}

function restoreSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    consentActive = saved.consentActive !== false;
    auditLog = Array.isArray(saved.auditLog) ? saved.auditLog.slice(-20) : [];
    lastCaseNote = saved.lastCaseNote || "";
  } catch {
    consentActive = true;
    auditLog = [];
  }
}

function persistSession() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ consentActive, auditLog: auditLog.slice(-20), lastCaseNote }));
}

function recordAudit(action, detail) {
  auditLog.unshift({ action, detail, at: new Date().toISOString() });
  auditLog = auditLog.slice(0, 20);
  persistSession();
  renderAudit();
}

function renderAll() {
  renderConsentState();
  renderMetrics();
  renderChart(document.querySelector("#overviewChart"), current.points, { compact: true });
  renderChart(document.querySelector("#forecastChart"), current.points, { detailed: true });
  renderLedger();
  renderDiagnostics();
  renderRisks();
  renderScenario();
  renderAudit();
  renderCaseNote();
}

function renderConsentState() {
  document.body.classList.toggle("consent-revoked", !consentActive);
  document.querySelector("#consentState").textContent = consentActive ? "Consent active" : "Consent revoked";
  document.querySelector("#consentPurpose").textContent = consentActive ? "Purpose: cash-flow guidance" : "Upload and forecast disabled";
  document.querySelector("#consentToggle").textContent = consentActive ? "Revoke" : "Restore";
}

function renderMetrics() {
  const min = current.points.reduce((low, point) => point.p50 < low.p50 ? point : low, current.points[0]);
  document.querySelector("#currentCash").textContent = money(DEFAULT_PROFILE.openingBalance);
  document.querySelector("#lowestCash").textContent = money(min.p50);
  document.querySelector("#lowestCashWeek").textContent = `Week ${min.week} / ${dateLabel(min.date)}`;
  document.querySelector("#riskMetric").textContent = current.flags.length;
  const critical = current.flags.filter((flag) => flag.severity === "Critical").length;
  document.querySelector("#criticalMetric").textContent = `${critical} critical / ${current.flags.length - critical} watch`;
  document.querySelector("#navRiskCount").textContent = current.flags.length;
  document.querySelector("#forecastNarrative").textContent = `Expected balance bottoms at ${money(min.p50)} in Week ${min.week}; downside P10 reaches ${money(min.p10)}.`;
  document.querySelector("#qualityScore").textContent = `${Math.round(current.diagnostics.dataCompleteness * 100)}%`;
  document.querySelector("#qualityBannerScore").textContent = `${Math.round(current.diagnostics.dataCompleteness * 100)}%`;
  document.querySelector("#qualityBannerCopy").textContent = `${current.diagnostics.weeksObserved} weeks covered / ${current.diagnostics.recordsObserved} validated records / ${current.diagnostics.issueCount} records need category review`;
}

function renderChart(svg, points, options = {}) {
  if (!svg || !points?.length) return;
  const width = Math.max(620, svg.clientWidth || 760);
  const height = Math.max(240, svg.clientHeight || 300);
  const pad = options.detailed ? { top: 25, right: 24, bottom: 42, left: 58 } : { top: 20, right: 16, bottom: 34, left: 50 };
  const values = points.flatMap((point) => options.detailed ? [point.p10, point.p50, point.p90] : [point.p10, point.p90]);
  const minimum = Math.min(-10000, ...values);
  const maximum = Math.max(70000, ...values);
  const x = (index) => pad.left + index * (width - pad.left - pad.right) / (points.length - 1);
  const y = (value) => pad.top + (maximum - value) * (height - pad.top - pad.bottom) / (maximum - minimum);
  const linePath = (key) => points.map((point, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(point[key]).toFixed(1)}`).join(" ");
  const band = `${points.map((point, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(point.p90).toFixed(1)}`).join(" ")} ${[...points].reverse().map((point, reverseIndex) => `L${x(points.length - 1 - reverseIndex).toFixed(1)},${y(point.p10).toFixed(1)}`).join(" ")} Z`;
  const gridValues = [0, 20000, 40000, 60000].filter((value) => value >= minimum && value <= maximum);
  const collision = points.find((point) => point.scheduledEvents.some((event) => event.kind === "emi"));
  const baselineZero = y(0);
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.innerHTML = `
    <defs><linearGradient id="band-${svg.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8bc7b3" stop-opacity=".42"/><stop offset="1" stop-color="#dff3e9" stop-opacity=".2"/></linearGradient></defs>
    ${gridValues.map((value) => `<line x1="${pad.left}" y1="${y(value)}" x2="${width - pad.right}" y2="${y(value)}" stroke="#dfe7e1" stroke-width="1"/><text x="${pad.left - 9}" y="${y(value) + 3}" text-anchor="end" fill="#71847e" font-size="9">${shortMoney(value)}</text>`).join("")}
    <line x1="${pad.left}" y1="${baselineZero}" x2="${width - pad.right}" y2="${baselineZero}" stroke="#c85a4c" stroke-width="1" stroke-dasharray="4 4" opacity=".7"/>
    <path d="${band}" fill="url(#band-${svg.id})"/>
    ${options.detailed ? `<path d="${linePath("p10")}" fill="none" stroke="#c8792c" stroke-width="1.5" stroke-dasharray="4 5"/><path d="${linePath("p90")}" fill="none" stroke="#55a68d" stroke-width="1.5" stroke-dasharray="4 5"/>` : ""}
    <path d="${linePath("p50")}" fill="none" stroke="#0b4b3f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${points.map((point, index) => `<circle cx="${x(index)}" cy="${y(point.p50)}" r="${point === collision ? 5 : 2.5}" fill="${point === collision ? "#ba3d3d" : "#0b4b3f"}" stroke="#fff" stroke-width="2"/>`).join("")}
    ${points.map((point, index) => `<text x="${x(index)}" y="${height - 12}" text-anchor="middle" fill="#71847e" font-size="8">${options.detailed || index % 2 === 0 ? `W${point.week}` : ""}</text>`).join("")}
    ${collision ? `<line x1="${x(collision.week - 1)}" y1="${pad.top}" x2="${x(collision.week - 1)}" y2="${height - pad.bottom}" stroke="#ba3d3d" stroke-width="1" stroke-dasharray="3 4" opacity=".65"/><rect x="${x(collision.week - 1) - 36}" y="${pad.top + 2}" width="72" height="18" rx="6" fill="#fbe6e3"/><text x="${x(collision.week - 1)}" y="${pad.top + 14}" text-anchor="middle" fill="#9f3636" font-size="8" font-weight="700">PAYMENT RISK</text>` : ""}
  `;
}

function renderComparisonChart(svg, basePoints, revisedPoints) {
  const points = revisedPoints;
  const width = Math.max(620, svg.clientWidth || 760);
  const height = Math.max(290, svg.clientHeight || 340);
  const pad = { top: 26, right: 22, bottom: 38, left: 58 };
  const values = [...basePoints, ...revisedPoints].flatMap((point) => [point.p50]);
  const minimum = Math.min(-10000, ...values);
  const maximum = Math.max(70000, ...values);
  const x = (index) => pad.left + index * (width - pad.left - pad.right) / (points.length - 1);
  const y = (value) => pad.top + (maximum - value) * (height - pad.top - pad.bottom) / (maximum - minimum);
  const path = (list) => list.map((point, index) => `${index ? "L" : "M"}${x(index)},${y(point.p50)}`).join(" ");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.innerHTML = `
    ${[0, 20000, 40000, 60000].map((value) => `<line x1="${pad.left}" y1="${y(value)}" x2="${width - pad.right}" y2="${y(value)}" stroke="#e0e7e2"/><text x="${pad.left - 8}" y="${y(value)+3}" text-anchor="end" fill="#71847e" font-size="9">${shortMoney(value)}</text>`).join("")}
    <path d="${path(basePoints)}" fill="none" stroke="#b5c1bc" stroke-width="2" stroke-dasharray="6 5"/>
    <path d="${path(revisedPoints)}" fill="none" stroke="#0b6d58" stroke-width="3.5" stroke-linecap="round"/>
    ${points.map((point, index) => `<circle cx="${x(index)}" cy="${y(point.p50)}" r="2.7" fill="#0b6d58"/><text x="${x(index)}" y="${height-11}" text-anchor="middle" fill="#71847e" font-size="8">W${point.week}</text>`).join("")}
    <g transform="translate(${width - 185},8)"><line x1="0" y1="7" x2="22" y2="7" stroke="#b5c1bc" stroke-width="2" stroke-dasharray="5 4"/><text x="28" y="10" fill="#71847e" font-size="8">Baseline</text><line x1="82" y1="7" x2="104" y2="7" stroke="#0b6d58" stroke-width="3"/><text x="110" y="10" fill="#71847e" font-size="8">Revised</text></g>
  `;
}

function renderLedger() {
  const rows = transactions.slice(-12).reverse();
  document.querySelector("#ledgerRows").innerHTML = rows.map((tx) => `<tr><td>${dateLabel(tx.date)}</td><td><b>${escapeHtml(tx.counterparty)}</b><small>${escapeHtml(tx.transaction_id)}</small></td><td>${escapeHtml(tx.category)}</td><td>${escapeHtml(tx.mode)}</td><td class="right ${tx.direction === "in" ? "amount-in" : "amount-out"}">${tx.direction === "in" ? "+" : "-"}${money(tx.amount)}</td></tr>`).join("");
}

function renderDiagnostics() {
  const data = current.diagnostics;
  document.querySelector("#diagnostics").innerHTML = [
    ["History observed", `${data.weeksObserved} weeks`, "Minimum six weeks required"],
    ["Validated records", data.recordsObserved.toLocaleString("en-IN"), "Duplicate and invalid rows rejected"],
    ["Typical weekly inflow", money(data.baseInflow), "Latest 12-week window"],
    ["Typical weekly outflow", money(data.baseOutflow), "Latest 12-week window"],
    ["Data quality", `${Math.round(data.dataCompleteness * 100)}%`, "Shown with every forecast"],
    ["Model version", data.modelVersion, "Deterministic and auditable"]
  ].map(([label, value, note]) => `<article><span>${label}</span><b>${value}</b><small>${note}</small></article>`).join("");
}

function renderRisks() {
  const filter = document.querySelector("#riskFilter")?.value || "All severities";
  const flags = current.flags.filter((flag) => filter === "All severities" || flag.severity === filter);
  document.querySelector("#riskList").innerHTML = flags.length ? flags.map((flag) => `
    <article class="risk-card">
      <div class="risk-meta"><span class="severity ${flag.severity.toLowerCase()}">${flag.severity}</span><time>${dateLabel(flag.timing)}</time><small>${Math.round(flag.confidence * 100)}% confidence</small></div>
      <div class="risk-main"><h2>${escapeHtml(flag.title)}</h2><p>Evidence used by this alert:</p><ul>${flag.evidence.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></div>
      <div class="risk-action"><span>Recommended action</span><p>${escapeHtml(flag.action)}</p><small>Owner: ${escapeHtml(flag.owner)}</small></div>
    </article>`).join("") : `<article class="panel"><h2>No flags match this filter</h2><p>Try another severity.</p></article>`;
}

function scenarioInputs() {
  return {
    receivableDelayWeeks: Number(document.querySelector("#delaySlider").value),
    salesChangePct: Number(document.querySelector("#salesSlider").value),
    expenseChangePct: Number(document.querySelector("#expenseSlider").value),
    emergencyExpense: Number(document.querySelector("#emergencySlider").value)
  };
}

function renderScenario() {
  const comparison = compareScenarios(baseline, current);
  renderComparisonChart(document.querySelector("#scenarioChart"), baseline.points, current.points);
  document.querySelector("#scenarioMinimum").textContent = money(comparison.revisedMinimum);
  document.querySelector("#scenarioImprovement").textContent = `${comparison.improvement >= 0 ? "+" : ""}${money(comparison.improvement)}`;
  document.querySelector("#scenarioFlags").textContent = current.flags.filter((flag) => flag.severity === "Critical").length;
  document.querySelector("#scenarioAction").textContent = comparison.improvement > 20000
    ? `This plan adds ${money(comparison.improvement)} to the minimum expected cash position. Confirm the receivable date and record the expense plan.`
    : "Collect the Rs 28,000 canteen receivable on time and reduce discretionary expenses by 8% to protect the cash buffer.";
}

function renderAudit() {
  const list = document.querySelector("#auditLog");
  if (!list) return;
  list.innerHTML = auditLog.slice(0, 6).map((entry) => `<li><b>${escapeHtml(entry.action)}</b><span>${new Date(entry.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span><small>${escapeHtml(entry.detail)}</small></li>`).join("");
}

function renderCaseNote() {
  const note = document.querySelector("#caseNote");
  if (note) note.value = lastCaseNote;
}

function applyScenario(showToast = true) {
  ensureConsent();
  current = createForecast({ transactions, scenario: scenarioInputs() });
  renderAll();
  recordAudit("Scenario applied", JSON.stringify(scenarioInputs()));
  if (showToast) toast("Scenario applied. Forecast and flags updated.");
}

function setRecommendedPlan() {
  document.querySelector("#delaySlider").value = 0;
  document.querySelector("#salesSlider").value = 0;
  document.querySelector("#expenseSlider").value = -8;
  document.querySelector("#emergencySlider").value = 0;
  updateOutputs();
  applyScenario();
}

function updateOutputs() {
  const values = scenarioInputs();
  document.querySelector("#delayOutput").textContent = `${values.receivableDelayWeeks} week${values.receivableDelayWeeks === 1 ? "" : "s"}`;
  document.querySelector("#salesOutput").textContent = `${values.salesChangePct > 0 ? "+" : ""}${values.salesChangePct}%`;
  document.querySelector("#expenseOutput").textContent = `${values.expenseChangePct > 0 ? "+" : ""}${values.expenseChangePct}%`;
  document.querySelector("#emergencyOutput").textContent = money(values.emergencyExpense);
}

function navigate(view) {
  document.querySelectorAll(".page").forEach((page) => page.classList.toggle("active", page.id === view));
  document.querySelectorAll(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  document.querySelector(".sidebar").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (view === "forecast") requestAnimationFrame(() => renderChart(document.querySelector("#forecastChart"), current.points, { detailed: true }));
  if (view === "scenario") requestAnimationFrame(renderScenario);
}

function toast(message) {
  const element = document.querySelector("#toast");
  element.textContent = message;
  element.classList.add("show");
  window.setTimeout(() => element.classList.remove("show"), 2600);
}

function ensureConsent() {
  if (!consentActive) throw new Error("Consent is revoked. Restore consent before forecasting or exporting case data.");
}

function exportCaseNotes() {
  ensureConsent();
  const comparison = compareScenarios(baseline, current);
  const payload = {
    business: DEFAULT_PROFILE.businessName,
    generatedAt: new Date().toISOString(),
    modelVersion: current.diagnostics.modelVersion,
    dataQuality: Math.round(current.diagnostics.dataCompleteness * 100),
    scenario: scenarioInputs(),
    minimumExpectedCash: Math.round(comparison.revisedMinimum),
    improvement: Math.round(comparison.improvement),
    flags: current.flags.map(({ id, severity, title, confidence, action }) => ({ id, severity, title, confidence, action })),
    fieldNote: lastCaseNote
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "dhandrishti-case-note.json";
  link.click();
  URL.revokeObjectURL(link.href);
  recordAudit("Case note exported", `${payload.flags.length} flags included for human review.`);
}

function bindEvents() {
  document.querySelectorAll(".nav-item").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.view)));
  document.querySelectorAll("[data-jump]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.jump)));
  document.querySelector(".mobile-menu").addEventListener("click", () => document.querySelector(".sidebar").classList.toggle("open"));
  document.querySelector("#consentDetails").addEventListener("click", () => document.querySelector("#consentDialog").showModal());
  document.querySelectorAll(".dialog-close").forEach((button) => button.addEventListener("click", () => document.querySelector("#consentDialog").close()));
  document.querySelector("#consentToggle").addEventListener("click", () => {
    consentActive = !consentActive;
    recordAudit(consentActive ? "Consent restored" : "Consent revoked", "User changed local consent status.");
    renderConsentState();
    toast(consentActive ? "Consent restored for this session." : "Consent revoked. Forecast actions are locked.");
  });
  document.querySelector("#riskFilter").addEventListener("change", renderRisks);
  ["delaySlider", "salesSlider", "expenseSlider", "emergencySlider"].forEach((id) => document.querySelector(`#${id}`).addEventListener("input", updateOutputs));
  document.querySelector("#applyScenario").addEventListener("click", () => runSafely(() => applyScenario()));
  document.querySelector("#recommendedPlan").addEventListener("click", () => runSafely(setRecommendedPlan));
  document.querySelector("#resetScenario").addEventListener("click", () => runSafely(() => {
    document.querySelector("#delaySlider").value = 3;
    document.querySelector("#salesSlider").value = 0;
    document.querySelector("#expenseSlider").value = 0;
    document.querySelector("#emergencySlider").value = 0;
    updateOutputs();
    applyScenario();
  }));
  document.querySelector("#csvUpload").addEventListener("change", async (event) => runSafely(async () => {
    ensureConsent();
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 2_000_000) throw new Error("CSV is too large for this offline MVP. Keep files below 2 MB.");
    const parsed = parseCsv(await file.text());
    const next = createForecast({ transactions: parsed });
    transactions = parsed;
    baseline = next;
    current = next;
    renderAll();
    recordAudit("CSV uploaded", `${parsed.length} validated records loaded from ${file.name}.`);
    toast(`${parsed.length} records loaded from ${file.name}.`);
  }));
  document.querySelector("#voiceEntry")?.addEventListener("click", () => toast("Demo entry: 'Aaj bikri 3,200 rupaye' -> +Rs 3,200 sales"));
  document.querySelector("#caseNote").addEventListener("input", (event) => {
    lastCaseNote = event.target.value.slice(0, 1200);
    persistSession();
  });
  document.querySelector("#exportCaseNotes").addEventListener("click", () => runSafely(exportCaseNotes));
  document.querySelector("#languageToggle").addEventListener("click", () => {
    hindi = !hindi;
    document.querySelector("#languageToggle").textContent = hindi ? "English" : "Hindi";
    document.querySelectorAll(".nav-item").forEach((item) => {
      const original = item.dataset.original || item.childNodes[1]?.textContent?.trim();
      if (!item.dataset.original && original) item.dataset.original = original;
      const textNode = [...item.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      if (textNode && item.dataset.original) textNode.textContent = ` ${hindi ? translations[item.dataset.original] || item.dataset.original : item.dataset.original} `;
    });
    toast(hindi ? "Hindi labels enabled." : "English labels restored.");
  });
  window.addEventListener("resize", () => {
    const active = document.querySelector(".page.active")?.id;
    if (active === "overview") renderChart(document.querySelector("#overviewChart"), current.points, { compact: true });
    if (active === "forecast") renderChart(document.querySelector("#forecastChart"), current.points, { detailed: true });
    if (active === "scenario") renderScenario();
  });
}

function runSafely(fn) {
  try {
    const result = fn();
    if (result?.catch) result.catch((error) => toast(error.message));
  } catch (error) {
    toast(error.message);
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char]));
}

boot().catch((error) => {
  console.error(error);
  document.body.innerHTML = `<main style="padding:40px"><h1>DhanDrishti could not start</h1><p>${error.message}</p><p>Run the app through <code>python -m http.server 4173</code>, then open localhost:4173.</p></main>`;
});
