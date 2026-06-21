import datetime
from sqlalchemy.orm import Session
from models import Exception as GRCException, Alert

def generate_alerts(db_session: Session, today=None) -> dict:
    """
    Evaluates compliance and risk rules for all exceptions in the database
    and creates warning alerts in the database.
    Deletes pre-existing alerts of the same type for each exception to prevent duplication.
    
    Returns:
        dict: Alert counts by severity, e.g., {"Critical": X, "High": Y, "Medium": Z}
    """
    if today is None:
        today = datetime.date.today()
    elif isinstance(today, datetime.datetime):
        today = today.date()

    # Define alert rules with conditions and message generators
    alert_rules = [
        {
            "name": "EXPIRING_SOON_7",
            "severity": "High",
            "condition": lambda e: e.status == "Active" and e.expiry_date and 0 <= (e.expiry_date - today).days <= 7,
            "message": lambda e: f"Exception '{e.exception_id}' expires in {(e.expiry_date - today).days} days. Immediate renewal or revocation required."
        },
        {
            "name": "EXPIRING_SOON_30",
            "severity": "Medium",
            "condition": lambda e: e.status == "Active" and e.expiry_date and 8 <= (e.expiry_date - today).days <= 30,
            "message": lambda e: f"Exception '{e.exception_id}' expires in {(e.expiry_date - today).days} days. Schedule renewal review."
        },
        {
            "name": "EXPIRED_ACTIVE",
            "severity": "Critical",
            "condition": lambda e: e.status == "Active" and e.expiry_date and e.expiry_date < today,
            "message": lambda e: f"CRITICAL: Exception '{e.exception_id}' expired {(today - e.expiry_date).days} days ago but is still marked Active."
        },
        {
            "name": "STALLED_PENDING",
            "severity": "Medium",
            "condition": lambda e: e.status == "Pending" and e.request_date and (today - e.request_date).days > 30,
            "message": lambda e: f"Exception '{e.exception_id}' has been pending review for {(today - e.request_date).days} days."
        },
        {
            "name": "NO_REVIEW_12_MONTHS",
            "severity": "High",
            "condition": lambda e: e.status == "Active" and e.last_reviewed_date and (today - e.last_reviewed_date).days > 365,
            "message": lambda e: f"Exception '{e.exception_id}' has not been reviewed in over 12 months. Validate if still needed."
        }
    ]

    severity_counts = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}

    # Fetch all exceptions
    exceptions = db_session.query(GRCException).all()

    for exc in exceptions:
        for rule in alert_rules:
            # Check if this rule is triggered
            try:
                condition_triggered = rule["condition"](exc)
            except Exception as e:
                # Safely catch issues (e.g. date arithmetic with None type)
                condition_triggered = False

            if condition_triggered:
                # Calculate days until expiry if applicable
                days_until_expiry = None
                if exc.expiry_date and exc.status == "Active":
                    days_until_expiry = (exc.expiry_date - today).days

                # 1. Deduplicate: delete old alerts of same type for this exception ID
                db_session.query(Alert).filter(
                    Alert.exception_id == exc.exception_id,
                    Alert.alert_type == rule["name"]
                ).delete()

                # 2. Insert new Alert
                new_alert = Alert(
                    exception_id=exc.exception_id,
                    alert_type=rule["name"],
                    message=rule["message"](exc),
                    severity=rule["severity"],
                    days_until_expiry=days_until_expiry,
                    is_dismissed=False
                )
                db_session.add(new_alert)
                
                # Increment counts
                severity = rule["severity"]
                if severity in severity_counts:
                    severity_counts[severity] += 1

    try:
        db_session.commit()
    except Exception as e:
        db_session.rollback()
        print(f"Error saving generated alerts: {e}")

    return severity_counts
