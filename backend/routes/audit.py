from flask import Blueprint, jsonify, request
from sqlalchemy import or_

from extensions import db
from models import AuditLog
from security import roles_required

audit_bp = Blueprint("audit", __name__, url_prefix="/api/audit-logs")


@audit_bp.get("")
@roles_required("hr_admin")
def list_audit_logs():
    page = max(1, int(request.args.get("page", 1)))
    per_page = min(50, max(1, int(request.args.get("per_page", 15))))
    search = request.args.get("search", "").strip().lower()
    action = request.args.get("action", "").strip()

    query = AuditLog.query
    if action:
        query = query.filter(AuditLog.action.ilike(f"%{action}%"))
    if search:
        like_term = f"%{search}%"
        query = query.filter(
            or_(
                AuditLog.actor_name.ilike(like_term),
                AuditLog.action.ilike(like_term),
                AuditLog.details.ilike(like_term),
                AuditLog.entity_type.ilike(like_term),
            )
        )

    pagination = query.order_by(AuditLog.created_at.desc(), AuditLog.id.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    return (
        jsonify(
            {
                "logs": [l.to_dict() for l in pagination.items],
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
