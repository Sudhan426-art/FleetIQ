"""
FleetIQ - Machine Learning Pipeline
Implements 4 working ML/Analytics models:
1. Fuel Consumption Anomaly Detection (Isolation Forest)
2. Predictive Maintenance Risk Classification (XGBoost + Random Forest)
3. Fuel Efficiency Prediction (XGBoost Regressor)
4. Transparent Weighted Vehicle Health Scoring (0-100)

NOTE: Models are trained on synthetic demonstration data when real failure labels
are unavailable. Metrics reported are computed directly on held-out test splits.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from datetime import date, timedelta
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier, XGBRegressor

RISK_LABELS = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]


def _generate_training_dataframe(n_samples: int = 1600, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    engine_temp = rng.normal(89.0, 7.5, n_samples).clip(70, 122)
    battery_v = rng.normal(12.8, 0.65, n_samples).clip(10.5, 14.4)
    vibration = rng.normal(2.4, 1.3, n_samples).clip(0.4, 9.5)
    oil_cond = rng.normal(72.0, 18.0, n_samples).clip(10, 100)
    brake_cond = rng.normal(74.0, 17.0, n_samples).clip(12, 100)
    tyre_dev_pct = rng.normal(-2.0, 9.5, n_samples).clip(-35, 18)  # % deviation from nominal PSI
    odometer_k = rng.uniform(10, 180, n_samples)
    days_since_service = rng.integers(5, 240, n_samples)
    vehicle_age = rng.integers(1, 9, n_samples)
    idle_mins = rng.exponential(24.0, n_samples).clip(0, 110)
    harsh_braking = rng.poisson(2.2, n_samples).clip(0, 15)
    expected_mileage = rng.choice([4.5, 6.0, 12.0, 21.0, 45.0], n_samples)

    # Fuel efficiency degradation factor based on physical/operational stressors
    efficiency_penalty = (
        np.maximum(0, -tyre_dev_pct) * 0.008
        + np.maximum(0, idle_mins - 20) * 0.0035
        + harsh_braking * 0.014
        + np.maximum(0, engine_temp - 96) * 0.009
        + np.maximum(0, 60 - oil_cond) * 0.0025
        + rng.normal(0, 0.035, n_samples)
    )
    mileage_ratio = np.clip(1.0 - efficiency_penalty, 0.52, 1.08)
    actual_mileage = np.round(expected_mileage * mileage_ratio, 2)

    # Compute transparent risk score for demonstration labels
    stress = (
        np.maximum(0, engine_temp - 96) * 1.9
        + np.maximum(0, 12.1 - battery_v) * 18.0
        + np.maximum(0, vibration - 3.8) * 7.5
        + np.maximum(0, 50 - oil_cond) * 0.65
        + np.maximum(0, 50 - brake_cond) * 0.70
        + np.maximum(0, -tyre_dev_pct - 8) * 1.2
        + np.maximum(0, days_since_service - 140) * 0.18
        + rng.normal(0, 3.0, n_samples)
    )

    risk_idx = np.zeros(n_samples, dtype=int)
    risk_idx[stress >= 16] = 1   # MEDIUM
    risk_idx[stress >= 32] = 2   # HIGH
    risk_idx[stress >= 52] = 3   # CRITICAL

    return pd.DataFrame({
        "engine_temp": engine_temp,
        "battery_v": battery_v,
        "vibration": vibration,
        "oil_cond": oil_cond,
        "brake_cond": brake_cond,
        "tyre_dev_pct": tyre_dev_pct,
        "odometer_k": odometer_k,
        "days_since_service": days_since_service,
        "vehicle_age": vehicle_age,
        "idle_mins": idle_mins,
        "harsh_braking": harsh_braking,
        "expected_mileage": expected_mileage,
        "mileage_ratio": mileage_ratio,
        "actual_mileage": actual_mileage,
        "risk_label": risk_idx,
    })


@dataclass
class FleetMLPipeline:
    scaler: StandardScaler = field(default_factory=StandardScaler)
    iso_forest: IsolationForest = field(init=False)
    xgb_clf: XGBClassifier = field(init=False)
    rf_clf: RandomForestClassifier = field(init=False)
    xgb_reg: XGBRegressor = field(init=False)
    metrics: Dict[str, Any] = field(default_factory=dict)

    def __post_init__(self):
        self.train()

    def train(self) -> Dict[str, Any]:
        df = _generate_training_dataframe()

        # 1. Fuel Anomaly Detection (Isolation Forest)
        fuel_features = ["mileage_ratio", "idle_mins", "tyre_dev_pct", "harsh_braking", "engine_temp"]
        X_fuel = self.scaler.fit_transform(df[fuel_features])
        self.iso_forest = IsolationForest(n_estimators=150, contamination=0.12, random_state=42)
        self.iso_forest.fit(X_fuel)
        iso_preds = self.iso_forest.predict(X_fuel)
        anomaly_rate = float(np.mean(iso_preds == -1))

        # 2. Predictive Maintenance Risk (XGBoost & Random Forest)
        maint_features = [
            "engine_temp", "battery_v", "vibration", "oil_cond",
            "brake_cond", "tyre_dev_pct", "odometer_k", "days_since_service", "vehicle_age"
        ]
        X_m = df[maint_features]
        y_m = df["risk_label"]
        X_m_train, X_m_test, y_m_train, y_m_test = train_test_split(
            X_m, y_m, test_size=0.2, random_state=42, stratify=y_m
        )

        self.xgb_clf = XGBClassifier(
            n_estimators=120, max_depth=4, learning_rate=0.08,
            eval_metric="mlogloss", random_state=42
        )
        self.xgb_clf.fit(X_m_train, y_m_train)
        xgb_pred = self.xgb_clf.predict(X_m_test)

        self.rf_clf = RandomForestClassifier(n_estimators=140, max_depth=8, random_state=42)
        self.rf_clf.fit(X_m_train, y_m_train)
        rf_pred = self.rf_clf.predict(X_m_test)

        # 3. Fuel Efficiency Prediction (XGBoost Regressor)
        reg_features = [
            "expected_mileage", "tyre_dev_pct", "idle_mins",
            "harsh_braking", "engine_temp", "oil_cond", "vehicle_age"
        ]
        X_r = df[reg_features]
        y_r = df["actual_mileage"]
        X_r_train, X_r_test, y_r_train, y_r_test = train_test_split(
            X_r, y_r, test_size=0.2, random_state=42
        )
        self.xgb_reg = XGBRegressor(
            n_estimators=120, max_depth=4, learning_rate=0.08, random_state=42
        )
        self.xgb_reg.fit(X_r_train, y_r_train)
        r_pred = self.xgb_reg.predict(X_r_test)

        importances = dict(zip(maint_features, [round(float(x), 4) for x in self.xgb_clf.feature_importances_]))

        self.metrics = {
            "is_demonstration_model": True,
            "disclaimer": (
                "Models are trained on synthetic operational demonstration data. "
                "Metrics reflect held-out test split performance on simulated data, "
                "not validated real-world mechanical failure labels."
            ),
            "training_samples": len(df),
            "fuel_anomaly_model": {
                "algorithm": "IsolationForest",
                "contamination": 0.12,
                "detected_anomaly_rate_pct": round(anomaly_rate * 100, 2),
            },
            "predictive_maintenance_model": {
                "primary_algorithm": "XGBoostClassifier",
                "benchmark_algorithm": "RandomForestClassifier",
                "xgboost_accuracy": round(float(accuracy_score(y_m_test, xgb_pred)), 4),
                "xgboost_f1_macro": round(float(f1_score(y_m_test, xgb_pred, average="macro")), 4),
                "random_forest_accuracy": round(float(accuracy_score(y_m_test, rf_pred)), 4),
                "random_forest_f1_macro": round(float(f1_score(y_m_test, rf_pred, average="macro")), 4),
                "feature_importances": importances,
            },
            "fuel_efficiency_regression_model": {
                "algorithm": "XGBRegressor",
                "rmse_km_per_l": round(float(math.sqrt(mean_squared_error(y_r_test, r_pred))), 4),
                "r2_score": round(float(r2_score(y_r_test, r_pred)), 4),
            },
            "health_scoring_model": {
                "algorithm": "Transparent Weighted Indicator Model (0-100)",
                "weights": {
                    "engine_temp": 0.20,
                    "battery_voltage": 0.15,
                    "engine_vibration": 0.15,
                    "oil_condition": 0.15,
                    "brake_condition": 0.15,
                    "tyre_pressure": 0.10,
                    "mileage_efficiency": 0.10,
                },
            },
        }
        return self.metrics

    def compute_health_score(self, s: Dict[str, Any]) -> float:
        temp = float(s.get("engine_temperature_c", 90.0))
        batt = float(s.get("battery_voltage", 12.8))
        vib = float(s.get("engine_vibration_mm_s", 2.2))
        oil = float(s.get("oil_condition_pct", 80.0))
        brake = float(s.get("brake_condition_pct", 80.0))
        tyre_dev = abs(float(s.get("tyre_pressure_dev_pct", 0.0)))
        mileage_ratio = float(s.get("mileage_ratio", 1.0))

        temp_score = max(0.0, 100.0 - max(0.0, temp - 94.0) * 4.5)
        batt_score = max(0.0, min(100.0, (batt - 11.0) / (12.8 - 11.0) * 100.0))
        vib_score = max(0.0, 100.0 - max(0.0, vib - 2.8) * 16.0)
        tyre_score = max(0.0, 100.0 - max(0.0, tyre_dev - 4.0) * 3.5)
        eff_score = max(0.0, min(100.0, mileage_ratio * 100.0))

        weighted = (
            0.20 * temp_score
            + 0.15 * batt_score
            + 0.15 * vib_score
            + 0.15 * oil
            + 0.15 * brake
            + 0.10 * tyre_score
            + 0.10 * eff_score
        )
        return round(float(np.clip(weighted, 5.0, 100.0)), 1)

    def analyze_fuel(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        exp_m = max(0.5, float(payload.get("expected_mileage_km_per_l", 15.0)))
        act_m = max(0.5, float(payload.get("actual_mileage_km_per_l", exp_m)))
        dist = max(1.0, float(payload.get("distance_km", 100.0)))
        fuel_price = float(payload.get("fuel_price_inr", 95.0))
        idle_mins = float(payload.get("idle_duration_minutes", 15.0))
        tyre_dev = float(payload.get("tyre_pressure_dev_pct", 0.0))
        harsh_braking = float(payload.get("harsh_braking_count", 1.0))
        engine_temp = float(payload.get("engine_temperature_c", 90.0))
        oil_cond = float(payload.get("oil_condition_pct", 80.0))
        vehicle_age = float(payload.get("vehicle_age", 3))

        ratio = act_m / exp_m
        X_f = self.scaler.transform([[ratio, idle_mins, tyre_dev, harsh_braking, engine_temp]])
        iso_label = int(self.iso_forest.predict(X_f)[0])
        raw_score = float(self.iso_forest.decision_function(X_f)[0])  # negative => more anomalous

        predicted_m = float(self.xgb_reg.predict(np.array([[
            exp_m, tyre_dev, idle_mins, harsh_braking, engine_temp, oil_cond, vehicle_age
        ]]))[0])

        loss_pct = max(0.0, round((1.0 - ratio) * 100.0, 1))
        is_anomaly = (iso_label == -1) or (loss_pct >= 15.0)

        possible_causes: List[str] = []
        recommendations: List[str] = []
        if tyre_dev <= -8.0:
            possible_causes.append(f"Under-inflated tyres ({tyre_dev:.1f}% below nominal pressure) increasing rolling resistance")
            recommendations.append("Check and restore tyre pressure to manufacturer specification")
        if idle_mins >= 30:
            possible_causes.append(f"Elevated engine idling ({idle_mins:.0f} min/day) consuming fuel without distance covered")
            recommendations.append("Reduce unnecessary idling through driver coaching and idle-stop discipline")
        if harsh_braking >= 4:
            possible_causes.append(f"Frequent harsh braking ({int(harsh_braking)} events) indicating aggressive driving cycles")
            recommendations.append("Analyse aggressive driving patterns and schedule eco-driving feedback")
        if engine_temp >= 98:
            possible_causes.append(f"Elevated engine operating temperature ({engine_temp:.1f}°C) possibly affecting combustion efficiency")
            recommendations.append("Inspect cooling system and schedule engine tuning diagnostics")
        if not possible_causes and is_anomaly:
            possible_causes.append("Possible clogged air filter, fuel injector fouling, or engine tuning drift (unconfirmed without physical inspection)")
            recommendations.extend(["Inspect air filter and fuel system", "Schedule a professional engine inspection"])
        if not recommendations:
            recommendations.append("Continue routine preventive monitoring; fuel efficiency is within normal band")

        expected_fuel = dist / exp_m
        actual_fuel = dist / act_m
        extra_fuel = max(0.0, actual_fuel - expected_fuel)
        # Scale daily/sample trip excess to estimated monthly impact (assuming ~26 active days if single day)
        sample_days = max(1.0, float(payload.get("sample_days", 1.0)))
        monthly_extra_cost = round((extra_fuel * fuel_price) / sample_days * 26.0, 0)
        confidence = round(float(np.clip(72.0 + abs(raw_score) * 110.0 + (loss_pct * 0.4), 60.0, 96.0)), 1)

        return {
            "is_anomaly": bool(is_anomaly),
            "anomaly_score": round(-raw_score, 4),
            "expected_mileage_km_per_l": round(exp_m, 2),
            "actual_mileage_km_per_l": round(act_m, 2),
            "ml_predicted_mileage_km_per_l": round(predicted_m, 2),
            "fuel_efficiency_loss_pct": loss_pct,
            "estimated_monthly_extra_cost_inr": monthly_extra_cost,
            "possible_causes": possible_causes,
            "recommendations": recommendations,
            "confidence_pct": confidence,
            "verification_note": "Diagnostic hypotheses based on operational telemetry; physical inspection is required to confirm mechanical faults.",
        }

    def predict_maintenance(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        engine_temp = float(payload.get("engine_temperature_c", 90.0))
        battery_v = float(payload.get("battery_voltage", 12.8))
        vibration = float(payload.get("engine_vibration_mm_s", 2.2))
        oil_cond = float(payload.get("oil_condition_pct", 80.0))
        brake_cond = float(payload.get("brake_condition_pct", 80.0))
        tyre_dev = float(payload.get("tyre_pressure_dev_pct", 0.0))
        odo_k = float(payload.get("odometer_km", 50000.0)) / 1000.0
        days_since = float(payload.get("days_since_last_service", 45.0))
        age = float(payload.get("vehicle_age", 3.0))

        X_in = np.array([[engine_temp, battery_v, vibration, oil_cond, brake_cond, tyre_dev, odo_k, days_since, age]])
        probs = self.xgb_clf.predict_proba(X_in)[0]
        pred_idx = int(np.argmax(probs))
        risk_level = RISK_LABELS[pred_idx]
        confidence = round(float(probs[pred_idx] * 100.0), 1)
        health_score = self.compute_health_score(payload)

        # Determine primary predicted category & estimated cost
        category = "GeneralService"
        est_cost = 3500.0
        reasons: List[str] = []

        if engine_temp >= 100.0 or vibration >= 4.2 or oil_cond <= 40.0:
            category = "Engine"
            est_cost = 14500.0
            if engine_temp >= 100.0:
                reasons.append(f"Engine temp elevated at {engine_temp:.1f}°C")
            if vibration >= 4.2:
                reasons.append(f"Engine vibration high at {vibration:.1f} mm/s")
            if oil_cond <= 40.0:
                reasons.append(f"Oil condition degraded to {oil_cond:.0f}%")
        elif battery_v <= 11.9:
            category = "Battery"
            est_cost = 6800.0
            reasons.append(f"Battery voltage low at {battery_v:.2f}V (risk of cranking failure)")
        elif brake_cond <= 45.0:
            category = "Brake"
            est_cost = 7200.0
            reasons.append(f"Brake lining/condition at {brake_cond:.0f}%")
        elif tyre_dev <= -10.0:
            category = "Tyre"
            est_cost = 9500.0
            reasons.append(f"Tyre pressure deviation {tyre_dev:.1f}% below baseline")
        else:
            reasons.append(f"Routine interval check ({int(days_since)} days since last service)")

        lead_days = {"CRITICAL": 2, "HIGH": 7, "MEDIUM": 18, "LOW": 45}[risk_level]
        rec_date = (date.today() + timedelta(days=lead_days)).isoformat()

        return {
            "health_score": health_score,
            "risk_level": risk_level,
            "predicted_category": category,
            "recommended_inspection_date": rec_date,
            "estimated_cost_inr": est_cost,
            "confidence_pct": confidence,
            "explanation": f"XGBoost risk classification ({risk_level}, {confidence}% confidence): " + "; ".join(reasons) + ". (Demonstration model)",
            "class_probabilities": {RISK_LABELS[i]: round(float(probs[i]), 3) for i in range(4)},
            "is_demonstration_model": True,
        }


pipeline = FleetMLPipeline()
