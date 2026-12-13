from datetime import date, timedelta
from flask import Blueprint, g, jsonify
from sqlalchemy import func

from extensions import db
from models import (
    AttendanceRecord,
    AuditLog,
    Department,
    LeaveRequest,
    Notification,
    Recognition,
    Timesheet,
    User,
)
from security import auth_required, get_accessible_user_ids

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")


@dashboard_bp.get("/overview")
@auth_required
def overview():
    user = g.current_user
    today = date.today()
    week_ago = today - timedelta(days=6)

    accessible_ids = get_accessible_user_ids(user)

    if user.role == "hr_admin":
        total_employees = User.query.filter(User.status != "inactive").count()
        scope_user_ids = [
            u.id for u in User.query.filter(User.status != "inactive").all()
        ]
    elif user.role == "manager":
        team_users = User.query.filter(
            User.manager_id == user.id, User.status != "inactive"
        ).all()
        scope_user_ids = [u.id for u in team_users]
        total_employees = len(scope_user_ids)
    else:
        scope_user_ids = [user.id]
        total_employees = 1

    # Today's attendance stats for scope
    if scope_user_ids:
        today_present = (
            AttendanceRecord.query.filter(
                AttendanceRecord.user_id.in_(scope_user_ids),
                AttendanceRecord.attendance_date == today,
                AttendanceRecord.status.in_(["present", "late", "half_day"]),
            ).count()
        )
    else:
        today_present = 0

    approved_leave_today_ids = {
        lr.user_id
        for lr in LeaveRequest.query.filter(
            LeaveRequest.status == "approved",
            LeaveRequest.start_date <= today,
            LeaveRequest.end_date >= today,
            LeaveRequest.user_id.in_(scope_user_ids) if scope_user_ids else False,
        ).all()
    }
    absent_count = max(0, total_employees - today_present)

    # Pending leave requests in scope
    if user.role == "hr_admin":
        pending_leaves = LeaveRequest.query.filter_by(status="pending").count()
        pending_timesheets = Timesheet.query.filter_by(status="submitted").count()
    elif user.role == "manager":
        pending_leaves = LeaveRequest.query.filter(
            LeaveRequest.user_id.in_(scope_user_ids) if scope_user_ids else False,
            LeaveRequest.status == "pending",
        ).count()
        pending_timesheets = Timesheet.query.filter(
            Timesheet.user_id.in_(scope_user_ids) if scope_user_ids else False,
            Timesheet.status == "submitted",
        ).count()
    else:
        pending_leaves = LeaveRequest.query.filter_by(
            user_id=user.id, status="pending"
        ).count()
        pending_timesheets = Timesheet.query.filter(
            Timesheet.user_id == user.id, Timesheet.status.in_(["draft", "submitted"])
        ).count()

    # 7-day attendance trend
    trend = []
    for offset in range(6, -1, -1):
        day = today - timedelta(days=offset)
        if day.weekday() >= 5 and user.role != "employee":
            # Include weekend days cleanly with actual counts
            pass
        present_day = (
            AttendanceRecord.query.filter(
                AttendanceRecord.user_id.in_(scope_user_ids) if scope_user_ids else False,
                AttendanceRecord.attendance_date == day,
                AttendanceRecord.status.in_(["present", "half_day"]),
            ).count()
            if scope_user_ids
            else 0
        )
        late_day = (
            AttendanceRecord.query.filter(
                AttendanceRecord.user_id.in_(scope_user_ids) if scope_user_ids else False,
                AttendanceRecord.attendance_date == day,
                AttendanceRecord.status == "late",
            ).count()
            if scope_user_ids
            else 0
        )
        trend.append(
            {
                "date": day.strftime("%b %d"),
                "present": present_day,
                "late": late_day,
                "absent": max(0, total_employees - present_day - late_day)
                if day.weekday() < 5
                else 0,
            }
        )

    # Department breakdown (HR sees all departments; Manager sees team distribution; Employee sees own dept summary)
    departments = Department.query.order_by(Department.name.asc()).all()
    dept_stats = []
    for dept in departments:
        dept_users = User.query.filter(
            User.department_id == dept.id, User.status != "inactive"
        ).all()
        dept_ids = [u.id for u in dept_users]
        dept_present = (
            AttendanceRecord.query.filter(
                AttendanceRecord.user_id.in_(dept_ids),
                AttendanceRecord.attendance_date == today,
                AttendanceRecord.status.in_(["present", "late", "half_day"]),
            ).count()
            if dept_ids
            else 0
        )
        dept_stats.append(
            {
                "department": dept.name,
                "code": dept.code,
                "employees": len(dept_ids),
                "present_today": dept_present,
            }
        )

    # Employee's today attendance & personal stats
    my_today = AttendanceRecord.query.filter_by(
        user_id=user.id, attendance_date=today
    ).first()
    my_recent_attendance = (
        AttendanceRecord.query.filter_by(user_id=user.id)
        .order_by(AttendanceRecord.attendance_date.desc())
        .limit(7)
        .all()
    )
    my_recognitions = (
        Recognition.query.filter_by(recipient_id=user.id)
        .order_by(Recognition.created_at.desc())
        .limit(5)
        .all()
    )
    recent_recognitions = (
        Recognition.query.order_by(Recognition.created_at.desc()).limit(5).all()
    )
    unread_notifications = Notification.query.filter_by(
        user_id=user.id, is_read=False
    ).count()

    # Recent activity feed (HR sees audit logs; Manager/Employee see relevant notifications + team updates)
    if user.role == "hr_admin":
        recent_logs = (
            AuditLog.query.order_by(AuditLog.created_at.desc()).limit(8).all()
        )
        recent_activities = [
            {
                "id": log.id,
                "title": log.action.replace("_", " ").title(),
                "description": f"{log.actor_name} — {log.details}",
                "timestamp": log.created_at.isoformat(),
                "type": log.entity_type,
            }
            for log in recent_logs
        ]
    else:
        notifs = (
            Notification.query.filter_by(user_id=user.id)
            .order_by(Notification.created_at.desc())
            .limit(6)
            .all()
        )
        recent_activities = [
            {
                "id": n.id,
                "title": n.title,
                "description": n.message,
                "timestamp": n.created_at.isoformat(),
                "type": n.type,
            }
            for n in notifs
        ]

    # Pending items list for quick action cards
    pending_leave_items = []
    pending_timesheet_items = []
    if user.role in ("manager", "hr_admin"):
        lq = LeaveRequest.query.filter_by(status="pending")
        tq = Timesheet.query.filter_by(status="submitted")
        if user.role == "manager":
            lq = lq.filter(
                LeaveRequest.user_id.in_(scope_user_ids) if scope_user_ids else False
            )
            tq = tq.filter(
                Timesheet.user_id.in_(scope_user_ids) if scope_user_ids else False
            )
        pending_leave_items = [
            lr.to_dict()
            for lr in lq.order_by(LeaveRequest.created_at.desc()).limit(5).all()
        ]
        pending_timesheet_items = [
            ts.to_dict(include_entries=False)
            for ts in tq.order_by(Timesheet.submitted_at.desc()).limit(5).all()
        ]

    # Team snapshot for managers
    team_snapshot = []
    if user.role == "manager":
        team_members = User.query.filter_by(manager_id=user.id).all()
        for member in team_members:
            att = AttendanceRecord.query.filter_by(
                user_id=member.id, attendance_date=today
            ).first()
            on_leave = member.id in approved_leave_today_ids
            team_snapshot.append(
                {
                    "id": member.id,
                    "employee_code": member.employee_code,
                    "full_name": member.full_name,
                    "designation": member.designation,
                    "today_status": "on_leave"
                    if on_leave
                    else (att.status if att else "not_checked_in"),
                    "check_in": att.check_in.isoformat() if att and att.check_in else None,
                    "working_hours": att.working_hours if att else 0,
                }
            )

    return (
        jsonify(
            {
                "kpis": {
                    "total_employees": total_employees,
                    "present_employees": today_present,
                    "absent_employees": absent_count,
                    "on_leave_today": len(approved_leave_today_ids),
                    "pending_leaves": pending_leaves,
                    "pending_timesheets": pending_timesheets,
                    "unread_notifications": unread_notifications,
                    "attendance_rate": round(
                        (today_present / total_employees) * 100, 1
                    )
                    if total_employees > 0
                    else 0,
                },
                "attendance_trend": trend,
                "department_stats": dept_stats,
                "my_today_attendance": my_today.to_dict() if my_today else None,
                "my_recent_attendance": [r.to_dict() for r in my_recent_attendance],
                "my_recognitions": [r.to_dict() for r in my_recognitions],
                "recent_recognitions": [r.to_dict() for r in recent_recognitions],
                "recent_activities": recent_activities,
                "pending_leave_items": pending_leave_items,
                "pending_timesheet_items": pending_timesheet_items,
                "team_snapshot": team_snapshot,
                "leave_balances": user.to_dict()["leave_balances"],
            }
        ),
        200,
    )
