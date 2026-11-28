"""
FleetIQ - FastAPI AI/ML Microservice
Exposes endpoints for:
- Fuel Consumption Anomaly Detection & Regression
- Predictive Maintenance Risk & Health Scoring
- Intelligent 10-Field Fleet Recommendations
- Data-Grounded AI Explanation Q&A
"""

from typing import Any, Dict, List, Optional
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from ml_pipeline import pipeline

app = FastAPI(
    title="FleetIQ AI/ML Service",
    version="1.0.0",
    description="Predictive maintenance, fuel anomaly detection, and recommendation engine for FleetIQ",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class FuelAnalysisRequest(BaseModel):
    vehicle_code: str = "VH-1001"
    expected_mileage_km_per_l: float
    actual_mileage_km_per_l: float
    distance_km: float = 100.0
    fuel_price_inr: float = 95.0
    idle_duration_minutes: float = 15.0
    tyre_pressure_dev_pct: float = 0.0
    harsh_braking_count: float = 1.0
    engine_temperature_c: float = 90.0
    oil_condition_pct: float = 80.0
    vehicle_age: int = 3
    sample_days: float = 1.0


class MaintenanceRequest(BaseModel):
    vehicle_code: str = "VH-1001"
    engine_temperature_c: float = 90.0
    battery_voltage: float = 12.8
    engine_vibration_mm_s: float = 2.2
    oil_condition_pct: float = 80.0
    brake_condition_pct: float = 80.0
    tyre_pressure_dev_pct: float = 0.0
    odometer_km: float = 50000.0
    days_since_last_service: float = 45.0
    vehicle_age: int = 3
    mileage_ratio: float = 1.0


class FleetVehicleSnapshot(BaseModel):
    vehicle_id: int
    vehicle_code: str
    registration_number: str
    vehicle_type: str
    driver_name: Optional[str] = None
    expected_mileage_km_per_l: float
    actual_mileage_km_per_l: float
    monthly_fuel_cost_inr: float
    monthly_maintenance_cost_inr: float
    engine_temperature_c: float
    battery_voltage: float
    engine_vibration_mm_s: float
    oil_condition_pct: float
    brake_condition_pct: float
    tyre_pressure_dev_pct: float
    idle_duration_minutes: float
    harsh_braking_count: int
    odometer_km: float
    days_since_last_service: int
    vehicle_age: int


class QARequest(BaseModel):
    question: str
    fleet_snapshot: List[FleetVehicleSnapshot] = []


@app.get("/")
def root():
    return {
        "service": "FleetIQ AI/ML Service",
        "status": "running",
        "docs": "/docs",
        "health": "/health",
        "metrics": "/models/metrics",
        "frontend_ui": "http://localhost:5173",
    }


@app.get("/health")
def health():
    return {"status": "healthy", "service": "FleetIQ AI/ML Service"}


@app.get("/models/metrics")
def get_model_metrics():
    return pipeline.metrics


@app.post("/models/retrain")
def retrain_models():
    return pipeline.train()


@app.post("/analyze/fuel")
def analyze_fuel(req: FuelAnalysisRequest):
    return pipeline.analyze_fuel(req.model_dump())


@app.post("/predict/maintenance")
def predict_maintenance(req: MaintenanceRequest):
    return pipeline.predict_maintenance(req.model_dump())


@app.post("/analyze/fleet-recommendations")
def generate_fleet_recommendations(vehicles: List[FleetVehicleSnapshot]):
    results = []
    for v in vehicles:
        ratio = v.actual_mileage_km_per_l / max(0.5, v.expected_mileage_km_per_l)
        fuel_res = pipeline.analyze_fuel({
            "expected_mileage_km_per_l": v.expected_mileage_km_per_l,
            "actual_mileage_km_per_l": v.actual_mileage_km_per_l,
            "distance_km": 120.0,
            "idle_duration_minutes": v.idle_duration_minutes,
            "tyre_pressure_dev_pct": v.tyre_pressure_dev_pct,
            "harsh_braking_count": v.harsh_braking_count,
            "engine_temperature_c": v.engine_temperature_c,
            "oil_condition_pct": v.oil_condition_pct,
            "vehicle_age": v.vehicle_age,
        })
        maint_res = pipeline.predict_maintenance({
            "engine_temperature_c": v.engine_temperature_c,
            "battery_voltage": v.battery_voltage,
            "engine_vibration_mm_s": v.engine_vibration_mm_s,
            "oil_condition_pct": v.oil_condition_pct,
            "brake_condition_pct": v.brake_condition_pct,
            "tyre_pressure_dev_pct": v.tyre_pressure_dev_pct,
            "odometer_km": v.odometer_km,
            "days_since_last_service": v.days_since_last_service,
            "vehicle_age": v.vehicle_age,
            "mileage_ratio": ratio,
        })

        if fuel_res["is_anomaly"]:
            results.append({
                "vehicle_id": v.vehicle_id,
                "registration_number": v.registration_number,
                "category": "Fuel",
                "problem_detected": f"Fuel efficiency dropped by {fuel_res['fuel_efficiency_loss_pct']}% ({v.actual_mileage_km_per_l:.1f} vs expected {v.expected_mileage_km_per_l:.1f} km/L).",
                "possible_reasons": "; ".join(fuel_res["possible_causes"]),
                "supporting_data": f"Idle: {v.idle_duration_minutes:.0f} min/day | Tyre dev: {v.tyre_pressure_dev_pct:.1f}% | Harsh braking: {v.harsh_braking_count}/day",
                "risk_level": "HIGH" if fuel_res["fuel_efficiency_loss_pct"] >= 20 else "MEDIUM",
                "recommended_solution": "; ".join(fuel_res["recommendations"]),
                "estimated_cost_inr": 1800.0,
                "potential_monthly_savings_inr": fuel_res["estimated_monthly_extra_cost_inr"],
                "priority": "HIGH" if fuel_res["fuel_efficiency_loss_pct"] >= 20 else "MEDIUM",
                "confidence_score_pct": fuel_res["confidence_pct"],
            })

        if maint_res["risk_level"] in ("HIGH", "CRITICAL"):
            results.append({
                "vehicle_id": v.vehicle_id,
                "registration_number": v.registration_number,
                "category": maint_res["predicted_category"],
                "problem_detected": f"Elevated {maint_res['predicted_category']} maintenance risk (Health Score: {maint_res['health_score']}/100).",
                "possible_reasons": maint_res["explanation"],
                "supporting_data": f"Engine: {v.engine_temperature_c:.1f}°C | Battery: {v.battery_voltage:.2f}V | Oil: {v.oil_condition_pct:.0f}% | Brake: {v.brake_condition_pct:.0f}%",
                "risk_level": maint_res["risk_level"],
                "recommended_solution": f"Schedule {maint_res['predicted_category']} inspection by {maint_res['recommended_inspection_date']}.",
                "estimated_cost_inr": maint_res["estimated_cost_inr"],
                "potential_monthly_savings_inr": round(maint_res["estimated_cost_inr"] * 1.45, 0),
                "priority": maint_res["risk_level"],
                "confidence_score_pct": maint_res["confidence_pct"],
            })
    return {"recommendations": results, "count": len(results)}


@app.post("/qa/ask")
def ask_fleet_qa(req: QARequest):
    q = req.question.lower()
    fleet = req.fleet_snapshot
    if not fleet:
        return {
            "answer": "No vehicle telemetry records were supplied to analyze. Please ensure fleet data is loaded.",
            "grounded_vehicles": [],
        }

    if "fuel" in q or "consuming" in q or "mileage" in q:
        worst = sorted(
            fleet,
            key=lambda x: x.actual_mileage_km_per_l / max(0.5, x.expected_mileage_km_per_l),
        )[:3]
        lines = []
        for v in worst:
            drop = round((1 - v.actual_mileage_km_per_l / max(0.5, v.expected_mileage_km_per_l)) * 100, 1)
            lines.append(
                f"• {v.registration_number} ({v.vehicle_type}): {v.actual_mileage_km_per_l:.1f} vs {v.expected_mileage_km_per_l:.1f} km/L "
                f"({drop}% drop). Telemetry shows {v.idle_duration_minutes:.0f} min/day idling, tyre deviation {v.tyre_pressure_dev_pct:.1f}%, "
                f"and {v.harsh_braking_count} harsh braking events/day."
            )
        return {
            "answer": "Vehicles with the highest fuel efficiency degradation based on current telemetry:\n" + "\n".join(lines)
            + "\n\nRecommended next steps: inspect tyre pressure, air filter, reduce idle time, and review driver acceleration/braking.",
            "grounded_vehicles": [v.registration_number for v in worst],
        }

    if "maintenance" in q or "immediate" in q or "priorit" in q or "week" in q:
        scored = []
        for v in fleet:
            res = pipeline.predict_maintenance({
                "engine_temperature_c": v.engine_temperature_c,
                "battery_voltage": v.battery_voltage,
                "engine_vibration_mm_s": v.engine_vibration_mm_s,
                "oil_condition_pct": v.oil_condition_pct,
                "brake_condition_pct": v.brake_condition_pct,
                "tyre_pressure_dev_pct": v.tyre_pressure_dev_pct,
                "odometer_km": v.odometer_km,
                "days_since_last_service": v.days_since_last_service,
                "vehicle_age": v.vehicle_age,
                "mileage_ratio": v.actual_mileage_km_per_l / max(0.5, v.expected_mileage_km_per_l),
            })
            scored.append((res["health_score"], v, res))
        scored.sort(key=lambda item: item[0])
        top = scored[:3]
        lines = [
            f"• {v.registration_number}: Health {h}/100 ({r['risk_level']} risk - {r['predicted_category']}). "
            f"Inspect by {r['recommended_inspection_date']} (Est. ₹{r['estimated_cost_inr']:,.0f})."
            for h, v, r in top
        ]
        return {
            "answer": "Priority maintenance vehicles ranked by ML health score:\n" + "\n".join(lines),
            "grounded_vehicles": [v.registration_number for _, v, _ in top],
        }

    if "cost" in q or "expense" in q or "reduce" in q or "saving" in q:
        costly = sorted(
            fleet,
            key=lambda x: x.monthly_fuel_cost_inr + x.monthly_maintenance_cost_inr,
            reverse=True,
        )[:3]
        total_monthly = sum(v.monthly_fuel_cost_inr + v.monthly_maintenance_cost_inr for v in fleet)
        lines = [
            f"• {v.registration_number}: ₹{v.monthly_fuel_cost_inr + v.monthly_maintenance_cost_inr:,.0f}/mo "
            f"(Fuel ₹{v.monthly_fuel_cost_inr:,.0f} + Maint ₹{v.monthly_maintenance_cost_inr:,.0f})"
            for v in costly
        ]
        return {
            "answer": f"Total current monthly fleet operating cost across {len(fleet)} vehicles is ₹{total_monthly:,.0f}.\n"
            f"Highest cost vehicles:\n" + "\n".join(lines)
            + "\n\nTo reduce monthly expenses: address tyre under-inflation & idle time on high-fuel-drop units, and schedule preventive service before reactive breakdowns.",
            "grounded_vehicles": [v.registration_number for v in costly],
        }

    if "driver" in q:
        poor_drivers = sorted(fleet, key=lambda x: x.harsh_braking_count * 2 + x.idle_duration_minutes * 0.2, reverse=True)[:3]
        lines = [
            f"• {v.driver_name or 'Unassigned'} ({v.registration_number}): {v.harsh_braking_count} harsh braking events/day, "
            f"{v.idle_duration_minutes:.0f} min/day idle, {v.actual_mileage_km_per_l:.1f}/{v.expected_mileage_km_per_l:.1f} km/L."
            for v in poor_drivers
        ]
        return {
            "answer": "Drivers with the highest fuel-wasting behaviour indicators:\n" + "\n".join(lines),
            "grounded_vehicles": [v.registration_number for v in poor_drivers],
        }

    return {
        "answer": f"Analyzed {len(fleet)} active fleet vehicles. Ask about fuel consumption, immediate maintenance, highest operating costs, monthly savings, or driver efficiency for data-grounded insights.",
        "grounded_vehicles": [],
    }
