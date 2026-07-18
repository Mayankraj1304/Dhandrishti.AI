# Architecture

## Prototype

The hackathon build deliberately has no external API dependency. A browser loads
the fictional CSV ledger, aggregates weekly cash movement, produces a 13-week
cash-range forecast, applies deterministic risk rules, and renders supporting
evidence. Uploaded CSV data stays in the browser tab.

```mermaid
flowchart LR
    A[Consent] --> B[CSV ledger]
    B --> C[Weekly features]
    C --> D[P10 P50 P90 forecast]
    D --> E[Risk rules]
    E --> F[Actions and scenarios]
```

## Production path

1. **Consent and identity:** explicit purpose, data scope, duration, revocation,
   and regional-language confirmation.
2. **Ingestion:** files, OCR, voice capture, and regulated Account Aggregator
   access through an appropriately licensed partner.
3. **Canonical ledger:** deduplication, transaction classification, cash/digital
   reconciliation, and data-quality scoring.
4. **Feature store:** rolling cash flow, seasonality, receivable aging,
   concentration, obligation calendar, and missingness features.
5. **Forecast service:** seasonal-naive benchmark plus quantile
   LightGBM/CatBoost, rolling-origin evaluation, and conformal calibration.
6. **Risk service:** transparent policy rules over forecast ranges. Each flag
   stores evidence, confidence, action, owner, and due date.
7. **Experience:** offline-friendly entrepreneur PWA and role-scoped partner
   dashboard.
8. **Monitoring:** drift, calibration, false-alert rates, subgroup error,
   overrides, and action outcomes.

## Trust boundary

The system is decision support, not an autonomous lending engine. An LLM may
translate or simplify an already-computed explanation. It cannot change the
forecast, severity, credit eligibility, pricing, or recovery action.
