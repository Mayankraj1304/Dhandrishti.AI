# DhanDrishti AI

> Predict the cash crunch before it becomes a credit crisis.

DhanDrishti AI is a consent-first cash-flow copilot for rural micro-enterprises. It turns fragmented transactions into a 13-week cash-range forecast, evidence-backed risk flags, and practical corrective actions.

This repository now contains a production-level MVP: a runnable, offline-safe browser app with validated CSV ingestion, auditable forecasts, local consent state, scenario comparison, field-officer notes, and exportable case-review payloads. It still uses a synthetic kirana-store dataset and does not claim production bank, UPI, Account Aggregator, or BHASHINI connectivity.

## What the MVP demonstrates

- CSV transaction upload with required-header, duplicate-ID, date, direction, and amount validation
- Preloaded synthetic ledger for Savita Kirana Store
- 13-week P10/P50/P90 cash-balance forecast
- Computed data-quality diagnostics shown with every forecast
- Risk flags with severity, timing, evidence, confidence, owner, and recommended action
- Scenario lab for payment delays, sales shocks, expense changes, and emergency expenses
- Local consent revoke/restore control that locks forecasting and export actions
- Local audit log for demo ledger load, uploads, scenarios, consent changes, and exports
- Field-officer note capture and JSON case-note export
- Entrepreneur and authorized-partner views
- English/Hindi-label toggle for the primary navigation
- Human-review and decision-boundary guardrails

## Run locally

Requirements: Python 3, Node.js 20+, and a modern browser. No API key is required.

```bash
python scripts/generate_synthetic_data.py
npm.cmd test
npm.cmd run dev
```

Open <http://localhost:4173>.

You can also run the server without npm:

```bash
python -m http.server 4173
```

## Demo path

1. Open the preloaded profile for Savita Kirana Store.
2. Review consent status and the normalized transaction ledger.
3. Inspect the 13-week uncertainty forecast and diagnostics.
4. Open the Week 4 liquidity/payment-collision flags and their supporting evidence.
5. In Scenario Lab, move the receivable delay from 3 weeks to 0 and reduce discretionary expenses by 8%.
6. Apply the scenario and compare the revised minimum cash balance.
7. Add a short field-officer note in Partner View and export the case note JSON.
8. Revoke consent and confirm forecasting/export actions are blocked until consent is restored.

## How it works

```text
Consent -> Validated CSV -> Canonical ledger -> Weekly features
        -> Forecast ranges -> Risk rules -> Evidence and actions
        -> Human review note -> Case export -> Audit log
```

The MVP uses a deterministic seasonal/trend forecast so it is fast, transparent, and testable in a browser. The production backend path would replace or ensemble it with quantile LightGBM/CatBoost models, rolling backtests, conformal calibration, authenticated users, encrypted storage, consent revocation APIs, and regulated data-access partners.

Language models may rephrase verified explanations, but must never alter numbers, severity, eligibility decisions, pricing, or recovery actions.

## Repository map

- `index.html`, `styles.css`, `app.js` - dependency-light interactive UI
- `src/forecast.mjs` - CSV validation, ledger aggregation, forecast, scenarios, risk flags, data quality
- `data/demo_transactions.csv` - generated fictional transactions
- `scripts/generate_synthetic_data.py` - deterministic data generator
- `scripts/build_demo_video.py` - narrated video builder
- `tests/forecast.test.mjs` - model, scenario, validation, and guardrail tests
- `docs/architecture.md` - prototype and production architecture
- `docs/model-card.md` - intended use, limits, and evaluation plan
- `docs/demo-script.md` - three-minute narration and click path

## Responsible-use boundary

DhanDrishti is an early-warning and coaching system. It is not an autonomous credit approval, pricing, recovery, or fraud-enforcement system. Production financial-data access would occur only with explicit consent and through regulated partners. Synthetic names and figures in this repository are fictional and for demonstration only.

## Production gaps after this MVP

- Real authentication, authorization, and role-based access control
- Server-side encrypted persistence and data-retention enforcement
- Regulated Account Aggregator or partner ingestion
- Real multilingual speech/OCR capture
- Portfolio-scale monitoring, alert delivery, and escalation workflows
- Backtested model evaluation on consented real-world data
- Security review, privacy impact assessment, and compliance sign-off

## License

MIT
