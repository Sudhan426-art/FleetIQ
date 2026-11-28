# FleetIQ — AI-Powered Intelligent Fleet Management & Predictive Vehicle Maintenance System
Live Link For Demo : https://fleetiq-web.onrender.com

FleetIQ is an enterprise-grade, full-stack AI fleet intelligence platform built with **React + TypeScript + Tailwind CSS**, **ASP.NET Core Web API (C# / EF Core)**, **Python FastAPI + Scikit-learn + XGBoost**, and **Microsoft SQL Server**.

> **Demonstration Data Notice:** The included 1,200-record operational dataset (`data/fleetiq_simulated_operations_1200.csv`) and GPS tracking coordinates are **simulated demonstration data**. ML models are trained on synthetic demonstration splits and clearly labeled as demonstration models.

---

## Architecture

```
FleetIQ/
├── frontend/          # React 18, TypeScript, Tailwind CSS, Recharts, Lucide, Leaflet, jsPDF
├── backend/
│   └── FleetIQ.API/   # ASP.NET Core Web API (.NET 10), EF Core, JWT Auth, RBAC, CSV/XLSX Import
├── ai-service/        # Python 3.11, FastAPI, Pandas, NumPy, Scikit-learn, XGBoost
├── database/
│   └── schema.sql     # Microsoft SQL Server schema (15 tables, FKs, indexes, constraints)
└── data/
    ├── generate_dataset.py
    └── fleetiq_simulated_operations_1200.csv  # 1,200 simulated operation records
```

---

## Key Modules Implemented

1. **Role-Based JWT Authentication**: `SuperAdmin`, `FleetManager`, `MaintenanceManager`, `ClientOwner`
2. **Executive Dashboard**: 10 live KPIs, 7 interactive Recharts visualizations, date/vehicle/category filters
3. **Vehicle Management**: Full CRUD, search/filter, vehicle profile modal, service history, 30-day telemetry chart
4. **Intelligent Fuel Analytics**: Isolation Forest anomaly detection, expected vs actual mileage, idle fuel loss, financial impact, and non-speculative diagnostic hypotheses
5. **AI Predictive Maintenance**: XGBoost & Random Forest risk classification (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), transparent weighted health score (0–100), and real computed test-split metrics
6. **Driver Behaviour Analytics**: Safety & fuel-efficiency scores, harsh braking, overspeeding, idling, coaching recommendations
7. **AI Recommendation Engine & Q&A**: 10-field actionable recommendations + natural-language Q&A grounded in live backend telemetry
8. **Vehicle Cost Optimization**: Monthly/annual operating cost, cost/km, unnecessary expenditure, underutilized & high-cost flags
9. **Route & Vehicle Utilization**: Interactive OpenStreetMap / Leaflet visualization, simulated trip history, utilization %
10. **Tyre & Battery Monitoring**: Tyre pressure/wear/replacement forecasts and battery voltage/charging health
11. **Alert & Notification System**: Priority-tagged alerts with read/resolve workflow
12. **Data Import & Validation**: CSV & Excel (`.xlsx`) upload, row preview, missing/invalid validation, SQL persistence, import history
13. **Executive PDF Reports**: 6 downloadable PDF reports (`Fleet Performance`, `Fuel Efficiency`, `Maintenance Prediction`, `Driver Behaviour`, `Cost Optimization`, `AI Recommendation`)

---

## Prerequisites

- **Node.js** 20+ & npm
- **.NET SDK** 10.0+ (or 8.0+)
- **Python** 3.11+
- **Microsoft SQL Server** (or SQLite dev fallback configured in `appsettings.Development.json`)

---

## Installation & Execution Instructions

### 1. Database Setup (Microsoft SQL Server)
Run `database/schema.sql` against your SQL Server instance, then update `ConnectionStrings:SqlServer` in `backend/FleetIQ.API/appsettings.json` and set `"Database:Provider": "SqlServer"`.

*(For zero-config local development without SQL Server, `appsettings.Development.json` defaults `"Database:Provider": "Sqlite"` and automatically creates & seeds `fleetiq_dev.db` from `data/fleetiq_simulated_operations_1200.csv`.)*

### 2. Start the Python AI/ML Service (Port 8000)
```powershell
cd ai-service
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\uvicorn main:app --host 0.0.0.0 --port 8000
```

### 3. Start the ASP.NET Core Backend API (Port 5050)
```powershell
cd backend\FleetIQ.API
dotnet run --urls "http://localhost:5050"
```
Swagger UI is available at `http://localhost:5050/swagger`.

### 4. Start the React Frontend (Port 5173)
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Demo Login Credentials

Password for all demo accounts: **`FleetIQ@2026`**

| Role | Email |
| :--- | :--- |
| **Super Admin** | `admin@fleetiq.ai` |
| **Fleet Manager** | `fleet@fleetiq.ai` |
| **Maintenance Manager** | `maint@fleetiq.ai` |
| **Client / Business Owner** | `client@fleetiq.ai` |
