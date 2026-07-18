#!/usr/bin/env python3
"""Generate fictional rural micro-enterprise transactions for the demo."""

from __future__ import annotations

import csv
import math
import random
from datetime import date, timedelta
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "demo_transactions.csv"


def generate(seed: int = 1304) -> list[dict[str, object]]:
    random.seed(seed)
    rows: list[dict[str, object]] = []
    start = date(2026, 1, 5)
    transaction_id = 1

    for day_index in range(26 * 7):
        current = start + timedelta(days=day_index)
        weekday = current.weekday()
        week = day_index // 7
        if weekday < 6:
            seasonal = 1 + 0.08 * math.sin((week / 13) * math.pi * 2)
            softness = 0.88 if week >= 22 else 1.0
            sales = round(random.uniform(2500, 4700) * seasonal * softness)
            rows.append({
                "transaction_id": f"TX{transaction_id:04}",
                "date": current.isoformat(),
                "direction": "in",
                "category": "Retail sales",
                "amount": sales,
                "counterparty": "Daily customers",
                "mode": "Cash+UPI",
            })
            transaction_id += 1

        if weekday in (1, 4):
            purchase = round(random.uniform(5200, 8500))
            rows.append({
                "transaction_id": f"TX{transaction_id:04}",
                "date": current.isoformat(),
                "direction": "out",
                "category": "Inventory",
                "amount": purchase,
                "counterparty": "District wholesaler",
                "mode": "Bank",
            })
            transaction_id += 1

        if weekday == 5:
            rows.append({
                "transaction_id": f"TX{transaction_id:04}",
                "date": current.isoformat(),
                "direction": "out",
                "category": "Operating expense",
                "amount": round(random.uniform(1100, 1900)),
                "counterparty": "Local expenses",
                "mode": "Cash",
            })
            transaction_id += 1

        if current.day in (5, 6) and current.month > 1:
            rows.append({
                "transaction_id": f"TX{transaction_id:04}",
                "date": current.isoformat(),
                "direction": "out",
                "category": "Loan EMI",
                "amount": 12500,
                "counterparty": "Rural finance partner",
                "mode": "Bank",
            })
            transaction_id += 1

    return rows


def main() -> None:
    rows = generate()
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    print(f"Wrote {len(rows)} fictional transactions to {OUTPUT}")


if __name__ == "__main__":
    main()
