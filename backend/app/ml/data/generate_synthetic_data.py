"""Generate a SYNTHETIC development dataset for BidyutVaani ML pipeline testing.

IMPORTANT: This data is 100% synthetic and does NOT represent real electricity
department operational records. Replace with verified historical utility data
before using any trained model for production dispatch or SLA commitments.
"""
from pathlib import Path
import numpy as np
import pandas as pd

CATEGORIES = [
    "Power outage",
    "Transformer failure",
    "Broken electricity pole",
    "Exposed live wire",
    "Fallen tree on electrical lines",
    "Voltage fluctuation",
    "Damaged electrical equipment",
    "Other",
]

DISTRICTS = ["Khordha", "Cuttack", "Puri", "Ganjam", "Sambalpur", "Sundargarh"]

BASE_HOURS = {
    "Exposed live wire": 2.2,
    "Fallen tree on electrical lines": 5.5,
    "Broken electricity pole": 8.0,
    "Transformer failure": 10.5,
    "Power outage": 4.2,
    "Damaged electrical equipment": 6.5,
    "Voltage fluctuation": 7.0,
    "Other": 9.0,
}

SLA_HOURS = {0: 2.0, 1: 6.0, 2: 18.0, 3: 48.0}


def generate_synthetic_dataset(n_samples: int = 1200, seed: int = 42, output_path: Path | None = None) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    categories = rng.choice(CATEGORIES, size=n_samples, p=[0.24, 0.14, 0.08, 0.09, 0.10, 0.16, 0.11, 0.08])
    districts = rng.choice(DISTRICTS, size=n_samples)
    hours_of_day = rng.integers(0, 24, size=n_samples)
    is_monsoon = rng.binomial(1, 0.35, size=n_samples)
    is_weekend = rng.binomial(1, 0.28, size=n_samples)
    active_backlog = rng.integers(0, 45, size=n_samples)

    priorities = []
    is_emergency = []
    restoration_hours = []
    sla_breached = []

    for i in range(n_samples):
        cat = categories[i]
        emerg = 1 if (cat == "Exposed live wire" or rng.random() < 0.04) else 0
        if emerg:
            prio = 0
        elif cat in ("Transformer failure", "Broken electricity pole", "Fallen tree on electrical lines"):
            prio = 1
        elif cat in ("Power outage", "Damaged electrical equipment"):
            prio = 2
        else:
            prio = 3

        night_factor = 1.25 if (hours_of_day[i] >= 21 or hours_of_day[i] <= 5) else 1.0
        weather_factor = 1.35 if is_monsoon[i] else 1.0
        backlog_factor = 1.0 + (active_backlog[i] / 60.0)
        noise = rng.normal(1.0, 0.18)
        dur = max(0.5, BASE_HOURS[cat] * night_factor * weather_factor * backlog_factor * noise)

        priorities.append(prio)
        is_emergency.append(emerg)
        restoration_hours.append(round(float(dur), 2))
        sla_breached.append(int(dur > SLA_HOURS[prio]))

    df = pd.DataFrame(
        {
            "category": categories,
            "district": districts,
            "priority": priorities,
            "is_emergency": is_emergency,
            "hour_of_day": hours_of_day,
            "is_monsoon": is_monsoon,
            "is_weekend": is_weekend,
            "active_backlog": active_backlog,
            "restoration_hours": restoration_hours,
            "sla_breached": sla_breached,
            "data_source": "synthetic_demo",
        }
    )

    if output_path is not None:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        df.to_csv(output_path, index=False)
    return df


if __name__ == "__main__":
    out = Path(__file__).resolve().parent / "synthetic_grievances.csv"
    frame = generate_synthetic_dataset(output_path=out)
    print(f"Generated {len(frame)} SYNTHETIC development rows at {out}")
