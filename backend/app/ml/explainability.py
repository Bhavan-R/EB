"""SHAP explainability helper (executes only when a trained model and `shap` exist)."""
from __future__ import annotations

from typing import Any, Dict, List
import pandas as pd


def explain_prediction(pipeline, input_df: pd.DataFrame, max_features: int = 5) -> List[Dict[str, Any]]:
    try:
        import shap

        prep = pipeline.named_steps["prep"]
        model = pipeline.named_steps["model"]
        transformed = prep.transform(input_df)
        feature_names = list(prep.get_feature_names_out())

        explainer = shap.TreeExplainer(model)
        shap_vals = explainer.shap_values(transformed)
        if isinstance(shap_vals, list):
            row_vals = shap_vals[1][0]
        elif getattr(shap_vals, "ndim", 1) == 2:
            row_vals = shap_vals[0]
        else:
            row_vals = shap_vals

        pairs = sorted(
            zip(feature_names, [float(v) for v in row_vals]),
            key=lambda x: abs(x[1]),
            reverse=True,
        )[:max_features]

        return [
            {
                "feature": name.replace("cat__", "").replace("num__", ""),
                "impact": round(val, 4),
                "direction": "increases_risk" if val > 0 else "reduces_risk",
            }
            for name, val in pairs
        ]
    except Exception:
        return []
