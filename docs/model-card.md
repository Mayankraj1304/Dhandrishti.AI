# Model Card - DhanDrishti Forecast and Risk MVP

## Intended use

Early-warning cash-flow coaching for a rural micro-enterprise and case prioritization for an authorized human support officer.

## Not intended for

- Automatic credit approval or rejection
- Interest-rate or credit-limit setting
- Fraud accusation or enforcement
- Automated recovery or collections
- Use without informed consent
- Use as a verified measure of creditworthiness

## MVP data

All names and transactions are fictional. The included dataset simulates 26 weeks of a kirana shop's cash, UPI-like, inventory, operating expense, and EMI activity. It is not representative evidence of model performance.

## MVP method

A deterministic seasonal-trend weekly cash model produces a median path and P10/P90 uncertainty bands derived from historical net-flow variation. A rules engine checks cash buffers, scheduled obligation collisions, receivable delays, revenue deterioration, and data completeness. The app also computes operational data-quality diagnostics from coverage, category/mode diversity, issue count, and concentration.

## Current safeguards

- CSV schema and row validation before forecasting
- Duplicate transaction ID rejection
- Forecast horizon bounds
- Explicit model version in diagnostics
- Consent revoke/restore state for forecast and export actions
- Local audit trail for meaningful session events
- Human-review note and exportable case payload
- Decision-boundary copy in entrepreneur and partner views

## Production evaluation plan

- Rolling-origin 4/8/13-week backtests
- WAPE and MAE against seasonal-naive baselines
- P10/P90 interval coverage and calibration
- Recall and precision for buffer-breach events
- Median alert lead time
- False-alert and override rate
- Error and alert parity by business segment, geography, and data completeness
- Usability testing with entrepreneurs and field officers in supported languages

## Known limitations

The MVP forecast is not trained on real enterprises, cannot infer unrecorded cash activity, and may be unreliable during structural shocks. Browser-local consent and audit controls demonstrate the workflow but are not a substitute for a secure backend. Human review is mandatory for partner actions.
