"""Train SLA breach risk and restoration duration models (development/synthetic or real CSV).

Run from backend/:
    python -m app.ml.train
"""
from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.metrics import mean_absolute_error, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from app.ml.data.generate_synthetic_data import generate_synthetic_dataset

MODELS_DIR = Path(__file__).resolve().parent / "models"
FEATURE_COLS = ["category", "district", "priority", "is_emergency", "hour_of_day", "is_monsoon", "is_weekend", "active_backlog"]
CATEGORICAL_COLS = ["category", "district"]
NUMERIC_COLS = ["priority", "is_emergency", "hour_of_day", "is_monsoon", "is_weekend", "active_backlog"]


def _build_regressor(random_state: int = 42):
    try:
        from lightgbm import LGBMRegressor
        return LGBMRegressor(n_estimators=120, learning_rate=0.06, random_state=random_state, verbose=-1), "LightGBM"
    except Exception:
        from sklearn.ensemble import GradientBoostingRegressor
        return GradientBoostingRegressor(random_state=random_state), "GradientBoostingFallback"


def _build_classifier(random_state: int = 42):
    try:
        from xgboost import XGBClassifier
        return XGBClassifier(
            n_estimators=120,
            learning_rate=0.06,
            max_depth=4,
            eval_metric="logloss",
            random_state=random_state,
        ), "XGBoost"
    except Exception:
        from sklearn.ensemble import GradientBoostingClassifier
        return GradientBoostingClassifier(random_state=random_state), "GradientBoostingFallback"


def train(csv_path: str | None = None) -> dict:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    if csv_path:
        df = pd.read_csv(csv_path)
        data_source = "user_supplied_csv"
        synthetic = False
    else:
        data_file = Path(__file__).resolve().parent / "data" / "synthetic_grievances.csv"
        df = generate_synthetic_dataset(output_path=data_file)
        data_source = "synthetic_development_dataset"
        synthetic = True

    X = df[FEATURE_COLS]
    y_dur = df["restoration_hours"].astype(float)
    y_sla = df["sla_breached"].astype(int)

    X_train, X_test, y_dur_train, y_dur_test, y_sla_train, y_sla_test = train_test_split(
        X, y_dur, y_sla, test_size=0.2, random_state=42, stratify=y_sla
    )

    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CATEGORICAL_COLS),
            ("num", "passthrough", NUMERIC_COLS),
        ]
    )

    reg_model, reg_name = _build_regressor()
    dur_pipeline = Pipeline([("prep", preprocessor), ("model", reg_model)])
    dur_pipeline.fit(X_train, y_dur_train)
    dur_preds = dur_pipeline.predict(X_test)
    mae = float(mean_absolute_error(y_dur_test, dur_preds))

    cls_model, cls_name = _build_classifier()
    sla_pipeline = Pipeline([("prep", preprocessor), ("model", cls_model)])
    sla_pipeline.fit(X_train, y_sla_train)
    sla_probs = sla_pipeline.predict_proba(X_test)[:, 1]
    roc_auc = float(roc_auc_score(y_sla_test, sla_probs))

    joblib.dump(dur_pipeline, MODELS_DIR / "restoration_duration_model.joblib")
    joblib.dump(sla_pipeline, MODELS_DIR / "sla_breach_model.joblib")

    metadata = {
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "data_source": data_source,
        "is_synthetic_data": synthetic,
        "row_count": int(len(df)),
        "feature_columns": FEATURE_COLS,
        "regressor": {"algorithm": reg_name, "test_mae_hours": round(mae, 3)},
        "classifier": {"algorithm": cls_name, "test_roc_auc": round(roc_auc, 3)},
        "warning": (
            "Model trained strictly on SYNTHETIC development data. Do NOT represent these "
            "predictions as operational utility forecasts."
            if synthetic
            else "Verify model fairness and calibration before production deployment."
        ),
    }
    (MODELS_DIR / "metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    return metadata


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train BidyutVaani ML models")
    parser.add_argument("--data", help="Path to real historical CSV dataset (optional)", default=None)
    args = parser.parse_args()
    meta = train(args.data)
    print(json.dumps(meta, indent=2))
