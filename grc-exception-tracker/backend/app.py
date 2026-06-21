import datetime
from flask import Flask, jsonify, request, send_file, make_response
from flask_cors import CORS
from sqlalchemy import or_, and_, desc, asc, func

from database import init_db, SessionLocal
from models import Exception as GRCException, Alert
import risk_scorer
import anomaly_detector
import report_gen

app = Flask(__name__)
# Enable CORS for local dev
CORS(app, resources={r"/api/*": {"origins": "*"}})

# Ensure database is initialized
init_db()

# Constant reference date for time-sensitive GRC rules
GRC_TODAY = datetime.date(2026, 6, 21)

def get_db_session():
    """Helper to acquire database session context."""
    db = SessionLocal()
    try:
        return db
    except Exception as e:
        print(f"Error opening DB session: {e}")
        raise

@app.route("/api/health", methods=["GET"])
def health():
    db = get_db_session()
    try:
        count = db.query(GRCException).count()
        return jsonify({"status": "ok", "record_count": count})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        db.close()

@app.route("/api/exceptions", methods=["GET"])
def get_exceptions():
    db = get_db_session()
    try:
        # Parse query params
        status = request.args.get("status")
        risk_level = request.args.get("risk_level")
        department = request.args.get("department")
        exception_type = request.args.get("exception_type")
        anomaly_only = request.args.get("anomaly_only", "").lower() == "true"
        expiring_in_days = request.args.get("expiring_in_days")
        search = request.args.get("search")
        
        sort_by = request.args.get("sort_by", "risk_score")
        sort_dir = request.args.get("sort_dir", "desc")
        
        page = int(request.args.get("page", 1))
        per_page = int(request.args.get("per_page", 50))

        # Query construction
        query = db.query(GRCException)

        # Filters
        if status:
            query = query.filter(GRCException.status == status)
        if risk_level:
            query = query.filter(GRCException.risk_level == risk_level)
        if department:
            query = query.filter(GRCException.department == department)
        if exception_type:
            query = query.filter(GRCException.exception_type == exception_type)
        if anomaly_only:
            query = query.filter(GRCException.is_anomaly == True)
        if expiring_in_days:
            try:
                days = int(expiring_in_days)
                limit_date = GRC_TODAY + datetime.timedelta(days=days)
                query = query.filter(
                    GRCException.status == "Active",
                    GRCException.expiry_date != None,
                    GRCException.expiry_date >= GRC_TODAY,
                    GRCException.expiry_date <= limit_date
                )
            except ValueError:
                pass

        # Text search (policy, requester, justification)
        if search:
            search_clause = f"%{search}%"
            query = query.filter(
                or_(
                    GRCException.policy_name.ilike(search_clause),
                    GRCException.requester.ilike(search_clause),
                    GRCException.justification.ilike(search_clause),
                    GRCException.exception_id.ilike(search_clause)
                )
            )

        # Sorting
        column = getattr(GRCException, sort_by, GRCException.risk_score)
        if sort_dir.lower() == "asc":
            query = query.order_by(asc(column))
        else:
            query = query.order_by(desc(column))

        # Pagination calculations
        total = query.count()
        pages = (total + per_page - 1) // per_page if total > 0 else 1
        page = max(1, min(page, pages))
        
        exceptions = query.offset((page - 1) * per_page).limit(per_page).all()
        data = [e.to_dict() for e in exceptions]

        return jsonify({
            "data": data,
            "total": total,
            "page": page,
            "per_page": per_page,
            "pages": pages
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        db.close()

@app.route("/api/exceptions/<exception_id>", methods=["GET"])
def get_exception(exception_id):
    db = get_db_session()
    try:
        exception = db.query(GRCException).filter(GRCException.exception_id == exception_id).first()
        if not exception:
            return jsonify({"error": f"Exception {exception_id} not found"}), 404

        # 1. Compute components score breakdown
        breakdown = risk_scorer.get_score_breakdown(exception)

        # 2. Get rule-based flags
        rule_flags = anomaly_detector.apply_rules(exception, GRC_TODAY)

        # 3. Calculate Identity Risk Accumulation (Bonus 1)
        # Query all exceptions requested by this person
        requester = exception.requester
        requester_exceptions = db.query(GRCException).filter(GRCException.requester == requester).all()
        
        # Calculate combined identity risk score:
        # identity_risk_score = min(100, max_individual_score + (number_of_exceptions - 1) * 10)
        total_owned = len(requester_exceptions)
        active_owned = len([e for e in requester_exceptions if e.status == "Active"])
        
        if total_owned > 0:
            max_individual = max([e.risk_score for e in requester_exceptions if e.risk_score is not None] or [0.0])
            identity_risk_score = min(100.0, max_individual + (total_owned - 1) * 10.0)
        else:
            identity_risk_score = 0.0

        requester_summary = {
            "requester_name": requester,
            "total_exceptions_owned": total_owned,
            "active_exceptions_owned": active_owned,
            "identity_risk_score": identity_risk_score,
            "other_exceptions": [
                {
                    "exception_id": e.exception_id,
                    "policy_name": e.policy_name,
                    "risk_score": e.risk_score,
                    "risk_level": e.risk_level,
                    "status": e.status
                } for e in requester_exceptions if e.exception_id != exception_id
            ]
        }

        # Return combined JSON object
        response_data = exception.to_dict()
        response_data["score_breakdown"] = breakdown
        response_data["rule_flags"] = rule_flags
        response_data["identity_risk"] = requester_summary

        return jsonify(response_data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        db.close()

@app.route("/api/stats", methods=["GET"])
def get_stats():
    db = get_db_session()
    try:
        total = db.query(GRCException).count()
        if total == 0:
            return jsonify({
                "total_exceptions": 0, "active": 0, "expired_active": 0,
                "expiring_7_days": 0, "expiring_30_days": 0, "pending": 0,
                "anomaly_count": 0, "by_type": {}, "by_department": {},
                "by_risk_level": {}, "by_status": {}, "avg_duration_days": 0,
                "anomaly_rate": 0.0
            })

        active = db.query(GRCException).filter(GRCException.status == "Active").count()
        pending = db.query(GRCException).filter(GRCException.status == "Pending").count()
        anomaly_count = db.query(GRCException).filter(GRCException.is_anomaly == True).count()
        
        # Expired active exceptions: Active, but expiry_date < today
        expired_active = db.query(GRCException).filter(
            GRCException.status == "Active",
            GRCException.expiry_date != None,
            GRCException.expiry_date < GRC_TODAY
        ).count()

        # Expiring in 7 days / 30 days (Active)
        limit_7 = GRC_TODAY + datetime.timedelta(days=7)
        limit_30 = GRC_TODAY + datetime.timedelta(days=30)
        
        expiring_7 = db.query(GRCException).filter(
            GRCException.status == "Active",
            GRCException.expiry_date != None,
            GRCException.expiry_date >= GRC_TODAY,
            GRCException.expiry_date <= limit_7
        ).count()

        expiring_30 = db.query(GRCException).filter(
            GRCException.status == "Active",
            GRCException.expiry_date != None,
            GRCException.expiry_date >= GRC_TODAY,
            GRCException.expiry_date <= limit_30
        ).count()

        # Group by aggregates
        def get_counts(column):
            results = db.query(column, func.count(column)).group_by(column).all()
            return {val: count for val, count in results if val is not None}

        by_type = get_counts(GRCException.exception_type)
        by_dept = get_counts(GRCException.department)
        by_risk = get_counts(GRCException.risk_level)
        by_status = get_counts(GRCException.status)

        # Average duration_days
        avg_dur = db.query(func.avg(GRCException.duration_days)).scalar() or 0.0

        return jsonify({
            "total_exceptions": total,
            "active": active,
            "expired_active": expired_active,
            "expiring_7_days": expiring_7,
            "expiring_30_days": expiring_30,
            "pending": pending,
            "anomaly_count": anomaly_count,
            "by_type": by_type,
            "by_department": by_dept,
            "by_risk_level": by_risk,
            "by_status": by_status,
            "avg_duration_days": round(float(avg_dur), 1),
            "anomaly_rate": round(anomaly_count / total, 3)
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        db.close()

@app.route("/api/alerts", methods=["GET"])
def get_alerts():
    db = get_db_session()
    try:
        severity = request.args.get("severity")
        dismissed = request.args.get("dismissed")

        query = db.query(Alert)
        
        if severity:
            query = query.filter(Alert.severity == severity)
            
        if dismissed is not None:
            is_dismissed_bool = dismissed.lower() == "true"
            query = query.filter(Alert.is_dismissed == is_dismissed_bool)
        else:
            # Default to showing non-dismissed alerts
            query = query.filter(Alert.is_dismissed == False)

        # Sort by custom severity weight: Critical first, then High, Medium, Low
        # We can implement sorting in Python or SQL. Doing it in Python is clean and simple.
        alerts = query.all()
        severity_order = {"Critical": 0, "High": 1, "Medium": 2, "Low": 3}
        alerts_sorted = sorted(alerts, key=lambda a: (severity_order.get(a.severity, 4), a.created_at))

        return jsonify([a.to_dict() for a in alerts_sorted])
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        db.close()

@app.route("/api/alerts/<int:alert_id>/dismiss", methods=["POST"])
def dismiss_alert(alert_id):
    db = get_db_session()
    try:
        alert = db.query(Alert).filter(Alert.id == alert_id).first()
        if not alert:
            return jsonify({"error": f"Alert {alert_id} not found"}), 404
        
        alert.is_dismissed = True
        db.commit()
        return jsonify(alert.to_dict())
    except Exception as e:
        db.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        db.close()

@app.route("/api/heatmap", methods=["GET"])
def get_heatmap():
    db = get_db_session()
    try:
        # Get unique departments and exception types
        all_types = [t[0] for t in db.query(GRCException.exception_type).distinct().all() if t[0]]
        
        # Sort departments by exception count and pick top 6 to prevent chart cluttering
        dept_counts = db.query(GRCException.department, func.count(GRCException.department))\
                        .group_by(GRCException.department)\
                        .order_by(desc(func.count(GRCException.department))).limit(6).all()
        top_depts = [d[0] for d in dept_counts if d[0]]

        cells = []
        for dept in top_depts:
            for exc_type in all_types:
                # Query metrics for each coordinate
                stats = db.query(
                    func.count(GRCException.id),
                    func.avg(GRCException.risk_score)
                ).filter(
                    GRCException.department == dept,
                    GRCException.exception_type == exc_type
                ).first()
                
                count = stats[0] or 0
                avg_score = round(float(stats[1]), 1) if stats[1] is not None else 0.0
                
                cells.append({
                    "department": dept,
                    "exception_type": exc_type,
                    "count": count,
                    "avg_risk_score": avg_score
                })

        return jsonify({
            "departments": top_depts,
            "exception_types": all_types,
            "cells": cells
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        db.close()

@app.route("/api/expiry-timeline", methods=["GET"])
def get_expiry_timeline():
    db = get_db_session()
    try:
        # Group active exceptions by expiry month for the next 12 months
        # We start from current year-month
        start_month = GRC_TODAY.replace(day=1)
        months = []
        for i in range(12):
            # Calculate year and month offset
            y_offset = (start_month.month + i - 1) // 12
            m_val = (start_month.month + i - 1) % 12 + 1
            curr_y = start_month.year + y_offset
            months.append(f"{curr_y}-{m_val:02d}")

        timeline = {m: 0 for m in months}
        
        # Query Active exceptions
        active_exceptions = db.query(GRCException).filter(
            GRCException.status == "Active",
            GRCException.expiry_date != None
        ).all()
        
        for e in active_exceptions:
            # Format: YYYY-MM
            m_str = f"{e.expiry_date.year}-{e.expiry_date.month:02d}"
            if m_str in timeline:
                timeline[m_str] += 1

        response_data = [{"month": m, "count": timeline[m]} for m in months]
        return jsonify(response_data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        db.close()

@app.route("/api/stats/trend", methods=["GET"])
def get_trend():
    db = get_db_session()
    try:
        # Group exceptions by request_date month
        # sqlite strftime formatting matches YYYY-MM
        results = db.query(
            func.strftime('%Y-%m', GRCException.request_date),
            func.count(GRCException.id)
        ).group_by(func.strftime('%Y-%m', GRCException.request_date))\
         .order_by(asc(func.strftime('%Y-%m', GRCException.request_date))).all()
        
        trend_data = []
        cumulative = 0
        for r in results:
            if r[0]:
                cumulative += r[1]
                trend_data.append({
                    "month": r[0],
                    "new_requests": r[1],
                    "cumulative_active": cumulative
                })
        return jsonify(trend_data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        db.close()

@app.route("/api/export/csv", methods=["GET"])
def export_csv():
    db = get_db_session()
    try:
        exceptions = db.query(GRCException).all()
        csv_data = report_gen.generate_csv_report(exceptions)
        
        response = make_response(csv_data)
        response.headers["Content-Disposition"] = "attachment; filename=grc_exceptions_audit_report.csv"
        response.headers["Content-type"] = "text/csv"
        return response
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        db.close()

@app.route("/api/export/pdf", methods=["GET"])
def export_pdf():
    db = get_db_session()
    try:
        exceptions = db.query(GRCException).all()
        
        # Re-calculate statistics for the summary header of PDF
        stats_response = get_stats()
        stats_data = stats_response[0].get_json() if hasattr(stats_response[0], "get_json") else {}
        
        pdf_bytes = report_gen.generate_pdf_report(exceptions, stats_data)
        
        response = make_response(pdf_bytes)
        response.headers["Content-Disposition"] = "attachment; filename=grc_exceptions_audit_report.pdf"
        response.headers["Content-type"] = "application/pdf"
        return response
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        db.close()

@app.route("/api/export/audit-summary", methods=["GET"])
def export_audit_summary():
    db = get_db_session()
    try:
        # Retrieve count metadata, anomaly groupings, and standard recommendations
        exceptions = db.query(GRCException).all()
        
        anom_counts = db.query(
            GRCException.anomaly_type,
            GRCException.anomaly_severity,
            func.count(GRCException.id)
        ).filter(GRCException.is_anomaly == True)\
         .group_by(GRCException.anomaly_type, GRCException.anomaly_severity).all()
        
        anomalies_breakdown = [
            {
                "anomaly_type": r[0] if r[0] else "UNKNOWN",
                "severity": r[1] if r[1] else "MEDIUM",
                "count": r[2]
            } for r in anom_counts
        ]

        # Generate action recommendations based on portfolio metrics
        active_count = db.query(GRCException).filter(GRCException.status == "Active").count()
        expired_active = db.query(GRCException).filter(
            GRCException.status == "Active",
            GRCException.expiry_date != None,
            GRCException.expiry_date < GRC_TODAY
        ).count()
        
        critical_risk = db.query(GRCException).filter(
            GRCException.status == "Active",
            GRCException.risk_level == "Critical"
        ).count()

        recommendations = []
        if expired_active > 0:
            recommendations.append({
                "category": "COMPLIANCE_ENFORCEMENT",
                "action": f"Revoke or renew {expired_active} expired-active waivers immediately (NIST AC-2 deviation).",
                "priority": "CRITICAL"
            })
        if critical_risk > 0:
            recommendations.append({
                "category": "RISK_MITIGATION",
                "action": f"Conduct high-assurance review on {critical_risk} active Critical-risk exception approvals.",
                "priority": "HIGH"
            })
        
        recommendations.append({
            "category": "PROCESS_IMPROVEMENT",
            "action": "Ensure all justification waivers do not use generic text like 'business need' or 'legacy'.",
            "priority": "MEDIUM"
        })

        summary = {
            "generated_at": datetime.datetime.now().isoformat(),
            "total_exceptions": len(exceptions),
            "anomalies_breakdown": anomalies_breakdown,
            "key_recommendations": recommendations,
            "security_frameworks_mapped": ["NIST SP 800-53 (AC-2, RA-3)", "GDPR Article 25", "CIS Controls 1.1"]
        }
        return jsonify(summary)
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        db.close()

if __name__ == "__main__":
    app.run(port=5000, debug=True)
