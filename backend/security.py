from datetime import datetime, timezone
from functools import wraps
import jwt
from flask import current_app, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash

from extensions import db
from models import AuditLog, Notification, User


def hash_password(password: str) -> str:
    return generate_password_hash(password, method="pbkdf2:sha256", salt_length=16)


def verify_password(password: str, password_hash: str) -> bool:
    return check_password_hash(password_hash, password)


def create_access_token(user: User) -> str:
    now = datetime.now(timezone.utc)
    exp = now + current_app.config["JWT_ACCESS_TOKEN_EXPIRES"]
    payload = {
        "sub": str(user.id),
        "role": user.role,
        "email": user.email,
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
    }
    return jwt.encode(payload, current_app.config["JWT_SECRET_KEY"], algorithm="HS256")


def decode_access_token(token: str) -> dict:
    return jwt.decode(
        token,
        current_app.config["JWT_SECRET_KEY"],
        algorithms=["HS256"],
    )


def auth_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Authentication token is required."}), 401

        token = auth_header.split(" ", 1)[1].strip()
        try:
            payload = decode_access_token(token)
            user_id = int(payload["sub"])
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Session expired. Please sign in again."}), 401
        except Exception:
            return jsonify({"error": "Invalid authentication token."}), 401

        user = db.session.get(User, user_id)
        if not user:
            return jsonify({"error": "Account not found."}), 401
        if user.status == "inactive":
            return jsonify({"error": "Account is deactivated. Contact HR Admin."}), 403

        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def roles_required(*allowed_roles):
    def decorator(fn):
        @wraps(fn)
        @auth_required
        def wrapper(*args, **kwargs):
            if g.current_user.role not in allowed_roles:
                return (
                    jsonify(
                        {
                            "error": "Access denied. You do not have permission for this action."
                        }
                    ),
                    403,
                )
            return fn(*args, **kwargs)

        return wrapper

    return decorator


def log_audit(
    action: str,
    entity_type: str,
    entity_id: int | None = None,
    details: str = "",
    actor: User | None = None,
):
    current = actor or getattr(g, "current_user", None)
    entry = AuditLog(
        actor_id=current.id if current else None,
        actor_name=current.full_name if current else "System",
        actor_role=current.role if current else "system",
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details,
        ip_address=request.remote_addr if request else "127.0.0.1",
    )
    db.session.add(entry)


def create_notification(
    user_id: int,
    notif_type: str,
    title: str,
    message: str,
    link: str = "/notifications",
):
    notif = Notification(
        user_id=user_id,
        type=notif_type,
        title=title,
        message=message,
        is_read=False,
        link=link,
    )
    db.session.add(notif)


def get_accessible_user_ids(user: User) -> list[int] | None:
    """Return None for HR Admin (all users), direct reports + self for Manager, [self] for Employee."""
    if user.role == "hr_admin":
        return None
    if user.role == "manager":
        report_ids = [
            u.id for u in User.query.filter_by(manager_id=user.id).all()
        ]
        return list(set(report_ids + [user.id]))
    return [user.id]
