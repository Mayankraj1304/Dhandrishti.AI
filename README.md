# DhanDrishti AI

> Predict the cash crunch before it becomes a credit crisis.

DhanDrishti AI is a consent-first, multilingual cash-flow copilot for rural
micro-enterprises. It turns fragmented transactions into a 13-week cash-range
forecast, evidence-backed risk flags, and practical corrective actions.

This repository contains the runnable hackathon prototype. It uses a synthetic
kirana-store dataset and makes no claim of production bank, UPI, Account
Aggregator, or BHASHINI connectivity.

## Three-minute demo

[Watch the verified 3:00 demo video on Google Drive](https://drive.google.com/file/d/12aS4BAr8SMr4ulDiY9Bg1506W4Q6tlPW/view?usp=drivesdk)

## What the prototype demonstrates

- CSV transaction upload and a preloaded synthetic ledger
- 13-week P10/P50/P90 cash-balance forecast
- Risk flags with severity, timing, evidence, confidence, and action
- A scenario lab for payment delays, sales shocks, and expense changes
- Entrepreneur and portfolio-support views
- English/Hindi interface labels
- Consent, data-quality, and human-review guardrails

## Run locally

Requirements: Python 3 and a modern browser. No API key is required.

```bash
python3 scripts/generate_synthetic_data.py
npm test
npm run dev
```

Open <http://localhost:4173>.

You can also run the server without npm:

```bash
python3 -m http.server 4173
```

## Judge demo path

1. Open the preloaded profile for **Savita Kirana Store**.
2. Review consent and the normalized transaction ledger.
3. Inspect the 13-week uncertainty forecast.
4. Open the critical Week 4 liquidity flag and its supporting evidence.
5. In Scenario Lab, move the receivable delay from 3 weeks to 0 and reduce
   discretionary expenses by 8%.
6. Apply the scenario and compare the revised minimum cash balance.

## How it works

```text
Consent -> Input records -> Canonical ledger -> Weekly features
        -> Forecast ranges -> Risk rules -> Evidence and actions
        -> Human review -> Outcome feedback
```

The prototype uses a deterministic seasonal/trend forecast so it is fast,
transparent, and testable in a browser. The production plan replaces or
ensembles it with quantile LightGBM/CatBoost models, rolling backtests, and
conformal calibration. Language models may rephrase verified explanations but
must never alter numbers, severity, or eligibility decisions.

## Repository map

- `index.html`, `styles.css`, `app.js` — dependency-light interactive UI
- `src/forecast.mjs` — ledger aggregation, forecast, scenarios, risk flags
- `data/demo_transactions.csv` — generated fictional transactions
- `scripts/generate_synthetic_data.py` — deterministic data generator
- `scripts/build_demo_video.py` — exactly three-minute narrated video builder
- `tests/forecast.test.mjs` — model and guardrail tests
- `docs/architecture.md` — prototype and production architecture
- `docs/model-card.md` — intended use, limits, and evaluation plan
- `docs/demo-script.md` — three-minute narration and click path

## Responsible-use boundary

DhanDrishti is an early-warning and coaching system. It is not an autonomous
credit approval, pricing, recovery, or fraud-enforcement system. Production
financial-data access would occur only with explicit consent and through
regulated partners. Synthetic names and figures in this repository are
fictional and for demonstration only.

## Rebuild the demo video

With Pillow and FFmpeg installed:

```bash
python3 scripts/build_demo_video.py
```

The generated MP4 is intentionally excluded from Git because it belongs on the
submission's video host rather than in source control.

## License

MIT
