# Model Card — DhanDrishti Forecast and Risk Prototype

## Intended use

Early-warning cash-flow coaching for a rural micro-enterprise and case
prioritization for an authorized human support officer.

## Not intended for

- Automatic credit approval or rejection
- Interest-rate or credit-limit setting
- Fraud accusation or enforcement
- Automated recovery or collections
- Use without informed consent

## Prototype data

All names and transactions are fictional. The included dataset simulates 26
weeks of a kirana shop's cash, UPI, inventory, operating expense, and EMI
activity. It is not representative evidence of model performance.

## Prototype method

A seasonal-trend weekly cash model produces a median path and uncertainty bands
derived from historical net-flow variation. A deterministic rules engine checks
cash buffers, scheduled obligation collisions, receivable delays, revenue
deterioration, and data completeness.

## Production evaluation plan

- Rolling-origin 4/8/13-week backtests
- WAPE and MAE against seasonal-naive baselines
- P10/P90 interval coverage and calibration
- Recall and precision for buffer-breach events
- Median alert lead time
- False-alert and override rate
- Error and alert parity by business segment, geography, and data completeness

## Known limitations

The prototype forecast is not trained on real enterprises, cannot infer
unrecorded cash activity, and may be unreliable during structural shocks. The
interface must display missingness and uncertainty. Human review is mandatory
for partner actions.
