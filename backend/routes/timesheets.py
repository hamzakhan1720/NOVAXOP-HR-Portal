from datetime import date, datetime, timedelta
from flask import Blueprint, g, jsonify, request

from extensions import db
from models import Timesheet, TimesheetEntry, User
from security import (
    auth_required,
    create_notification,
    get_accessible_user_ids,
    log_audit,
    roles_required,
)

timesheets_bp = Blueprint("timesheets", __name__, url_prefix="/api/timesheets")


def _week_bounds(work_date: date) -> tuple[date, date]:
    week_start = work_date - timedelta(days=work_date.weekday())
    week_end = week_start + timedelta(days=6)
    return week_start, week_end


def _recalculate_timesheet(ts: Timesheet):
    total = sum(float(e.hours_worked) for e in ts.entries)
    ts.total_hours = round(total, 2)


@timesheets_bp.get("")
@auth_required
def list_timesheets():
    page = max(1, int(request.args.get("page", 1)))
    per_page = min(50, max(1, int(request.args.get("per_page", 10))))
    status = request.args.get("status", "").strip().lower()
    scope = request.args.get("scope", "accessible").strip().lower()

    query = Timesheet.query.join(User, Timesheet.user_id == User.id)
    if scope == "mine" or g.current_user.role == "employee":
        query = query.filter(Timesheet.user_id == g.current_user.id)
    elif scope == "team" and g.current_user.role == "manager":
        report_ids = [
            u.id for u in User.query.filter_by(manager_id=g.current_user.id).all()
        ]
        query = query.filter(Timesheet.user_id.in_(report_ids) if report_ids else False)
    else:
        accessible_ids = get_accessible_user_ids(g.current_user)
        if accessible_ids is not None:
            query = query.filter(Timesheet.user_id.in_(accessible_ids))

    if status in ("draft", "submitted", "approved", "rejected"):
        query = query.filter(Timesheet.status == status)

    pagination = query.order_by(Timesheet.week_start_date.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    return (
        jsonify(
            {
                "timesheets": [ts.to_dict(include_entries=True) for ts in pagination.items],
                "pagination": {
                    "page": pagination.page,
                    "per_page": pagination.per_page,
                    "total": pagination.total,
                    "pages": pagination.pages,
                },
            }
        ),
        200,
    )


@timesheets_bp.get("/summary")
@auth_required
def work_summary():
    today = date.today()
    week_start, week_end = _week_bounds(today)
    month_start = today.replace(day=1)

    weekly_entries = TimesheetEntry.query.filter(
        TimesheetEntry.user_id == g.current_user.id,
        TimesheetEntry.work_date >= week_start,
        TimesheetEntry.work_date <= week_end,
    ).all()
    monthly_entries = TimesheetEntry.query.filter(
        TimesheetEntry.user_id == g.current_user.id,
        TimesheetEntry.work_date >= month_start,
        TimesheetEntry.work_date <= today,
    ).all()

    weekly_hours = round(sum(float(e.hours_worked) for e in weekly_entries), 2)
    monthly_hours = round(sum(float(e.hours_worked) for e in monthly_entries), 2)

    by_project = {}
    for entry in monthly_entries:
        by_project[entry.project_name] = round(
            by_project.get(entry.project_name, 0.0) + float(entry.hours_worked), 2
        )

    return (
        jsonify(
            {
                "current_week": {
                    "week_start": week_start.isoformat(),
                    "week_end": week_end.isoformat(),
                    "hours": weekly_hours,
                    "entries": len(weekly_entries),
                },
                "current_month": {
                    "month": today.strftime("%B %Y"),
                    "hours": monthly_hours,
                    "entries": len(monthly_entries),
                },
                "project_breakdown": [
                    {"project": k, "hours": v} for k, v in by_project.items()
                ],
            }
        ),
        200,
    )


@timesheets_bp.post("/entries")
@auth_required
def add_entry():
    data = request.get_json(silent=True) or {}
    work_date_str = (data.get("work_date") or "").strip()
    project_name = (data.get("project_name") or "Core Operations").strip()[:120]
    task_description = (data.get("task_description") or "").strip()
    try:
        hours_worked = float(data.get("hours_worked", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "Hours worked must be a valid number."}), 400

    try:
        work_date = date.fromisoformat(work_date_str)
    except ValueError:
        return jsonify({"error": "Valid work_date (YYYY-MM-DD) is required."}), 400

    if not task_description or len(task_description) < 3:
        return jsonify({"error": "Please enter a task description."}), 400
    if hours_worked <= 0 or hours_worked > 16:
        return jsonify({"error": "Hours worked must be between 0.25 and 16."}), 400

    week_start, week_end = _week_bounds(work_date)
    ts = Timesheet.query.filter_by(
        user_id=g.current_user.id, week_start_date=week_start
    ).first()

    if ts and ts.status in ("submitted", "approved"):
        return (
            jsonify(
                {
                    "error": f"Cannot add entries to a {ts.status} timesheet for week {week_start}."
                }
            ),
            400,
        )

    if not ts:
        ts = Timesheet(
            user_id=g.current_user.id,
            week_start_date=week_start,
            week_end_date=week_end,
            status="draft",
            total_hours=0.0,
        )
        db.session.add(ts)
        db.session.flush()
    elif ts.status == "rejected":
        ts.status = "draft"

    entry = TimesheetEntry(
        timesheet_id=ts.id,
        user_id=g.current_user.id,
        work_date=work_date,
        project_name=project_name or "Core Operations",
        task_description=task_description,
        hours_worked=round(hours_worked, 2),
    )
    db.session.add(entry)
    db.session.flush()

    db.session.refresh(ts)
    _recalculate_timesheet(ts)

    log_audit(
        action="TIMESHEET_ENTRY_ADDED",
        entity_type="timesheet",
        entity_id=ts.id,
        details=f"Added {hours_worked}h on {work_date} ({project_name})",
    )
    db.session.commit()

    return (
        jsonify(
            {
                "message": "Work entry added to weekly timesheet.",
                "timesheet": ts.to_dict(include_entries=True),
            }
        ),
        201,
    )


@timesheets_bp.delete("/entries/<int:entry_id>")
@auth_required
def delete_entry(entry_id: int):
    entry = db.session.get(TimesheetEntry, entry_id)
    if not entry or entry.user_id != g.current_user.id:
        return jsonify({"error": "Timesheet entry not found."}), 404

    ts = entry.timesheet
    if ts.status in ("submitted", "approved"):
        return (
            jsonify({"error": f"Cannot delete entry from a {ts.status} timesheet."}),
            400,
        )

    db.session.delete(entry)
    db.session.flush()
    db.session.refresh(ts)
    _recalculate_timesheet(ts)
    db.session.commit()

    return (
        jsonify(
            {
                "message": "Timesheet entry removed.",
                "timesheet": ts.to_dict(include_entries=True),
            }
        ),
        200,
    )


@timesheets_bp.post("/<int:timesheet_id>/submit")
@auth_required
def submit_timesheet(timesheet_id: int):
    ts = db.session.get(Timesheet, timesheet_id)
    if not ts or ts.user_id != g.current_user.id:
        return jsonify({"error": "Timesheet not found."}), 404

    if ts.status not in ("draft", "rejected"):
        return jsonify({"error": f"Timesheet is already {ts.status}."}), 400
    if len(ts.entries) == 0:
        return jsonify({"error": "Add at least one work entry before submitting."}), 400

    _recalculate_timesheet(ts)
    ts.status = "submitted"
    ts.submitted_at = datetime.now()

    if g.current_user.manager_id:
        create_notification(
            user_id=g.current_user.manager_id,
            notif_type="timesheet",
            title="Timesheet Submitted for Review",
            message=f"{g.current_user.full_name} submitted week {ts.week_start_date} ({ts.total_hours} hrs).",
            link="/timesheets",
        )

    log_audit(
        action="TIMESHEET_SUBMITTED",
        entity_type="timesheet",
        entity_id=ts.id,
        details=f"Submitted weekly timesheet {ts.week_start_date} ({ts.total_hours} hrs)",
    )
    db.session.commit()

    return (
        jsonify(
            {
                "message": "Weekly timesheet submitted for manager approval.",
                "timesheet": ts.to_dict(include_entries=True),
            }
        ),
        200,
    )


@timesheets_bp.post("/<int:timesheet_id>/review")
@roles_required("manager", "hr_admin")
def review_timesheet(timesheet_id: int):
    ts = db.session.get(Timesheet, timesheet_id)
    if not ts:
        return jsonify({"error": "Timesheet not found."}), 404

    if ts.user_id == g.current_user.id:
        return jsonify({"error": "You cannot review your own timesheet."}), 403

    if g.current_user.role == "manager":
        if not ts.user or ts.user.manager_id != g.current_user.id:
            return (
                jsonify({"error": "Managers can only review direct reports' timesheets."}),
                403,
            )

    if ts.status != "submitted":
        return jsonify({"error": "Only submitted timesheets can be reviewed."}), 400

    data = request.get_json(silent=True) or {}
    action = (data.get("action") or "").strip().lower()
    note = (data.get("reviewer_note") or "").strip()

    if action not in ("approve", "reject"):
        return jsonify({"error": "Action must be 'approve' or 'reject'."}), 400

    ts.status = "approved" if action == "approve" else "rejected"
    ts.reviewed_by = g.current_user.id
    ts.reviewer_note = note or None
    ts.reviewed_at = datetime.now()

    create_notification(
        user_id=ts.user_id,
        notif_type="timesheet",
        title=f"Timesheet {ts.status.title()}",
        message=f"Your timesheet for week {ts.week_start_date} ({ts.total_hours} hrs) was {ts.status} by {g.current_user.full_name}.",
        link="/timesheets",
    )
    log_audit(
        action=f"TIMESHEET_{ts.status.upper()}",
        entity_type="timesheet",
        entity_id=ts.id,
        details=f"{ts.status.title()} timesheet for {ts.user.full_name if ts.user else ts.user_id} ({ts.total_hours}h)",
    )
    db.session.commit()

    return (
        jsonify(
            {
                "message": f"Timesheet {ts.status}.",
                "timesheet": ts.to_dict(include_entries=True),
            }
        ),
        200,
    )
