from flask import Blueprint, g, jsonify, request

from extensions import db
from models import Recognition, User
from security import auth_required, create_notification, log_audit, roles_required

recognition_bp = Blueprint("recognition", __name__, url_prefix="/api/recognitions")

VALID_CATEGORIES = {
    "Teamwork",
    "Innovation",
    "Leadership",
    "Excellence",
    "Customer Impact",
}


@recognition_bp.get("")
@auth_required
def list_recognitions():
    category = request.args.get("category", "").strip()
    mine_only = request.args.get("mine", "false").lower() == "true"

    query = Recognition.query
    if category in VALID_CATEGORIES:
        query = query.filter_by(category=category)
    if mine_only:
        query = query.filter_by(recipient_id=g.current_user.id)

    items = query.order_by(Recognition.created_at.desc()).limit(50).all()
    return jsonify({"recognitions": [r.to_dict() for r in items]}), 200


@recognition_bp.post("")
@roles_required("manager", "hr_admin")
def create_recognition():
    data = request.get_json(silent=True) or {}
    recipient_id = data.get("recipient_id")
    category = (data.get("category") or "Excellence").strip()
    title = (data.get("title") or "").strip()
    message = (data.get("message") or "").strip()

    if not recipient_id:
        return jsonify({"error": "Please select an employee to recognize."}), 400
    recipient = db.session.get(User, int(recipient_id))
    if not recipient:
        return jsonify({"error": "Recipient not found."}), 404
    if recipient.id == g.current_user.id:
        return jsonify({"error": "You cannot send recognition to yourself."}), 400
    if category not in VALID_CATEGORIES:
        return jsonify({"error": "Invalid recognition category."}), 400
    if len(title) < 3 or len(message) < 5:
        return (
            jsonify(
                {"error": "Please provide a recognition title and appreciative message."}
            ),
            400,
        )

    rec = Recognition(
        sender_id=g.current_user.id,
        recipient_id=recipient.id,
        category=category,
        title=title,
        message=message,
    )
    db.session.add(rec)
    db.session.flush()

    create_notification(
        user_id=recipient.id,
        notif_type="recognition",
        title=f"Recognition Received: {title}",
        message=f"{g.current_user.full_name} appreciated you for {category}: \"{message[:80]}\"",
        link="/recognition",
    )
    log_audit(
        action="RECOGNITION_POSTED",
        entity_type="recognition",
        entity_id=rec.id,
        details=f"Recognized {recipient.full_name} ({category}: {title})",
    )
    db.session.commit()

    return (
        jsonify(
            {
                "message": "Recognition published to the NOVAXOP Wall.",
                "recognition": rec.to_dict(),
            }
        ),
        201,
    )
