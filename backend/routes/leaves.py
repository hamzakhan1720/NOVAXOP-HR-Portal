from datetime import date, datetime, timedelta
from flask import Blueprint, g, jsonify, request

from extensions import db
from models import LeaveRequest, User
from security import (
    auth_required,
    create_notification,
    get_accessible_user_ids,
    log_audit,
    roles_required,
)

leaves_bp = Blueprint("leaves", __name__, url_prefix="/api/leaves")

VALID_LEAVE_TYPES = {"Annual", "Sick", "Casual", "Parental", "Unpaid"}


def _calculate_leave_days(start_d: date, end_d: date) -> int:
    """Count weekdays in [start_d, end_d]; fallback to calendar days if weekend-only."""
    total_calendar = (end_d - start_d).days + 1
    weekdays = sum(
        1
        for offset in range(total_calendar)
        if (start_d + timedelta(days=offset)).weekday() < 5
    )
    return weekdays if weekdays > 0 else total_calendar


def compute_leave_overlap(
    user: User, start_d: date, end_d: date, exclude_id: int | None = None
) -> dict:
    """Advisory staffing-overlap check for same department without rejecting requests."""
    if not user.department_id:
        return {
            "has_overlap": False,
            "overlap_count": 0,
            "department_size": 1,
            "overlapping_employees": [],
            "warning_message": None,
        }

    dept_peers = User.query.filter(
        User.department_id == user.department_id,
        User.id != user.id,
        User.status != "inactive",
    ).all()
    peer_ids = [p.id for p in dept_peers]
    dept_size = len(dept_peers) + 1

    if not peer_ids:
        return {
            "has_overlap": False,
            "overlap_count": 0,
            "department_size": dept_size,
            "overlapping_employees": [],
            "warning_message": None,
        }

    overlap_query = LeaveRequest.query.filter(
        LeaveRequest.user_id.in_(peer_ids),
        LeaveRequest.status.in_(["pending", "approved"]),
        LeaveRequest.start_date <= end_d,
        LeaveRequest.end_date >= start_d,
    )
    if exclude_id:
        overlap_query = overlap_query.filter(LeaveRequest.id != exclude_id)

    overlaps = overlap_query.all()
    unique_names = []
    seen = set()
    for ov in overlaps:
        if ov.user_id not in seen and ov.user:
            seen.add(ov.user_id)
            unique_names.append(f"{ov.user.full_name} ({ov.status})")

    count = len(seen)
    warning_msg = None
    if count > 0:
        dept_name = user.department.name if user.department else "Department"
        coverage_pct = max(
            0, round(((dept_size - count - 1) / max(1, dept_size)) * 100)
        )
        names_preview = ", ".join(unique_names[:3])
        extra = f" +{count - 3} more" if count > 3 else ""
        warning_msg = (
            f"Staffing-Overlap Advisory: {count} teammate(s) in {dept_name} "
            f"({names_preview}{extra}) have overlapping leave requests. "
            f"Estimated team coverage: {coverage_pct}%. Manager review required."
        )

    return {
        "has_overlap": count > 0,
        "overlap_count": count,
        "department_size": dept_size,
        "overlapping_employees": unique_names,
        "warning_message": warning_msg,
    }


@leaves_bp.get("/overlap-check")
@auth_required
def check_overlap():
    start_str = request.args.get("start_date", "")
    end_str = request.args.get("end_date", "")
    try:
        start_d = date.fromisoformat(start_str)
        end_d = date.fromisoformat(end_str)
    except ValueError:
        return jsonify({"error": "Invalid date format. Use YYYY-MM-DD."}), 400

    if end_d < start_d:
        return jsonify({"error": "End date cannot be earlier than start date."}), 400

    overlap = compute_leave_overlap(g.current_user, start_d, end_d)
    overlap["total_days"] = _calculate_leave_days(start_d, end_d)
    return jsonify(overlap), 200


@leaves_bp.get("")
@auth_required
def list_leaves():
    page = max(1, int(request.args.get("page", 1)))
    per_page = min(50, max(1, int(request.args.get("per_page", 10))))
    status = request.args.get("status", "").strip().lower()
    leave_type = request.args.get("leave_type", "").strip()
    scope = request.args.get("scope", "accessible").strip().lower()
    search = request.args.get("search", "").strip().lower()

    query = LeaveRequest.query.join(User, LeaveRequest.user_id == User.id)

    if scope == "mine" or g.current_user.role == "employee":
        query = query.filter(LeaveRequest.user_id == g.current_user.id)
    elif scope == "team" and g.current_user.role == "manager":
        report_ids = [
            u.id for u in User.query.filter_by(manager_id=g.current_user.id).all()
        ]
        query = query.filter(
            LeaveRequest.user_id.in_(report_ids) if report_ids else False
        )
    else:
        accessible_ids = get_accessible_user_ids(g.current_user)
        if accessible_ids is not None:
            query = query.filter(LeaveRequest.user_id.in_(accessible_ids))

    if status in ("pending", "approved", "rejected"):
        query = query.filter(LeaveRequest.status == status)
    if leave_type in VALID_LEAVE_TYPES:
        query = query.filter(LeaveRequest.leave_type == leave_type)
    if search:
        like_term = f"%{search}%"
        query = query.filter(
            db.or_(
                User.full_name.ilike(like_term),
                User.employee_code.ilike(like_term),
                LeaveRequest.reason.ilike(like_term),
            )
        )

    pagination = query.order_by(LeaveRequest.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    return (
        jsonify(
            {
                "leaves": [lr.to_dict() for lr in pagination.items],
                "leave_balances": g.current_user.to_dict()["leave_balances"],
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


@leaves_bp.post("")
@auth_required
def submit_leave():
    data = request.get_json(silent=True) or {}
    leave_type = (data.get("leave_type") or "").strip()
    start_str = (data.get("start_date") or "").strip()
    end_str = (data.get("end_date") or "").strip()
    reason = (data.get("reason") or "").strip()

    if leave_type not in VALID_LEAVE_TYPES:
        return jsonify({"error": "Please select a valid leave type."}), 400
    try:
        start_d = date.fromisoformat(start_str)
        end_d = date.fromisoformat(end_str)
    except ValueError:
        return jsonify({"error": "Valid start and end dates are required."}), 400

    if end_d < start_d:
        return jsonify({"error": "End date cannot be earlier than start date."}), 400
    if len(reason) < 5:
        return (
            jsonify({"error": "Please provide a brief reason (at least 5 characters)."}),
            400,
        )

    total_days = _calculate_leave_days(start_d, end_d)

    # Check leave balance for quota-tracked leave types
    balance_map = {
        "Annual": g.current_user.annual_leave_balance,
        "Sick": g.current_user.sick_leave_balance,
        "Casual": g.current_user.casual_leave_balance,
    }
    if leave_type in balance_map and total_days > balance_map[leave_type]:
        return (
            jsonify(
                {
                    "error": f"Insufficient {leave_type} leave balance ({balance_map[leave_type]} days available, {total_days} requested)."
                }
            ),
            400,
        )

    overlap = compute_leave_overlap(g.current_user, start_d, end_d)

    leave_req = LeaveRequest(
        user_id=g.current_user.id,
        leave_type=leave_type,
        start_date=start_d,
        end_date=end_d,
        total_days=total_days,
        reason=reason,
        status="pending",
        overlap_count=overlap["overlap_count"],
        overlap_warning=overlap["warning_message"],
    )
    db.session.add(leave_req)
    db.session.flush()

    # Notify manager (or HR admins if no direct manager)
    if g.current_user.manager_id:
        create_notification(
            user_id=g.current_user.manager_id,
            notif_type="leave",
            title="New Leave Request Pending Review",
            message=f"{g.current_user.full_name} requested {total_days} day(s) of {leave_type} leave ({start_d} to {end_d}).",
            link="/leaves",
        )
    else:
        hr_admins = User.query.filter(
            User.role == "hr_admin", User.id != g.current_user.id
        ).all()
        for hr in hr_admins:
            create_notification(
                user_id=hr.id,
                notif_type="leave",
                title="New Leave Request Pending Review",
                message=f"{g.current_user.full_name} requested {total_days} day(s) of {leave_type} leave.",
                link="/leaves",
            )

    log_audit(
        action="LEAVE_SUBMITTED",
        entity_type="leave_request",
        entity_id=leave_req.id,
        details=f"{leave_type} leave ({start_d} to {end_d}, {total_days}d), overlap_count={overlap['overlap_count']}",
    )
    db.session.commit()

    return (
        jsonify(
            {
                "message": "Leave request submitted for manager review.",
                "leave": leave_req.to_dict(),
                "overlap": overlap,
            }
        ),
        201,
    )


@leaves_bp.post("/<int:leave_id>/review")
@roles_required("manager", "hr_admin")
def review_leave(leave_id: int):
    leave_req = db.session.get(LeaveRequest, leave_id)
    if not leave_req:
        return jsonify({"error": "Leave request not found."}), 404

    if leave_req.user_id == g.current_user.id:
        return jsonify({"error": "You cannot approve or reject your own leave request."}), 403

    if g.current_user.role == "manager":
        if not leave_req.user or leave_req.user.manager_id != g.current_user.id:
            return (
                jsonify({"error": "Managers can only review leave requests for their direct reports."}),
                403,
            )

    if leave_req.status != "pending":
        return jsonify({"error": f"Leave request has already been {leave_req.status}."}), 400

    data = request.get_json(silent=True) or {}
    action = (data.get("action") or "").strip().lower()
    note = (data.get("reviewer_note") or "").strip()

    if action not in ("approve", "reject"):
        return jsonify({"error": "Action must be 'approve' or 'reject'."}), 400

    leave_req.status = "approved" if action == "approve" else "rejected"
    leave_req.reviewed_by = g.current_user.id
    leave_req.reviewer_note = note or None
    leave_req.reviewed_at = datetime.now()

    employee = leave_req.user
    if action == "approve" and employee:
        if leave_req.leave_type == "Annual":
            employee.annual_leave_balance = max(
                0.0, employee.annual_leave_balance - leave_req.total_days
            )
        elif leave_req.leave_type == "Sick":
            employee.sick_leave_balance = max(
                0.0, employee.sick_leave_balance - leave_req.total_days
            )
        elif leave_req.leave_type == "Casual":
            employee.casual_leave_balance = max(
                0.0, employee.casual_leave_balance - leave_req.total_days
            )

    create_notification(
        user_id=leave_req.user_id,
        notif_type="leave",
        title=f"Leave Request {leave_req.status.title()}",
        message=f"Your {leave_req.leave_type} leave ({leave_req.start_date} to {leave_req.end_date}) was {leave_req.status} by {g.current_user.full_name}.",
        link="/leaves",
    )
    log_audit(
        action=f"LEAVE_{leave_req.status.upper()}",
        entity_type="leave_request",
        entity_id=leave_req.id,
        details=f"{leave_req.status.title()} {leave_req.leave_type} leave for {employee.full_name if employee else leave_req.user_id}",
    )
    db.session.commit()

    return (
        jsonify(
            {
                "message": f"Leave request {leave_req.status}.",
                "leave": leave_req.to_dict(),
            }
        ),
        200,
    )
