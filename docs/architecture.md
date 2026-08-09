# Architecture

## Production-level MVP

The MVP deliberately avoids external API dependencies while implementing the core production workflow boundaries in-browser. A browser loads a validated fictional CSV ledger, aggregates weekly cash movement, produces a 13-week cash-range forecast, applies deterministic risk rules, records local consent/audit events, and exports a human-review case note.

```mermaid
flowchart LR
    A[Consent state] --> B[Validated CSV ledger]
    B --> C[Canonical weekly features]
    C --> D[P10 P50 P90 forecast]
    D --> E[Risk rules]
    E --> F[Scenario actions]
    F --> G[Field note]
    G --> H[Case export]
    A --> I[Local audit log]
    B --> I
    F --> I
    H --> I
```

## MVP boundaries

- Uploaded data remains in the browser tab and local browser storage.
- Consent can be revoked locally; forecast, upload, scenario, and export actions are blocked while revoked.
- CSV files must contain required columns and pass duplicate, date, direction, and amount checks.
- Dynamic ledger and risk text is escaped before rendering.
- Forecast output includes data-quality and model-version diagnostics.
- Partner actions require a human note and exported evidence payload.
- The app does not approve, reject, price, or recover credit.

## Production path

1. **Consent and identity:** explicit purpose, data scope, duration, revocation, authentication, role-based access, and regional-language confirmation.
2. **Ingestion:** files, OCR, voice capture, and regulated Account Aggregator access through an appropriately licensed partner.
3. **Canonical ledger:** deduplication, transaction classification, cash/digital reconciliation, and data-quality scoring.
4. **Feature store:** rolling cash flow, seasonality, receivable aging, concentration, obligation calendar, and missingness features.
5. **Forecast service:** seasonal-naive benchmark plus quantile LightGBM/CatBoost, rolling-origin evaluation, and conformal calibration.
6. **Risk service:** transparent policy rules over forecast ranges. Each flag stores evidence, confidence, action, owner, due date, and review status.
7. **Experience:** offline-friendly entrepreneur PWA and role-scoped partner dashboard.
8. **Operations:** encrypted persistence, audit trails, consent revocation, alert delivery, drift monitoring, calibration tracking, override review, and action outcomes.

## Trust boundary

The system is decision support, not an autonomous lending engine. An LLM may translate or simplify an already-computed explanation. It cannot change the forecast, severity, credit eligibility, pricing, or recovery action.
