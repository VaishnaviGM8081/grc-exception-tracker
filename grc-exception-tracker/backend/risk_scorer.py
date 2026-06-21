def get_val(row, key, default=None):
    """Safely retrieves a value from a db model, dict, or pandas series."""
    if hasattr(row, key):
        val = getattr(row, key)
        # If the value is None, try dictionary/indexing as fallback
        if val is not None:
            return val
    if isinstance(row, dict):
        return row.get(key, default)
    try:
        # Pandas Series or dictionary-like indexing
        val = row[key]
        import pandas as pd
        if pd.isna(val):
            return default
        return val
    except Exception:
        return default

def compute_score(row) -> tuple[float, str]:
    """
    Computes a risk score from 0 to 100 and maps it to a risk level.
    Score = type_weight + duration_score + anomaly_score + justification_score
    """
    breakdown = get_score_breakdown(row)
    return float(breakdown["total_score"]), breakdown["risk_level"]

def get_score_breakdown(row) -> dict:
    """
    Computes and returns each component's contribution to the risk score.
    Returns:
        dict: {
            "type_weight": int,
            "duration_score": int,
            "anomaly_score": int,
            "justification_score": int,
            "total_score": int,
            "risk_level": str
        }
    """
    # 1. Exception Type Weight (Max 30 pts)
    exception_type = get_val(row, "exception_type", "")
    type_str = str(exception_type).lower()
    
    if "admin" in type_str or "root" in type_str:
        type_weight = 30
    elif "encryption" in type_str or "compliance" in type_str or "waiver" in type_str:
        type_weight = 28
    elif "data access" in type_str or "data" in type_str:
        type_weight = 25
    elif "firewall" in type_str:
        type_weight = 20
    elif "dev" in type_str or "development" in type_str:
        type_weight = 10
    else:
        # Default fallback for other exception types
        type_weight = 15

    # 2. Duration Score (Max 25 pts)
    duration_days = get_val(row, "duration_days", None)
    if duration_days is None:
        duration_score = 12  # Moderate default for unknown duration
    else:
        try:
            days = int(duration_days)
            if days > 365:
                duration_score = 25
            elif days > 180:
                duration_score = 20
            elif days > 90:
                duration_score = 15
            elif days > 30:
                duration_score = 8
            elif days >= 0:
                duration_score = 3
            else:
                # Negative days (anomaly/error state)
                duration_score = 25
        except (ValueError, TypeError):
            duration_score = 12

    # 3. Anomaly Score (Max 30 pts)
    is_anomaly = get_val(row, "is_anomaly", False)
    anomaly_severity = get_val(row, "anomaly_severity", "")
    
    # Check if is_anomaly is truthy (e.g. True, 1, or string "true"/"yes")
    is_anomaly_bool = False
    if isinstance(is_anomaly, str):
        is_anomaly_bool = is_anomaly.lower() in ("true", "1", "yes", "y", "anomaly")
    else:
        is_anomaly_bool = bool(is_anomaly)

    if is_anomaly_bool:
        severity_str = str(anomaly_severity).upper() if anomaly_severity else ""
        if "CRITICAL" in severity_str:
            anomaly_score = 30
        elif "HIGH" in severity_str:
            anomaly_score = 22
        elif "MEDIUM" in severity_str:
            anomaly_score = 14
        elif "LOW" in severity_str:
            anomaly_score = 7
        else:
            # Default to medium if severity is unspecified or unrecognized
            anomaly_score = 14
    else:
        anomaly_score = 0

    # 4. Justification Vagueness Score (Max 15 pts)
    justification = get_val(row, "justification", "")
    just_str = str(justification).lower() if justification else ""
    vague_phrases = ["business need", "emergency", "legacy", "temporary", "tbd", "see ticket", "n/a"]
    
    vague_matches = 0
    for phrase in vague_phrases:
        if phrase in just_str:
            vague_matches += 1

    if vague_matches >= 2:
        justification_score = 15
    elif vague_matches == 1:
        justification_score = 8
    else:
        justification_score = 0

    # Total Score computation
    total_score = type_weight + duration_score + anomaly_score + justification_score
    total_score = min(100, max(0, total_score)) # Clamp to [0, 100] range

    # Risk level threshold determination
    if total_score >= 80:
        risk_level = "Critical"
    elif total_score >= 60:
        risk_level = "High"
    elif total_score >= 40:
        risk_level = "Medium"
    else:
        risk_level = "Low"

    return {
        "type_weight": type_weight,
        "duration_score": duration_score,
        "anomaly_score": anomaly_score,
        "justification_score": justification_score,
        "total_score": total_score,
        "risk_level": risk_level
    }
