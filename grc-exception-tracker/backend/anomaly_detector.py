import datetime
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
import numpy as np
import pandas as pd

def apply_rules(exception, today=None):
    """
    Check and flag an exception with rule-based compliance alerts.
    EXPIRED_ACTIVE -> CRITICAL
    LONG_RUNNING -> HIGH
    STALLED_REVIEW -> MEDIUM
    HIGH_RISK_LONG -> MEDIUM
    """
    if today is None:
        today = datetime.date.today()
    elif isinstance(today, datetime.datetime):
        today = today.date()
    
    def get_attr(obj, name, default=None):
        if hasattr(obj, name):
            val = getattr(obj, name)
            if val is not None:
                return val
        if isinstance(obj, dict):
            return obj.get(name, default)
        try:
            val = obj[name]
            if pd.isna(val):
                return default
            return val
        except Exception:
            return default

    def to_date_obj(d):
        if d is None:
            return None
        if isinstance(d, datetime.date):
            if isinstance(d, datetime.datetime):
                return d.date()
            return d
        if isinstance(d, str):
            try:
                from dateutil import parser
                return parser.parse(d).date()
            except Exception:
                return None
        return None

    status = get_attr(exception, "status", "")
    expiry_date = to_date_obj(get_attr(exception, "expiry_date"))
    start_date = to_date_obj(get_attr(exception, "start_date"))
    request_date = to_date_obj(get_attr(exception, "request_date"))
    last_reviewed_date = to_date_obj(get_attr(exception, "last_reviewed_date"))
    duration_days = get_attr(exception, "duration_days")
    exception_type = get_attr(exception, "exception_type", "")

    flags = []

    # Rule 1: EXPIRED_ACTIVE — status is Active but expiry_date has passed
    if status == "Active" and expiry_date and expiry_date < today:
        flags.append({
            "anomaly_type": "EXPIRED_ACTIVE_EXCEPTION",
            "severity": "CRITICAL",
            "explanation": f"Exception marked Active but expired {(today - expiry_date).days} days ago"
        })

    # Rule 2: LONG_RUNNING — active for more than 180 days without renewal
    if duration_days and duration_days > 180 and status == "Active":
        if not last_reviewed_date or (today - last_reviewed_date).days > 90:
            days_ago = (today - last_reviewed_date).days if last_reviewed_date else "N/A"
            flags.append({
                "anomaly_type": "LONG_RUNNING_EXCEPTION",
                "severity": "HIGH",
                "explanation": f"Exception active {duration_days} days, last reviewed {days_ago} days ago (limit 90)"
            })

    # Rule 3: STALLED_REVIEW — status is Pending for more than 30 days
    if status == "Pending" and request_date:
        pending_days = (today - request_date).days
        if pending_days > 30:
            flags.append({
                "anomaly_type": "STALLED_REVIEW",
                "severity": "MEDIUM",
                "explanation": f"Exception has been pending approval for {pending_days} days"
            })

    # Rule 4: HIGH_RISK_LONG — high risk type + active > 90 days
    high_risk_types = ["admin", "root", "encryption", "compliance", "waiver", "data access", "data"]
    is_high_risk = any(hrt in str(exception_type).lower() for hrt in high_risk_types)
    if is_high_risk and duration_days and duration_days > 90 and status == "Active":
        flags.append({
            "anomaly_type": "HIGH_RISK_LONG_EXCEPTION",
            "severity": "MEDIUM",
            "explanation": f"High-risk exception type '{exception_type}' active for {duration_days} days (limit 90)"
        })

    return flags

def run_isolation_forest(df):
    """
    Train Isolation Forest on numerical features to catch statistical outliers.
    Features: duration_days, risk_score
    Returns: 
        predictions (ndarray): outlier flags (-1 = outlier, 1 = normal)
        scores (ndarray): anomaly score (lower is more anomalous)
    """
    n_samples = len(df)
    if n_samples < 5:
        # Outlier detection requires minimal data. Return default non-anomalous outputs.
        return np.ones(n_samples, dtype=int), np.zeros(n_samples, dtype=float)

    features = ["duration_days", "risk_score"]
    
    # Extract features, fill missing numeric values with median, default to 0 if median is NaN
    X = df[features].copy()
    for col in features:
        if X[col].isnull().all():
            X[col] = 0.0
        else:
            X[col] = X[col].fillna(X[col].median())

    try:
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)

        # Contamination defines the proportion of outliers in the data set (15%)
        model = IsolationForest(contamination=0.15, random_state=42)
        predictions = model.fit_predict(X_scaled)
        scores = model.score_samples(X_scaled)
        return predictions, scores
    except Exception as e:
        print(f"Error running Isolation Forest: {e}")
        return np.ones(n_samples, dtype=int), np.zeros(n_samples, dtype=float)
