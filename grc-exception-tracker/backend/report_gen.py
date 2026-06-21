import io
import csv
import datetime
from models import Exception as GRCException

def generate_csv_report(exceptions) -> str:
    """
    Generates a CSV audit report containing all policy exceptions.
    Returns:
        str: CSV string contents
    """
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header row
    writer.writerow([
        "Exception ID", "Policy Name", "Exception Type", "Requester", "Approver", 
        "Department", "Status", "Request Date", "Approval Date", "Start Date", 
        "Expiry Date", "Last Reviewed Date", "Duration (Days)", "Risk Score", 
        "Risk Level", "Is Anomaly", "Anomaly Type", "Anomaly Severity", 
        "Anomaly Explanation", "ML Anomaly Score"
    ])
    
    for e in exceptions:
        writer.writerow([
            e.exception_id, e.policy_name, e.exception_type, e.requester, e.approver,
            e.department, e.status,
            e.request_date.isoformat() if e.request_date else "",
            e.approval_date.isoformat() if e.approval_date else "",
            e.start_date.isoformat() if e.start_date else "",
            e.expiry_date.isoformat() if e.expiry_date else "",
            e.last_reviewed_date.isoformat() if e.last_reviewed_date else "",
            e.duration_days, e.risk_score, e.risk_level, e.is_anomaly,
            e.anomaly_type, e.anomaly_severity, e.anomaly_explanation, e.ml_anomaly_score
        ])
        
    return output.getvalue()

def generate_pdf_report(exceptions, stats, filepath_or_buffer=None) -> bytes:
    """
    Generates a styled PDF report using ReportLab, containing a summary
    and categorized tables of active risk items.
    
    Falls back gracefully if ReportLab throws compilation/rendering exceptions.
    """
    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        
        buffer = io.BytesIO()
        target = filepath_or_buffer if filepath_or_buffer else buffer
        
        # 0.5 inch margins = 36 pt
        doc = SimpleDocTemplate(
            target, 
            pagesize=letter, 
            rightMargin=36, 
            leftMargin=36, 
            topMargin=36, 
            bottomMargin=36
        )
        story = []
        
        styles = getSampleStyleSheet()
        
        title_style = ParagraphStyle(
            'DocTitle',
            parent=styles['Heading1'],
            fontName='Helvetica-Bold',
            fontSize=18,
            leading=22,
            textColor=colors.HexColor('#1e1b4b'), # Deep indigo
            spaceAfter=6
        )
        
        meta_style = ParagraphStyle(
            'MetaText',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=9,
            leading=12,
            textColor=colors.HexColor('#475569') # slate-600
        )
        
        section_style = ParagraphStyle(
            'SectionHeading',
            parent=styles['Heading2'],
            fontName='Helvetica-Bold',
            fontSize=12,
            leading=16,
            textColor=colors.HexColor('#1e1b4b'),
            spaceBefore=14,
            spaceAfter=6
        )
        
        cell_style = ParagraphStyle(
            'TableCell',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=8,
            leading=10,
            textColor=colors.HexColor('#1e293b')
        )
        
        cell_bold_style = ParagraphStyle(
            'TableCellBold',
            parent=cell_style,
            fontName='Helvetica-Bold'
        )

        cell_header_style = ParagraphStyle(
            'TableHeaderCell',
            parent=cell_style,
            fontName='Helvetica-Bold',
            textColor=colors.white
        )
        
        # Title & Meta Info
        story.append(Paragraph("GRC EXCEPTION & POLICY WAIVER AUDIT REPORT", title_style))
        today_str = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        story.append(Paragraph(f"Generated: {today_str} | Classification: Confidential | Scope: Enterprise GRC Portfolio", meta_style))
        story.append(Spacer(1, 10))
        
        # Executive Summary Table
        story.append(Paragraph("Executive Summary Stats", section_style))
        summary_data = [
            [
                Paragraph("Metric", cell_bold_style), Paragraph("Value", cell_bold_style), 
                Paragraph("Metric", cell_bold_style), Paragraph("Value", cell_bold_style)
            ],
            [
                Paragraph("Total Exceptions", cell_style), Paragraph(str(stats.get("total_exceptions", 0)), cell_style), 
                Paragraph("Active Exceptions", cell_style), Paragraph(str(stats.get("active", 0)), cell_style)
            ],
            [
                Paragraph("Pending Approvals", cell_style), Paragraph(str(stats.get("pending", 0)), cell_style), 
                Paragraph("Critical Risk Count", cell_style), Paragraph(str(stats.get("by_risk_level", {}).get("Critical", 0)), cell_style)
            ],
            [
                Paragraph("Expired Active Exceptions", cell_style), Paragraph(str(stats.get("expired_active", 0)), cell_style), 
                Paragraph("Identified Anomalies", cell_style), Paragraph(str(stats.get("anomaly_count", 0)), cell_style)
            ]
        ]
        
        # Total printable width is 8.5" * 72 = 612 pt. Margins 36 * 2 = 72. Width = 540 pt.
        t_summary = Table(summary_data, colWidths=[150, 120, 150, 120])
        t_summary.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#f1f5f9')),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ('TOPPADDING', (0,0), (-1,-1), 4),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ]))
        story.append(t_summary)
        story.append(Spacer(1, 10))
        
        # Expired Active Exceptions Table (CRITICAL Compliance Issue)
        today = datetime.date.today()
        expired_active_list = [e for e in exceptions if e.status == "Active" and e.expiry_date and e.expiry_date < today]
        if expired_active_list:
            story.append(Paragraph("CRITICAL ALERT: Expired Exceptions Still Marked Active", section_style))
            exp_data = [
                [
                    Paragraph("Exception ID", cell_header_style), 
                    Paragraph("Policy Name", cell_header_style), 
                    Paragraph("Department", cell_header_style), 
                    Paragraph("Expiry Date", cell_header_style), 
                    Paragraph("Risk Score", cell_header_style)
                ]
            ]
            for e in expired_active_list[:15]:
                exp_data.append([
                    Paragraph(e.exception_id, cell_style),
                    Paragraph(e.policy_name[:35] + ('...' if len(e.policy_name) > 35 else ''), cell_style),
                    Paragraph(e.department, cell_style),
                    Paragraph(e.expiry_date.isoformat() if e.expiry_date else "N/A", cell_style),
                    Paragraph(f"{e.risk_score:.1f} ({e.risk_level})", cell_style),
                ])
            # Columns total 540 pt
            t_exp = Table(exp_data, colWidths=[80, 200, 90, 80, 90])
            t_exp.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#ef4444')), # Red header
                ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#fca5a5')),
                ('ALIGN', (0,0), (-1,-1), 'LEFT'),
                ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
                ('BOTTOMPADDING', (0,0), (-1,-1), 4),
                ('TOPPADDING', (0,0), (-1,-1), 4),
            ]))
            story.append(t_exp)
            story.append(Spacer(1, 10))
            
        # Critical & High Risk Active Exceptions Table
        critical_active_list = [
            e for e in exceptions 
            if e.status == "Active" and e.risk_level in ("Critical", "High") and not (e.expiry_date and e.expiry_date < today)
        ]
        if critical_active_list:
            story.append(Paragraph("High & Critical Risk Active Exceptions (In-date)", section_style))
            crit_data = [
                [
                    Paragraph("Exception ID", cell_header_style), 
                    Paragraph("Policy Name", cell_header_style), 
                    Paragraph("Department", cell_header_style), 
                    Paragraph("Exception Type", cell_header_style), 
                    Paragraph("Risk Score", cell_header_style)
                ]
            ]
            for e in critical_active_list[:20]:
                crit_data.append([
                    Paragraph(e.exception_id, cell_style),
                    Paragraph(e.policy_name[:35] + ('...' if len(e.policy_name) > 35 else ''), cell_style),
                    Paragraph(e.department, cell_style),
                    Paragraph(e.exception_type, cell_style),
                    Paragraph(f"{e.risk_score:.1f} ({e.risk_level})", cell_style),
                ])
            # Columns total 540 pt
            t_crit = Table(crit_data, colWidths=[80, 200, 90, 90, 80])
            t_crit.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#f97316')), # Orange header
                ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#fed7aa')),
                ('ALIGN', (0,0), (-1,-1), 'LEFT'),
                ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
                ('BOTTOMPADDING', (0,0), (-1,-1), 4),
                ('TOPPADDING', (0,0), (-1,-1), 4),
            ]))
            story.append(t_crit)
            story.append(Spacer(1, 10))

        doc.build(story)
        if filepath_or_buffer is None:
            buffer.seek(0)
            return buffer.getvalue()
        return b""
    except Exception as pdf_error:
        # Fallback in case of PDF errors or system package constraints
        print(f"PDF creation failed: {pdf_error}. Falling back to text report.")
        fallback_stream = io.BytesIO()
        fallback_stream.write(f"--- GRC EXCEPTION & POLICY WAIVER AUDIT REPORT ---\n".encode('utf-8'))
        fallback_stream.write(f"Generated: {datetime.datetime.now().isoformat()}\n\n".encode('utf-8'))
        fallback_stream.write(f"SUMMARY STATS:\n".encode('utf-8'))
        for k, v in stats.items():
            if not isinstance(v, dict):
                fallback_stream.write(f"- {k}: {v}\n".encode('utf-8'))
        fallback_stream.write(f"\nEXCEPTIONS IN SCOPE:\n".encode('utf-8'))
        for e in exceptions:
            fallback_stream.write(f"- [{e.exception_id}] {e.policy_name} ({e.department}): Risk Score {e.risk_score} - Status {e.status}\n".encode('utf-8'))
        
        if filepath_or_buffer is None:
            fallback_stream.seek(0)
            return fallback_stream.getvalue()
        else:
            with open(filepath_or_buffer, "wb") as f:
                f.write(fallback_stream.getvalue())
            return b""
