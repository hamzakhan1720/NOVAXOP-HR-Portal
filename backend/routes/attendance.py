from datetime import date, datetime
from flask import Blueprint, g, jsonify, request
from sqlalchemy import or_

from extensions import db
from models import AttendanceRecord, User
from security import auth_required, get_accessible_user_ids, log_audit, roles_required

attendance_bp = Blueprint("attendance", __name__, url_prefix="/api/attendance")


@attendance_bp.get("/status")
@auth_required
def today_status():
    today = date.today()
    record = AttendanceRecord.query.filter_by(
        user_id=g.current_user.id, attendance_date=today
    ).first()
    state = "not_checked_in"
    if record:
        if record.check_in and not record.check_out:
            state = "checked_in"
        elif record.check_out:
            state = "checked_out"
    return (
        jsonify(
            {
                "state": state,
                "record": record.to_dict() if record else None,
                "server_time": datetime.now().isoformat(),
            }
        ),
        200,
    )


@attendance_bp.post("/check-in")
@auth_required
def check_in():
    today = date.today()
    now = datetime.now()
    data = request.get_json(silent=True) or {}
    work_mode = (data.get("work_mode") or "hybrid").strip().lower()
    notes = (data.get("notes") or "").strip()[:255]

    if work_mode not in ("onsite", "remote", "hybrid"):
        work_mode = "hybrid"

    existing = AttendanceRecord.query.filter_by(
        user_id=g.current_user.id, attendance_date=today
    ).first()
    if existing and existing.check_in:
        return jsonify({"error": "You have already checked in today."}), 400

    # Mark late if checked in after 09:30 AM local time
    is_late = now.hour > 9 or (now.hour == 9 and now.minute > 30)
    status = "late" if is_late else "present"

    record = existing or AttendanceRecord(
        user_id=g.current_user.id,
        attendance_date=today,
    )
    record.check_in = now
    record.status = status
    record.work_mode = work_mode
    record.notes = notes or None

    db.session.add(record)
    log_audit(
        action="ATTENDANCE_CHECK_IN",
        entity_type="attendance",
        details=f"Checked in ({work_mode}, status={status}) at {now.strftime('%H:%M:%S')}",
    )
    db.session.commit()

    return (
        jsonify(
            {
                "message": "Checked in successfully.",
                "state": "checked_in",
                "record": record.to_dict(),
            }
        ),
        201,
    )


@attendance_bp.post("/check-out")
@auth_required
def check_out():
    today = date.today()
    now = datetime.now()
    record = AttendanceRecord.query.filter_by(
        user_id=g.current_user.id, attendance_date=today
    ).first()

    if not record or not record.check_in:
        return jsonify({"error": "You must check in before checking out."}), 400
    if record.check_out:
        return jsonify({"error": "You have already checked out today."}), 400

    record.check_out = now
    elapsed_hours = max(0.05, (now - record.check_in).total_seconds() / 3600.0)
    record.working_hours = round(elapsed_hours, 2)
    if elapsed_hours < 4.0 and record.status != "late":
        record.status = "half_day"

    log_audit(
        action="ATTENDANCE_CHECK_OUT",
        entity_type="attendance",
        entity_id=record.id,
        details=f"Checked out after {record.working_hours:.2f} hrs",
    )
    db.session.commit()

    return (
        jsonify(
            {
                "message": f"Checked out successfully. Logged {record.working_hours:.2f} hours.",
                "state": "checked_out",
                "record": record.to_dict(),
            }
        ),
        200,
    )


@attendance_bp.get("/history")
@auth_required
def personal_history():
    page = max(1, int(request.args.get("page", 1)))
    per_page = min(50, max(1, int(request.args.get("per_page", 10))))
    status = request.args.get("status", "").strip()
    start_date = request.args.get("start_date", "").strip()
    end_date = request.args.get("end_date", "").strip()

    query = AttendanceRecord.query.filter_by(user_id=g.current_user.id)
    if status:
        query = query.filter(AttendanceRecord.status == status)
    if start_date:
        query = query.filter(
            AttendanceRecord.attendance_date >= date.fromisoformat(start_date)
        )
    if end_date:
        query = query.filter(
            AttendanceRecord.attendance_date <= date.fromisoformat(end_date)
        )

    pagination = query.order_by(AttendanceRecord.attendance_date.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    return (
        jsonify(
            {
                "records": [r.to_dict() for r in pagination.items],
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


@attendance_bp.get("/records")
@roles_required("manager", "hr_admin")
def team_or_org_records():
    page = max(1, int(request.args.get("page", 1)))
    per_page = min(50, max(1, int(request.args.get("per_page", 12))))
    search = request.args.get("search", "").strip().lower()
    department_id = request.args.get("department_id", "").strip()
    status = request.args.get("status", "").strip()
    target_date = request.args.get("date", "").strip()

    query = AttendanceRecord.query.join(User, AttendanceRecord.user_id == User.id)

    accessible_ids = get_accessible_user_ids(g.current_user)
    if accessible_ids is not None:
        query = query.filter(AttendanceRecord.user_id.in_(accessible_ids))

    if search:
        like_term = f"%{search}%"
        query = query.filter(
            or_(
                User.full_name.ilike(like_term),
                User.employee_code.ilike(like_term),
                User.email.ilike(like_term),
            )
        )
    if department_id:
        query = query.filter(User.department_id == int(department_id))
    if status:
        query = query.filter(AttendanceRecord.status == status)
    if target_date:
        query = query.filter(
            AttendanceRecord.attendance_date == date.fromisoformat(target_date)
        )

    pagination = query.order_by(
        AttendanceRecord.attendance_date.desc(), AttendanceRecord.id.desc()
    ).paginate(page=page, per_page=per_page, error_out=False)

    return (
        jsonify(
            {
                "records": [r.to_dict() for r in pagination.items],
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
