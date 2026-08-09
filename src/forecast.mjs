const DAY = 24 * 60 * 60 * 1000;
const REQUIRED_HEADERS = ["transaction_id", "date", "counterparty", "category", "mode", "direction", "amount"];
const VALID_DIRECTIONS = new Set(["in", "out"]);

export const DEFAULT_PROFILE = {
  businessName: "Savita Kirana Store",
  ownerName: "Savita Devi",
  village: "Madhopur, Bihar",
  openingBalance: 42500,
  cashBuffer: 10000,
  dataCompleteness: 0.91,
  upcomingEvents: [
    { id: "recv-1", week: 3, kind: "receivable", direction: "in", amount: 28000, label: "School canteen receivable" },
    { id: "supplier-1", week: 4, kind: "supplier", direction: "out", amount: 34000, label: "Festival inventory payment" },
    { id: "emi-1", week: 4, kind: "emi", direction: "out", amount: 12500, label: "Working-capital EMI" },
    { id: "supplier-2", week: 9, kind: "supplier", direction: "out", amount: 22000, label: "Wholesale restock" }
  ]
};

export function parseCsv(text) {
  const rows = parseCsvRows(text);
  if (rows.length < 2) return [];
  const headers = rows[0].map((item) => item.trim());
  const missing = REQUIRED_HEADERS.filter((header) => !headers.includes(header));
  if (missing.length) throw new Error(`CSV is missing required column(s): ${missing.join(", ")}.`);

  const seenIds = new Set();
  return rows.slice(1).map((values, rowIndex) => {
    const record = Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]));
    const amount = Number(record.amount || 0);
    const date = new Date(`${record.date}T00:00:00Z`);
    const direction = String(record.direction || "").toLowerCase();
    if (!record.transaction_id) throw new Error(`Row ${rowIndex + 2} is missing transaction_id.`);
    if (seenIds.has(record.transaction_id)) throw new Error(`Duplicate transaction_id found: ${record.transaction_id}.`);
    if (!VALID_DIRECTIONS.has(direction)) throw new Error(`Row ${rowIndex + 2} has invalid direction "${record.direction}". Use "in" or "out".`);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error(`Row ${rowIndex + 2} has an invalid amount.`);
    if (Number.isNaN(date.getTime())) throw new Error(`Row ${rowIndex + 2} has an invalid date.`);
    seenIds.add(record.transaction_id);
    return Object.freeze({ ...record, direction, amount, date });
  }).sort((a, b) => a.date - b.date);
}

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const input = String(text || "").replace(/^\uFEFF/, "");

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    const next = input[index + 1];
    if (char === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  if (quoted) throw new Error("CSV has an unclosed quoted value.");
  return rows;
}

function startOfWeek(date) {
  const copy = new Date(date);
  const day = (copy.getUTCDay() + 6) % 7;
  copy.setUTCDate(copy.getUTCDate() - day);
  copy.setUTCHours(0, 0, 0, 0);
  return copy;
}

export function aggregateWeekly(transactions) {
  const buckets = new Map();
  for (const tx of transactions) {
    const week = startOfWeek(tx.date);
    const key = week.toISOString().slice(0, 10);
    const bucket = buckets.get(key) || { date: week, inflow: 0, outflow: 0, net: 0, count: 0 };
    if (tx.direction === "in") bucket.inflow += tx.amount;
    if (tx.direction === "out") bucket.outflow += tx.amount;
    bucket.net = bucket.inflow - bucket.outflow;
    bucket.count += 1;
    buckets.set(key, bucket);
  }
  return [...buckets.values()].sort((a, b) => a.date - b.date);
}

const mean = (values) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

const standardDeviation = (values) => {
  if (values.length < 2) return 0;
  const center = mean(values);
  return Math.sqrt(mean(values.map((value) => (value - center) ** 2)));
};

function linearSlope(values) {
  if (values.length < 2) return 0;
  const xCenter = (values.length - 1) / 2;
  const yCenter = mean(values);
  let numerator = 0;
  let denominator = 0;
  values.forEach((value, index) => {
    numerator += (index - xCenter) * (value - yCenter);
    denominator += (index - xCenter) ** 2;
  });
  return denominator ? numerator / denominator : 0;
}

export function assessDataQuality(transactions) {
  const weekly = aggregateWeekly(transactions);
  const categories = new Set(transactions.map((tx) => tx.category).filter(Boolean));
  const modes = new Set(transactions.map((tx) => tx.mode).filter(Boolean));
  const unknownRows = transactions.filter((tx) => /unknown|uncategor/i.test(`${tx.category} ${tx.mode}`)).length;
  const duplicateCounterpartyShare = Math.max(...Object.values(transactions.reduce((acc, tx) => {
    acc[tx.counterparty] = (acc[tx.counterparty] || 0) + 1;
    return acc;
  }, {})).map((count) => count / transactions.length), 0);
  const coverageScore = Math.min(1, weekly.length / 26);
  const diversityScore = Math.min(1, (categories.size + modes.size) / 9);
  const issuePenalty = Math.min(0.25, unknownRows / Math.max(1, transactions.length));
  const concentrationPenalty = duplicateCounterpartyShare > 0.45 ? 0.1 : 0;
  return {
    score: Math.max(0.35, Math.min(0.99, coverageScore * 0.45 + diversityScore * 0.35 + 0.2 - issuePenalty - concentrationPenalty)),
    weeksObserved: weekly.length,
    recordsObserved: transactions.length,
    categoriesObserved: categories.size,
    modesObserved: modes.size,
    issueCount: unknownRows
  };
}

export function createForecast({ transactions, profile = DEFAULT_PROFILE, horizon = 13, scenario = {} }) {
  const weekly = aggregateWeekly(transactions);
  const recent = weekly.slice(-12);
  if (recent.length < 6) throw new Error("At least six weeks of transactions are required.");
  if (horizon < 4 || horizon > 26) throw new Error("Forecast horizon must be between 4 and 26 weeks.");

  const quality = assessDataQuality(transactions);
  const baseInflow = mean(recent.map((week) => week.inflow));
  const baseOutflow = mean(recent.map((week) => week.outflow));
  const inflowSlope = linearSlope(recent.map((week) => week.inflow));
  const residualSigma = Math.max(2200, standardDeviation(recent.map((week) => week.net)) * 0.42);
  const salesFactor = 1 + Number(scenario.salesChangePct || 0) / 100;
  const expenseFactor = 1 + Number(scenario.expenseChangePct || 0) / 100;
  const delay = Number(scenario.receivableDelayWeeks ?? 3);
  const emergencyExpense = Number(scenario.emergencyExpense || 0);

  const lastDate = weekly[weekly.length - 1].date;
  const events = profile.upcomingEvents.map((event) => ({
    ...event,
    week: event.kind === "receivable" ? Math.min(horizon, event.week + delay) : event.week
  }));

  let p50 = profile.openingBalance;
  const points = [];
  for (let week = 1; week <= horizon; week += 1) {
    const weekDate = new Date(lastDate.getTime() + week * 7 * DAY);
    const seasonal = 1 + 0.045 * Math.sin((week / 13) * Math.PI * 2);
    const expectedInflow = Math.max(0, (baseInflow + inflowSlope * Math.min(week, 4) * 0.35) * salesFactor * seasonal);
    const expectedOutflow = Math.max(0, baseOutflow * expenseFactor);
    const weekEvents = events.filter((event) => event.week === week);
    const scheduledIn = weekEvents.filter((event) => event.direction === "in").reduce((sum, event) => sum + event.amount, 0);
    const scheduledOut = weekEvents.filter((event) => event.direction === "out").reduce((sum, event) => sum + event.amount, 0) + (week === 2 ? emergencyExpense : 0);
    p50 += expectedInflow + scheduledIn - expectedOutflow - scheduledOut;
    const uncertainty = 1.2816 * residualSigma * Math.sqrt(week) * (1.12 - quality.score * 0.18);
    points.push({
      week,
      date: weekDate,
      inflow: expectedInflow + scheduledIn,
      outflow: expectedOutflow + scheduledOut,
      scheduledEvents: weekEvents,
      p10: p50 - uncertainty,
      p50,
      p90: p50 + uncertainty
    });
  }

  const flags = createRiskFlags({ points, profile: { ...profile, dataCompleteness: quality.score }, scenario: { ...scenario, receivableDelayWeeks: delay }, weekly });
  return {
    points,
    flags,
    diagnostics: {
      ...quality,
      weeksObserved: weekly.length,
      baseInflow,
      baseOutflow,
      residualSigma,
      dataCompleteness: quality.score,
      model: "Seasonal trend + uncertainty bands",
      modelVersion: "mvp-2026.08",
      generatedAt: new Date().toISOString()
    }
  };
}

export function createRiskFlags({ points, profile, scenario, weekly }) {
  const flags = [];
  const minPoint = points.reduce((lowest, point) => point.p50 < lowest.p50 ? point : lowest, points[0]);
  const collision = points.find((point) => point.scheduledEvents.some((event) => event.kind === "emi") && point.scheduledEvents.some((event) => event.kind === "supplier"));

  if (minPoint.p50 < profile.cashBuffer) {
    flags.push({
      id: "liquidity",
      severity: minPoint.p50 < 0 ? "Critical" : "High",
      title: `Cash buffer may be breached in Week ${minPoint.week}`,
      timing: minPoint.date,
      confidence: 0.86,
      evidence: [`P50 cash balance reaches Rs ${Math.round(minPoint.p50).toLocaleString("en-IN")}.`, `Configured safety buffer is Rs ${profile.cashBuffer.toLocaleString("en-IN")}.`],
      action: "Collect the canteen receivable before the festival inventory payment, or split the supplier payment.",
      owner: "Entrepreneur + field officer"
    });
  }

  if (collision) {
    const outEvents = collision.scheduledEvents.filter((event) => event.direction === "out");
    flags.push({
      id: "collision",
      severity: "High",
      title: `EMI and supplier payment collide in Week ${collision.week}`,
      timing: collision.date,
      confidence: 0.98,
      evidence: outEvents.map((event) => `${event.label}: Rs ${event.amount.toLocaleString("en-IN")}`),
      action: "Confirm the EMI date and negotiate a two-part supplier settlement before the due week.",
      owner: "Field officer"
    });
  }

  if (Number(scenario.receivableDelayWeeks || 0) > 0) {
    flags.push({
      id: "receivable",
      severity: "Medium",
      title: `Large receivable is assumed ${scenario.receivableDelayWeeks} weeks late`,
      timing: points[Math.min(points.length - 1, 2 + Number(scenario.receivableDelayWeeks))].date,
      confidence: 0.78,
      evidence: ["School canteen invoice: Rs 28,000.", "Expected receipt shifted beyond the planned Week 3 date."],
      action: "Send a reminder today and request a firm payment date or partial settlement.",
      owner: "Entrepreneur"
    });
  }

  const recentFour = weekly.slice(-4);
  const priorFour = weekly.slice(-8, -4);
  const recentRevenue = mean(recentFour.map((week) => week.inflow));
  const priorRevenue = mean(priorFour.map((week) => week.inflow));
  if (priorRevenue && recentRevenue < priorRevenue * 0.9) {
    flags.push({
      id: "revenue",
      severity: "Medium",
      title: "Recent weekly inflow is below its seasonal baseline",
      timing: points[0].date,
      confidence: 0.72,
      evidence: [`Latest four-week average: Rs ${Math.round(recentRevenue).toLocaleString("en-IN")}.`, `Previous four-week average: Rs ${Math.round(priorRevenue).toLocaleString("en-IN")}.`],
      action: "Review the sales mix and avoid adding non-essential inventory until inflows recover.",
      owner: "Entrepreneur"
    });
  }

  if (profile.dataCompleteness < 0.75) {
    flags.push({
      id: "data-quality",
      severity: "Data",
      title: "Forecast confidence reduced by incomplete records",
      timing: points[0].date,
      confidence: profile.dataCompleteness,
      evidence: [`Only ${Math.round(profile.dataCompleteness * 100)}% of expected records were captured.`],
      action: "Add missing cash purchases before relying on the forecast.",
      owner: "Entrepreneur"
    });
  }

  return flags;
}

export function compareScenarios(base, revised) {
  const baseMinimum = Math.min(...base.points.map((point) => point.p50));
  const revisedMinimum = Math.min(...revised.points.map((point) => point.p50));
  const baseCritical = base.flags.filter((flag) => flag.severity === "Critical").length;
  const revisedCritical = revised.flags.filter((flag) => flag.severity === "Critical").length;
  return {
    baseMinimum,
    revisedMinimum,
    improvement: revisedMinimum - baseMinimum,
    criticalFlagsResolved: Math.max(0, baseCritical - revisedCritical)
  };
}
