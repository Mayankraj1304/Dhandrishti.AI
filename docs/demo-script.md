# Three-minute demo script

## 0:00–0:18 — Problem and promise

This is DhanDrishti AI: a consent-first cash-flow copilot for rural
micro-enterprises. A small business does not run out of cash at year-end. It
runs out on a Tuesday. Our goal is to predict that Tuesday early enough to act.

## 0:18–0:42 — Consent and data

Meet Savita, who runs a fictional kirana store in Madhopur. With clear consent,
she can upload a bank statement or use a simple cash ledger. For this demo we
load 26 weeks of synthetic transactions. Production access would use regulated
partners; we do not claim direct UPI or bank connectivity.

## 0:42–1:18 — Forecast

DhanDrishti normalizes the records and generates a 13-week range rather than a
false single number. The center line is the expected balance. The band shows
uncertainty. In Week Four, a supplier payment and EMI arrive before a delayed
receivable, pushing the expected balance below Savita's safety buffer.

## 1:18–1:52 — Explainable flags

The system does not display an unexplained score. Each flag shows severity,
timing, confidence, supporting transactions, and an action. Here the evidence
is a thirty-four-thousand-rupee inventory payment, a twelve-thousand-five-
hundred-rupee EMI, and a twenty-eight-thousand-rupee receivable assumed three
weeks late.

## 1:52–2:24 — Scenario action

Savita now tests a corrective plan. We move the receivable back to its promised
week and reduce discretionary expenses by eight percent. The forecast updates
immediately. The minimum expected balance improves, converting a late warning
into a concrete, timely action.

## 2:24–2:45 — Partner view and safety

An authorized field officer sees prioritized cases and the same evidence, not
an automated rejection recommendation. DhanDrishti supports coaching and human
review. It never autonomously approves loans, changes prices, or begins
recovery.

## 2:45–3:00 — Close

The prototype is runnable without API keys, with testable forecasting and risk
logic. DhanDrishti combines uncertainty, explainability, regional-language
access, and actionable scenarios to help rural businesses stay ahead of their
next cash crunch.
