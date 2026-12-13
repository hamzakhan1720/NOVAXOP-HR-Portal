from datetime import date
from flask import Blueprint, g, jsonify, request
from sqlalchemy import func

from extensions import db
from models import AttendanceRecord, Notification
from security import auth_required

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


@notifications_bp.get("")
@auth_required
def list_notifications():
    notif_type = request.args.get("type", "").strip().lower()
    unread_only = request.args.get("unread_only", "false").lower() == "true"

    # Surface dynamic attendance reminder if user hasn't checked in today
    today = date.today()
    if today.weekday() < 5:
        checked_in_today = AttendanceRecord.query.filter_by(
            user_id=g.current_user.id, attendance_date=today
        ).first()
        if not checked_in_today:
            existing_reminder = Notification.query.filter(
                Notification.user_id == g.current_user.id,
                Notification.type == "attendance",
                Notification.title == "Daily Attendance Reminder",
                func.date(Notification.created_at) == today,
            ).first()
            if not existing_reminder:
                reminder = Notification(
                    user_id=g.current_user.id,
                    type="attendance",
                    title="Daily Attendance Reminder",
                    message="You haven't checked in yet today. Visit Smart Attendance to record your check-in.",
                    is_read=False,
                    link="/attendance",
                )
                db.session.add(reminder)
                db.session.commit()

    query = Notification.query.filter_by(user_id=g.current_user.id)
    if notif_type in ("leave", "timesheet", "attendance", "recognition", "system"):
        query = query.filter_by(type=notif_type)
    if unread_only:
        query = query.filter_by(is_read=False)

    items = query.order_by(Notification.created_at.desc()).limit(50).all()
    unread_count = Notification.query.filter_by(
        user_id=g.current_user.id, is_read=False
    ).count()
    return (
        jsonify(
            {
                "notifications": [n.to_dict() for n in items],
                "unread_count": unread_count,
            }
        ),
        200,
    )


@notifications_bp.post("/<int:notif_id>/read")
@auth_required
def mark_read(notif_id: int):
    notif = db.session.get(Notification, notif_id)
    if not notif or notif.user_id != g.current_user.id:
        return jsonify({"error": "Notification not found."}), 404
    notif.is_read = True
    db.session.commit()
    return jsonify({"message": "Notification marked as read."}), 200


@notifications_bp.post("/read-all")
@auth_required
def mark_all_read():
    Notification.query.filter_by(user_id=g.current_user.id, is_read=False).update(
        {"is_read": True}
    )
    db.session.commit()
    return jsonify({"message": "All notifications marked as read."}), 200
