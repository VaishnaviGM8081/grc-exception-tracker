import os
import pandas as pd
import numpy as np
import datetime
from sqlalchemy.orm import Session

from database import init_db, SessionLocal
from models import Exception as GRCException
import risk_scorer
import anomaly_detector
import alert_engine

REGISTRY_PATH = "sample_data/exception_registry.csv"
LABELS_PATH = "sample_data/exception_labels.csv"

def generate_mock_data():
    """Generates realistic compliance exception and label datasets for testing/demo."""
    os.makedirs("sample_data", exist_ok=True)
    
    # 1. Generate Exception Registry CSV
    if not os.path.exists(REGISTRY_PATH):
        print("Mock exception registry not found. Generating sample data...")
        exceptions = [
            # EXC-0001: Active, expired (CRITICAL alert + Rule 1 anomaly)
            ["EXC-0001", "ISO-27001 Access Control Standard", "Admin/Root access", "John Doe", "Alice Smith", "Engineering", "Active", "2025-01-10", "2025-01-12", "2025-01-12", "2025-06-01", "2025-03-01", "Legacy root access for database maintenance"],
            # EXC-0002: Active, high risk type + active > 90 days (Rule 4 anomaly)
            ["EXC-0002", "PCI-DSS Encryption Policy", "Encryption waiver", "Bob Jones", "Alice Smith", "Finance", "Active", "2026-01-10", "2026-01-11", "2026-01-11", "2026-12-31", "2026-02-01", "Waiver for storing legacy credit card formats due to business need"],
            # EXC-0003: Active, marked as anomaly in CSV (CRITICAL CSV anomaly)
            ["EXC-0003", "Data Privacy Regulation Waiver", "Data access", "Charlie Brown", "Frank Miller", "HR", "Active", "2026-02-15", "2026-02-16", "2026-02-16", "2027-02-16", "2026-02-16", "HR database read privileges for reporting project. Emergency access."],
            # EXC-0004: Pending, stalled for > 30 days (Rule 3 anomaly)
            ["EXC-0004", "External Cloud Ingress Control", "Firewall rule", "David Green", "Pending", "IT Security", "Pending", "2026-04-01", "", "2026-04-01", "2026-10-01", "", "Open ingress port 22 to testing subnet. temporary requirement"],
            # EXC-0005: Active, long running > 180 days with no review in > 90 days (Rule 2 anomaly)
            ["EXC-0005", "NIST Core System Security", "Admin/Root access", "Emma Watson", "Frank Miller", "Operations", "Active", "2025-09-01", "2025-09-02", "2025-09-02", "2027-09-02", "2025-09-02", "Root level SSH key for server farm deployment automation."],
            # EXC-0006: Active, normal, high risk type, short duration
            ["EXC-0006", "Access Governance Policy", "Admin/Root access", "Frank Wright", "Alice Smith", "Engineering", "Active", "2026-06-01", "2026-06-02", "2026-06-02", "2026-07-02", "2026-06-02", "Temporary administrative rights to perform cluster migrations. Approved via ticket #9812."],
            # EXC-0007: Active, normal, moderate risk, firewall
            ["EXC-0007", "Network Segmentation Rules", "Firewall rule", "Grace Hopper", "Bob Jones", "Sales", "Active", "2026-05-15", "2026-05-16", "2026-05-16", "2026-11-16", "2026-05-16", "Permit outbound HTTP/S port 8080 traffic to external demo environments."],
            # EXC-0008: Expired status (normal)
            ["EXC-0008", "Development Sandbox Restrictions", "Dev environment", "Henry Ford", "Frank Miller", "Engineering", "Expired", "2025-10-01", "2025-10-02", "2025-10-02", "2026-01-01", "2025-10-02", "Sandbox container network isolation waiver for software integrations. n/a."],
            # EXC-0009: Revoked status (normal)
            ["EXC-0009", "Intellectual Property Policy", "Data access", "Isabella Ross", "Bob Jones", "Legal", "Revoked", "2026-01-05", "2026-01-06", "2026-01-06", "2026-07-06", "2026-01-06", "Allow data extraction for external compliance auditors."],
            # EXC-0010: Active, normal, dev environment
            ["EXC-0010", "Dev Environment Baseline Configuration", "Dev environment", "Jack London", "Frank Miller", "Engineering", "Active", "2026-06-10", "2026-06-11", "2026-06-11", "2026-12-11", "2026-06-11", "Waiver to disable multi-factor authentication on developer mock sandbox environments."],
            # EXC-0011: Active, expiring in 5 days (EXPIRING_SOON_7 alert)
            ["EXC-0011", "Encryption Standard Waiver", "Encryption waiver", "Karen Black", "Alice Smith", "Finance", "Active", "2026-01-01", "2026-01-02", "2026-01-02", "2026-06-26", "2026-01-02", "Store customer backups in plaintext format for legacy recovery server."],
            # EXC-0012: Active, expiring in 15 days (EXPIRING_SOON_30 alert)
            ["EXC-0012", "External Cloud Ingress Control", "Firewall rule", "Leo Messi", "Bob Jones", "Marketing", "Active", "2026-02-01", "2026-02-02", "2026-02-02", "2026-07-06", "2026-02-02", "Public firewall bypass to support remote influencer marketing agency. see ticket"],
            # EXC-0013: Active, stalled review for last_reviewed_date > 12 months (NO_REVIEW_12_MONTHS alert)
            ["EXC-0013", "Network Segmentation Rules", "Firewall rule", "Meryl Streep", "Alice Smith", "IT Security", "Active", "2025-01-01", "2025-01-02", "2025-01-02", "2027-01-02", "2025-01-02", "Permanent firewall bypass for legacy backup tunnel between Data Centers."],
            # EXC-0014: Active, identity risk accumulation test (John Doe has EXC-0001, EXC-0014, EXC-0015)
            ["EXC-0014", "ISO-27001 Access Control Standard", "Admin/Root access", "John Doe", "Frank Miller", "Engineering", "Active", "2026-05-01", "2026-05-02", "2026-05-02", "2026-12-31", "2026-05-02", "Allow terminal execution privileges to developer tools. emergency legacy requirement"],
            # EXC-0015: Active, third exception for John Doe
            ["EXC-0015", "PCI-DSS Encryption Policy", "Encryption waiver", "John Doe", "Alice Smith", "Engineering", "Active", "2026-04-10", "2026-04-12", "2026-04-12", "2026-10-12", "2026-04-12", "Decrypt test files containing synthetic payment fields during regression testing. temporary validation."],
            # EXC-0016: Active, very long running but normal
            ["EXC-0016", "ISO-27001 Access Control Standard", "Dev environment", "Neo Reeves", "Frank Miller", "Engineering", "Active", "2025-01-01", "2025-01-01", "2025-01-01", "2026-12-31", "2026-06-20", "Long term sandbox access for core infrastructure development testing."]
        ]
        
        df_reg = pd.DataFrame(exceptions, columns=[
            "exception_id", "policy_name", "exception_type", "requester", "approver", 
            "department", "status", "request_date", "approval_date", "start_date", 
            "expiry_date", "last_reviewed_date", "justification"
        ])
        df_reg.to_csv(REGISTRY_PATH, index=False)
        print(f"Generated {len(exceptions)} mock registry records in {REGISTRY_PATH}.")
        
    # 2. Generate Exception Labels CSV (Anomaly Definitions)
    if not os.path.exists(LABELS_PATH):
        # CSV label is_anomaly anomalies
        labels = [
            # EXC-0003: anomalous request
            ["EXC-0003", "True", "DATA_LEAK_RISK", "CRITICAL", "Requester requested root read privileges to active HR systems from offsite network segment without justification"],
            # EXC-0007: non-anomalous standard firewall
            ["EXC-0007", "False", "", "", ""],
            # EXC-0014: labeled anomaly in CSV
            ["EXC-0014", "True", "CREDENTIAL_SHARING_HAZARD", "HIGH", "Shared developer credential used to sign this waiver request from John Doe."]
        ]
        df_lbl = pd.DataFrame(labels, columns=[
            "exception_id", "is_anomaly", "anomaly_type", "anomaly_severity", "anomaly_explanation"
        ])
        df_lbl.to_csv(LABELS_PATH, index=False)
        print(f"Generated mock label records in {LABELS_PATH}.")

def load_data(today=None):
    """
    Reads exception registry and anomaly labels, merges them, computes duration,
    runs Isolation Forest (ML) and rules-based anomaly detection, computes risk scores,
    and inserts/updates the SQLite database. Finally, triggers the alert generator.
    """
    if today is None:
        # Freeze today to 2026-06-21 for matching data setups if needed
        # We'll use datetime.date(2026, 6, 21) as 'today' to make sure the time-sensitive rules trigger
        today = datetime.date(2026, 6, 21)
    
    # 1. Initialize databases and auto-generate datasets if missing
    init_db()
    generate_mock_data()
    
    print(f"Loading data with GRC Engine (Effective date: {today.isoformat()})...")
    
    # 2. Read CSVs using pandas
    try:
        df_reg = pd.read_csv(REGISTRY_PATH)
        df_lbl = pd.read_csv(LABELS_PATH)
    except Exception as e:
        print(f"CRITICAL: Failed to read CSV input files. Error: {e}")
        return
        
    # 3. Clean headers (strip, lowercase, replace spaces with underscores)
    df_reg.columns = df_reg.columns.str.strip().str.lower().str.replace(' ', '_')
    df_lbl.columns = df_lbl.columns.str.strip().str.lower().str.replace(' ', '_')
    
    # Safe column mapping mapping common variations
    col_mapping = {
        "exc_id": "exception_id",
        "id": "exception_id",
        "policy": "policy_name",
        "type": "exception_type",
        "req_date": "request_date",
        "exp_date": "expiry_date",
        "just": "justification",
        "dept": "department"
    }
    df_reg = df_reg.rename(columns=lambda c: col_mapping.get(c, c))
    df_lbl = df_lbl.rename(columns=lambda c: col_mapping.get(c, c))

    # 4. Merge registry and label data on exception_id
    if "exception_id" not in df_reg.columns:
        print("CRITICAL: exception_id field missing in exception_registry.csv")
        return
    if "exception_id" not in df_lbl.columns:
        # Create empty fallback labels
        df_lbl = pd.DataFrame(columns=["exception_id", "is_anomaly", "anomaly_type", "anomaly_severity", "anomaly_explanation"])

    df = pd.merge(df_reg, df_lbl, on="exception_id", how="left")

    # 5. Safe Date conversions (pd.to_datetime, coerce errors, fill with None)
    date_cols = ["request_date", "approval_date", "start_date", "expiry_date", "last_reviewed_date"]
    for col in date_cols:
        if col in df.columns:
            df[col] = pd.to_datetime(df[col], errors='coerce')
        else:
            df[col] = pd.NaT

    # 6. Compute duration_days where start_date and expiry_date exist
    df["duration_days"] = np.nan
    for idx, row in df.iterrows():
        start = row["start_date"]
        expiry = row["expiry_date"]
        if pd.notna(start) and pd.notna(expiry):
            df.at[idx, "duration_days"] = int((expiry - start).days)

    # Convert pandas NaT to None so it can be handled by standard python
    df = df.replace({pd.NaT: None, np.nan: None})

    # 7. Step 4 Mode 2: Run Machine Learning Isolation Forest (statistical outliers)
    # Convert duration_days and temporary risk scores to numeric arrays for fitting
    temp_scores = []
    for idx, row in df.iterrows():
        # Temporary risk score for fitting based on CSV labels only (initial scoring round)
        is_anom_val = row.get("is_anomaly")
        if isinstance(is_anom_val, str):
            row_is_anomaly = is_anom_val.lower() in ("true", "1", "yes")
        else:
            row_is_anomaly = bool(is_anom_val)
            
        temp_row = {
            "exception_type": row.get("exception_type", ""),
            "duration_days": row.get("duration_days"),
            "is_anomaly": row_is_anomaly,
            "anomaly_severity": row.get("anomaly_severity"),
            "justification": row.get("justification", "")
        }
        score, _ = risk_scorer.compute_score(temp_row)
        temp_scores.append(score)
    
    df["temp_risk_score"] = temp_scores
    
    # Run Isolation Forest on X = [duration_days, temp_risk_score]
    ml_df = df[["duration_days", "temp_risk_score"]].rename(columns={"temp_risk_score": "risk_score"})
    ml_predictions, ml_scores = anomaly_detector.run_isolation_forest(ml_df)
    
    df["ml_anomaly_prediction"] = ml_predictions
    df["ml_anomaly_score"] = ml_scores

    # 8. Step 4 Mode 1: Merge Rules-based anomalies + CSV Labeled anomalies + ML outliers
    session = SessionLocal()
    anomaly_counts = 0
    
    try:
        for idx, row in df.iterrows():
            exc_id = row["exception_id"]
            if not exc_id:
                continue
            
            # Retrieve labels from CSV
            csv_is_anomaly = row.get("is_anomaly")
            csv_is_anomaly_bool = False
            if isinstance(csv_is_anomaly, str):
                csv_is_anomaly_bool = csv_is_anomaly.lower() in ("true", "1", "yes")
            elif csv_is_anomaly is not None:
                csv_is_anomaly_bool = bool(csv_is_anomaly)
                
            csv_type = row.get("anomaly_type")
            csv_severity = row.get("anomaly_severity")
            csv_explanation = row.get("anomaly_explanation")

            # Check rule-based flags
            # Use converted date objects for rule calculations
            row_for_rules = row.to_dict()
            for date_col in date_cols:
                if row_for_rules.get(date_col) is not None:
                    row_for_rules[date_col] = row_for_rules[date_col].date()
            
            rule_flags = anomaly_detector.apply_rules(row_for_rules, today)
            
            # Check ML anomaly status (prediction == -1)
            is_ml_outlier = (row.get("ml_anomaly_prediction") == -1)

            # Core anomaly status evaluation
            is_anomaly = csv_is_anomaly_bool or len(rule_flags) > 0 or is_ml_outlier
            
            # Determine appropriate metadata (severity, type, text explanation)
            anomaly_type = None
            anomaly_severity = None
            anomaly_explanation = None
            
            if csv_is_anomaly_bool:
                # 1st priority: Labeled CSV anomaly
                anomaly_type = csv_type if csv_type else "CSV_LABELED_ANOMALY"
                anomaly_severity = csv_severity if csv_severity else "HIGH"
                anomaly_explanation = csv_explanation if csv_explanation else "Manually flagged anomaly in training dataset."
            elif len(rule_flags) > 0:
                # 2nd priority: Rule-based anomaly
                # Combine flags if multiple exist, but take primary attributes from first flag
                primary_flag = rule_flags[0]
                anomaly_type = primary_flag["anomaly_type"]
                anomaly_severity = primary_flag["severity"]
                explanations = [f["explanation"] for f in rule_flags]
                anomaly_explanation = "; ".join(explanations)
            elif is_ml_outlier:
                # 3rd priority: ML-based statistical anomaly
                anomaly_type = "STATISTICAL_OUTLIER"
                anomaly_severity = "LOW"
                ml_val = row.get('ml_anomaly_score', 0.0)
                anomaly_explanation = f"Statistical outlier flagged by Isolation Forest anomaly model (outlier score: {ml_val:.3f})"

            if is_anomaly:
                anomaly_counts += 1

            # Recalculate official Risk Score using the combined anomaly flags
            scoring_row = {
                "exception_type": row.get("exception_type", ""),
                "duration_days": row.get("duration_days"),
                "is_anomaly": is_anomaly,
                "anomaly_severity": anomaly_severity,
                "justification": row.get("justification", "")
            }
            risk_score_val, risk_level_val = risk_scorer.compute_score(scoring_row)

            # 9. Perform DB Upsert (Create or Update)
            db_exc = session.query(GRCException).filter(GRCException.exception_id == exc_id).first()
            if not db_exc:
                db_exc = GRCException(exception_id=exc_id)
                session.add(db_exc)
            
            db_exc.policy_name = row.get("policy_name")
            db_exc.exception_type = row.get("exception_type")
            db_exc.requester = row.get("requester")
            db_exc.approver = row.get("approver")
            db_exc.department = row.get("department")
            db_exc.justification = row.get("justification")
            db_exc.status = row.get("status")
            db_exc.request_date = row["request_date"].date() if row["request_date"] else None
            db_exc.approval_date = row["approval_date"].date() if row["approval_date"] else None
            db_exc.start_date = row["start_date"].date() if row["start_date"] else None
            db_exc.expiry_date = row["expiry_date"].date() if row["expiry_date"] else None
            db_exc.last_reviewed_date = row["last_reviewed_date"].date() if row["last_reviewed_date"] else None
            db_exc.duration_days = row.get("duration_days")
            db_exc.risk_score = risk_score_val
            db_exc.risk_level = risk_level_val
            db_exc.is_anomaly = is_anomaly
            db_exc.anomaly_type = anomaly_type
            db_exc.anomaly_severity = anomaly_severity
            db_exc.anomaly_explanation = anomaly_explanation
            db_exc.ml_anomaly_score = float(row.get("ml_anomaly_score")) if row.get("ml_anomaly_score") is not None else None

        session.commit()
        print(f"Data ingestion complete. Saved {len(df)} exception registries to SQLite.")
        
        # 10. Run Alert Engine
        alert_counts = alert_engine.generate_alerts(session, today)
        total_alerts = sum(alert_counts.values())
        
        print("\n=== INGESTION SUMMARY ===")
        print(f"Total exceptions loaded : {len(df)}")
        print(f"Anomalous exceptions    : {anomaly_counts}")
        print(f"Alerts generated        : {total_alerts} {dict(alert_counts)}")
        print("=========================\n")
        
    except Exception as ie:
        session.rollback()
        print(f"CRITICAL: Failed during database insertion. Error: {ie}")
    finally:
        session.close()

if __name__ == "__main__":
    load_data()
