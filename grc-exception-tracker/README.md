# GRC Guard: Exception & Policy Waiver Management System

**GRC Guard** is a professional, full-stack Governance, Risk & Compliance (GRC) portfolio dashboard built for cybersecurity audits. It automates security policy waiver ingestion, executes a 4-component risk scoring engine, trains statistical machine learning outlier models (Isolation Forest) alongside deterministic rule compliance validation, and exposes actionable security metrics through a premium, dark-mode security portal.

---

## 🏗️ System Architecture

```text
               +-------------------------------------------+
               |  Ingestion Tier (pandas, numpy, scikit)   |
               |  Loads & Cleans Waiver CSV datasets       |
               +-------------------------------------------+
                                     |
                                     v
               +-------------------------------------------+
               |      GRC Risk & Anomaly Engines           |
               |  * Heuristics (Rules-based check)         |
               |  * ML Outlier (Isolation Forest)          |
               |  * Weighted Scoring (0-100 formula)       |
               +-------------------------------------------+
                                     |
                                     v
               +-------------------------------------------+
               |      Database Layer (SQLite / SQLAlchemy) |
               |      Stores: Exceptions, Alerts, Metrics  |
               +-------------------------------------------+
                                     |
                                     v
               +-------------------------------------------+
               |        Flask API Server (Port 5000)       |
               |  Exposes Heatmaps, Stats, Timelines, PDFs |
               +-------------------------------------------+
                                     |
                                     v
               +-------------------------------------------+
               |       React / Vite / Tailwind UI (Port 3000)|
               |  Visualizes Heatmaps, Trends, Slide-overs|
               +-------------------------------------------+
```

---

## 🚀 Local Setup Instructions

No Docker container is required. You can run both the backend API and the frontend dashboard locally using the following steps:

### 1. Ingest Data & Start Backend API
```bash
# Navigate to the backend directory
cd backend

# Install dependencies (Python 3.11+)
pip install -r requirements.txt

# Run the ingestion script (Auto-generates mockup CSV data if missing!)
python ingest.py

# Start the Flask API server
python app.py
```
*Note: The backend API runs at `http://localhost:5000`.*

### 2. Start Frontend App
```bash
# Navigate to the frontend directory
cd frontend

# Install package dependencies
npm install

# Start the Vite React development server
npm run dev
```
*Note: The frontend dashboard runs at `http://localhost:3000`.*

---

## 📂 CSV Files Drop-In

If you have pre-existing custom compliance datasets, copy the following files directly to the `backend/sample_data/` folder before running `python ingest.py`:
1. `exception_registry.csv` — Contains policy reference, requester, department, justification, start date, expiry date, status, etc.
2. `exception_labels.csv` — Labeled CSV anomalies with manually identified threat levels and explanations.

---

## 📈 Compliance Methodologies

### 1. Risk Scoring Formula
The risk score (0-100) evaluates four distinct security metrics:
$$\text{Risk Score} = \text{Type Weight (30)} + \text{Duration Score (25)} + \text{Anomaly Flag (30)} + \text{Justification Vagueness (15)}$$

*   **Exception Type Weight (30 pts)**: High-assurance interfaces (Admin/Root access $\rightarrow$ 30) down to sandboxes (Dev environment $\rightarrow$ 10).
*   **Duration Score (25 pts)**: Longer durations represent greater credential exposure times ($>365\text{ days} \rightarrow 25$). Unknown durations default to moderate risk (12).
*   **Anomaly Flag (30 pts)**: Flagged anomalies add points based on severity (Critical $\rightarrow$ 30, High $\rightarrow$ 22, Medium $\rightarrow$ 14, Low $\rightarrow$ 7).
*   **Justification Vagueness (15 pts)**: Scans for vague phrases (`business need`, `emergency`, `legacy`, etc.). 2+ matches $\rightarrow$ 15, 1 match $\rightarrow$ 8.

### 2. Multi-Tier Anomaly Detection
*   **Rule Heuristics**: Captures active-but-expired waivers (Critical), long-running unreviewed items (High), approval bottlenecks stalled $>30$ days (Medium), and long-lived high-risk items (Medium).
*   **ML Outlier Isolation**: Fits a `scikit-learn` `IsolationForest` model on `duration_days` and `risk_score` dimensions to isolate statistical anomalies.

### 3. Compliance Framework Mappings
*   **NIST SP 800-53 (AC-2, RA-3)**: Implements lifecycle validation, expiry alerts, and formal risk grading for system access authorizations.
*   **GDPR Article 25 (Privacy by Design)**: Flags data access anomalies to preemptively mitigate customer records leakage.
*   **CIS Control 1.1 / 5.1**: Compiles structured audit logs, CSV exports, and printable PDF audit sheets for executive reviews.

---

## 🛡️ Judge Demo Flow

When presenting GRC Guard to the judges, demonstrate the following flows:
1.  **Dashboard Overview**: Highlight the **Stat Cards** highlighting active vs expired-active violations, the **Interactive Risk Heatmap** (rows = exception types, columns = departments) mapping cell weights, the **Timeline Bar Chart** showing future expiration backlogs, and the **Historical Waiver Trend Chart** showing backlog growth.
2.  **Slide-Over Analysis**: Click any exception row to trigger the slide-over drawer showing the **Explainable Risk Score progress bars** (justifying *exactly* how the risk score was calculated), compliance violations flags, and the requester's **Identity Risk Accumulation Index** (explaining cumulative hazard from holding multiple waivers).
3.  **Auditor Portal**: Visit the `/audit` page to view key framework recommendations and download the ReportLab PDF and CSV sheets.
