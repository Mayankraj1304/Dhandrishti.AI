import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { aggregateWeekly, assessDataQuality, compareScenarios, createForecast, parseCsv } from "../src/forecast.mjs";

const csv = await readFile(new URL("../data/demo_transactions.csv", import.meta.url), "utf8");
const transactions = parseCsv(csv);

test("synthetic ledger parses and spans at least 24 weeks", () => {
  assert.ok(transactions.length > 150);
  assert.ok(aggregateWeekly(transactions).length >= 24);
});

test("forecast returns ordered uncertainty bands for 13 weeks", () => {
  const result = createForecast({ transactions });
  assert.equal(result.points.length, 13);
  result.points.forEach((point) => {
    assert.ok(point.p10 < point.p50);
    assert.ok(point.p50 < point.p90);
  });
});

test("base case surfaces both payment collision and delayed receivable", () => {
  const result = createForecast({ transactions });
  assert.ok(result.flags.some((flag) => flag.id === "collision"));
  assert.ok(result.flags.some((flag) => flag.id === "receivable"));
});

test("earlier collection and lower expenses improve minimum cash", () => {
  const base = createForecast({ transactions });
  const revised = createForecast({ transactions, scenario: { receivableDelayWeeks: 0, expenseChangePct: -8 } });
  const comparison = compareScenarios(base, revised);
  assert.ok(comparison.improvement > 15000);
  assert.ok(comparison.revisedMinimum > comparison.baseMinimum);
});

test("insufficient records fail safely", () => {
  assert.throws(() => createForecast({ transactions: transactions.slice(0, 5) }), /six weeks/i);
});

test("CSV validation rejects missing required columns", () => {
  assert.throws(() => parseCsv("date,amount\n2026-01-01,100"), /missing required column/i);
});

test("CSV validation rejects duplicate transaction IDs", () => {
  const bad = [
    "transaction_id,date,counterparty,category,mode,direction,amount",
    "tx1,2026-01-01,A,Sales,Cash,in,100",
    "tx1,2026-01-02,B,Sales,Cash,in,200"
  ].join("\n");
  assert.throws(() => parseCsv(bad), /duplicate transaction_id/i);
});

test("CSV parser supports quoted commas", () => {
  const text = [
    "transaction_id,date,counterparty,category,mode,direction,amount",
    "tx1,2026-01-01,\"A, B Store\",Sales,Cash,in,100"
  ].join("\n");
  const [row] = parseCsv(text);
  assert.equal(row.counterparty, "A, B Store");
});

test("data quality assessment exposes operational diagnostics", () => {
  const quality = assessDataQuality(transactions);
  assert.ok(quality.score > 0.7);
  assert.ok(quality.recordsObserved === transactions.length);
  assert.ok(quality.weeksObserved >= 24);
});

test("forecast horizon is bounded", () => {
  assert.throws(() => createForecast({ transactions, horizon: 52 }), /horizon/i);
});
