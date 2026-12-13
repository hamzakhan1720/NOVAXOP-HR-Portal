import csv
import io
from datetime import date, timedelta
from flask import Blueprint, Response, g, jsonify, request

from models import AttendanceRecord, Department, LeaveRequest, Timesheet, User
from security import get_accessible_user_ids, log_audit, roles_required
from extensions import db

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/analytics")


@analytics_bp.get("/overview")
@roles_required("manager", "hr_admin")
def analytics_overview():
    today = date.today()
    accessible_ids = get_accessible_user_ids(g.current_user)

    user_q = User.query.filter(User.status != "inactive")
    if accessible_ids is not None:
        user_q = user_q.filter(User.id.in_(accessible_ids))
    scoped_users = user_q.all()
    scoped_ids = [u.id for u in scoped_users]

    # Monthly attendance trend (last 6 months)
    monthly_trends = []
    for m_offset in range(5, -1, -1):
        # Compute month start cleanly
        year = today.year
        month = today.month - m_offset
        while month <= 0:
            month += 12
            year -= 1
        m_start = date(year, month, 1)
        if month == 12:
            m_end = date(year + 1, 1, 1) - timedelta(days=1)
        else:
            m_end = date(year, month + 1, 1) - timedelta(days=1)

        records = (
            AttendanceRecord.query.filter(
                AttendanceRecord.user_id.in_(scoped_ids) if scoped_ids else False,
                AttendanceRecord.attendance_date >= m_start,
                AttendanceRecord.attendance_date <= m_end,
            ).all()
            if scoped_ids
            else []
        )
        present_cnt = sum(1 for r in records if r.status in ("present", "half_day"))
        late_cnt = sum(1 for r in records if r.status == "late")
        avg_hours = (
            round(
                sum(float(r.working_hours or 0) for r in records) / len(records), 2
            )
            if records
            else 0
        )

        leave_cnt = (
            LeaveRequest.query.filter(
                LeaveRequest.user_id.in_(scoped_ids) if scoped_ids else False,
                LeaveRequest.start_date <= m_end,
                LeaveRequest.end_date >= m_start,
                LeaveRequest.status == "approved",
            ).count()
            if scoped_ids
            else 0
        )

        monthly_trends.append(
            {
                "month": m_start.strftime("%b %Y"),
                "present": present_cnt,
                "late": late_cnt,
                "leaves": leave_cnt,
                "avg_hours": avg_hours,
            }
        )

    # Leave breakdown by type & status
    leave_q = LeaveRequest.query
    if accessible_ids is not None:
        leave_q = leave_q.filter(
            LeaveRequest.user_id.in_(scoped_ids) if scoped_ids else False
        )
    all_leaves = leave_q.all()
    leave_by_type = {}
    leave_by_status = {"pending": 0, "approved": 0, "rejected": 0}
    for lr in all_leaves:
        leave_by_type[lr.leave_type] = leave_by_type.get(lr.leave_type, 0) + 1
        leave_by_status[lr.status] = leave_by_status.get(lr.status, 0) + 1

    # Department statistics
    dept_stats = []
    for dept in Department.query.order_by(Department.name.asc()).all():
        dept_users = [u for u in scoped_users if u.department_id == dept.id]
        if not dept_users and g.current_user.role != "hr_admin":
            continue
        d_ids = [u.id for u in dept_users]
        d_att = (
            AttendanceRecord.query.filter(
                AttendanceRecord.user_id.in_(d_ids),
                AttendanceRecord.attendance_date >= today - timedelta(days=30),
            ).all()
            if d_ids
            else []
        )
        d_hours = (
            round(sum(float(r.working_hours or 0) for r in d_att) / len(d_att), 2)
            if d_att
            else 0
        )
        d_leaves = (
            LeaveRequest.query.filter(
                LeaveRequest.user_id.in_(d_ids), LeaveRequest.status == "approved"
            ).count()
            if d_ids
            else 0
        )
        dept_stats.append(
            {
                "department": dept.name,
                "code": dept.code,
                "headcount": len(dept_users),
                "avg_daily_hours": d_hours,
                "approved_leaves": d_leaves,
            }
        )

    # Timesheet hours summary
    ts_q = Timesheet.query
    if accessible_ids is not None:
        ts_q = ts_q.filter(Timesheet.user_id.in_(scoped_ids) if scoped_ids else False)
    all_ts = ts_q.all()
    total_logged_hours = round(sum(float(t.total_hours or 0) for t in all_ts), 2)
    approved_ts_count = sum(1 for t in all_ts if t.status == "approved")

    return (
        jsonify(
            {
                "summary": {
                    "scoped_headcount": len(scoped_users),
                    "total_leave_requests": len(all_leaves),
                    "total_timesheet_hours": total_logged_hours,
                    "approved_timesheets": approved_ts_count,
                },
                "monthly_trends": monthly_trends,
                "leave_by_type": [
                    {"type": k, "count": v} for k, v in leave_by_type.items()
                ],
                "leave_by_status": [
                    {"status": k.title(), "count": v} for k, v in leave_by_status.items()
                ],
                "department_stats": dept_stats,
            }
        ),
        200,
    )


@analytics_bp.get("/export/<string:report_type>")
@roles_required("manager", "hr_admin")
def export_csv(report_type: str):
    accessible_ids = get_accessible_user_ids(g.current_user)
    output = io.StringIO()
    writer = csv.writer(output)

    if report_type == "attendance":
        writer.writerow(
            [
                "Employee ID",
                "Employee Name",
                "Department",
                "Date",
                "Check In",
                "Check Out",
                "Working Hours",
                "Status",
                "Work Mode",
            ]
        )
        q = AttendanceRecord.query.join(User, AttendanceRecord.user_id == User.id)
        if accessible_ids is not None:
            q = q.filter(AttendanceRecord.user_id.in_(accessible_ids))
        for rec in q.order_by(AttendanceRecord.attendance_date.desc()).all():
            writer.writerow(
                [
                    rec.user.employee_code if rec.user else "",
                    rec.user.full_name if rec.user else "",
                    rec.user.department.name if rec.user and rec.user.department else "",
                    rec.attendance_date.isoformat(),
                    rec.check_in.strftime("%Y-%m-%d %H:%M:%S") if rec.check_in else "",
                    rec.check_out.strftime("%Y-%m-%d %H:%M:%S") if rec.check_out else "",
                    f"{rec.working_hours:.2f}",
                    rec.status,
                    rec.work_mode,
                ]
            )
    elif report_type == "leaves":
        writer.writerow(
            [
                "Employee ID",
                "Employee Name",
                "Department",
                "Leave Type",
                "Start Date",
                "End Date",
                "Total Days",
                "Status",
                "Overlap Count",
                "Reason",
                "Reviewer",
            ]
        )
        q = LeaveRequest.query.join(User, LeaveRequest.user_id == User.id)
        if accessible_ids is not None:
            q = q.filter(LeaveRequest.user_id.in_(accessible_ids))
        for lr in q.order_by(LeaveRequest.created_at.desc()).all():
            writer.writerow(
                [
                    lr.user.employee_code if lr.user else "",
                    lr.user.full_name if lr.user else "",
                    lr.user.department.name if lr.user and lr.user.department else "",
                    lr.leave_type,
                    lr.start_date.isoformat(),
                    lr.end_date.isoformat(),
                    lr.total_days,
                    lr.status,
                    lr.overlap_count,
                    lr.reason,
                    lr.reviewer.full_name if lr.reviewer else "",
                ]
            )
    elif report_type == "timesheets":
        writer.writerow(
            [
                "Employee ID",
                "Employee Name",
                "Department",
                "Week Start",
                "Week End",
                "Total Hours",
                "Status",
                "Reviewer",
            ]
        )
        q = Timesheet.query.join(User, Timesheet.user_id == User.id)
        if accessible_ids is not None:
            q = q.filter(Timesheet.user_id.in_(accessible_ids))
        for ts in q.order_by(Timesheet.week_start_date.desc()).all():
            writer.writerow(
                [
                    ts.user.employee_code if ts.user else "",
                    ts.user.full_name if ts.user else "",
                    ts.user.department.name if ts.user and ts.user.department else "",
                    ts.week_start_date.isoformat(),
                    ts.week_end_date.isoformat(),
                    f"{ts.total_hours:.2f}",
                    ts.status,
                    ts.reviewer.full_name if ts.reviewer else "",
                ]
            )
    elif report_type == "workforce":
        writer.writerow(
            [
                "Employee ID",
                "Full Name",
                "Email",
                "Role",
                "Department",
                "Designation",
                "Manager",
                "Joining Date",
                "Status",
                "Annual Leave Bal",
                "Sick Leave Bal",
                "Casual Leave Bal",
            ]
        )
        q = User.query
        if accessible_ids is not None:
            q = q.filter(User.id.in_(accessible_ids))
        for u in q.order_by(User.employee_code.asc()).all():
            writer.writerow(
                [
                    u.employee_code,
                    u.full_name,
                    u.email,
                    u.role,
                    u.department.name if u.department else "",
                    u.designation,
                    u.manager.full_name if u.manager else "",
                    u.joining_date.isoformat() if u.joining_date else "",
                    u.status,
                    u.annual_leave_balance,
                    u.sick_leave_balance,
                    u.casual_leave_balance,
                ]
            )
    else:
        return jsonify({"error": "Unknown report type."}), 400

    log_audit(
        action="REPORT_EXPORTED",
        entity_type="analytics",
        details=f"Exported {report_type} CSV report",
    )
    db.session.commit()

    csv_content = output.getvalue()
    return Response(
        csv_content,
        mimetype="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=novaxop_{report_type}_report.csv"
        },
    )
