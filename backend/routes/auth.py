from datetime import date
from flask import Blueprint, g, jsonify, request

from extensions import db
from models import Department, Notification, User
from security import (
    auth_required,
    create_access_token,
    create_notification,
    hash_password,
    log_audit,
    verify_password,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _generate_employee_code() -> str:
    last_user = User.query.order_by(User.id.desc()).first()
    next_num = 1001 + (last_user.id if last_user else 0)
    while User.query.filter_by(employee_code=f"NX-{next_num}").first():
        next_num += 1
    return f"NX-{next_num}"


@auth_bp.get("/departments-public")
def list_departments_public():
    depts = Department.query.order_by(Department.name.asc()).all()
    return jsonify({"departments": [d.to_dict() for d in depts]}), 200


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    role = (data.get("role") or "employee").strip().lower()
    designation = (data.get("designation") or "").strip() or (
        "HR Specialist"
        if role == "hr_admin"
        else "Engineering Lead"
        if role == "manager"
        else "Software Engineer"
    )
    department_id = data.get("department_id")

    if len(full_name) < 2:
        return jsonify({"error": "Full name must be at least 2 characters."}), 400
    if "@" not in email or "." not in email.split("@")[-1]:
        return jsonify({"error": "Please provide a valid work email address."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400
    if role not in ("employee", "manager", "hr_admin"):
        return jsonify({"error": "Invalid role selected."}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    dept = None
    if department_id:
        dept = db.session.get(Department, int(department_id))
    if not dept:
        dept = Department.query.first()

    default_manager = None
    if role == "employee" and dept:
        default_manager = User.query.filter_by(
            role="manager", department_id=dept.id, status="active"
        ).first()
        if not default_manager:
            default_manager = User.query.filter_by(role="manager", status="active").first()

    user = User(
        employee_code=_generate_employee_code(),
        full_name=full_name,
        email=email,
        password_hash=hash_password(password),
        role=role,
        department_id=dept.id if dept else None,
        manager_id=default_manager.id if default_manager else None,
        designation=designation,
        joining_date=date.today(),
        status="active",
    )
    db.session.add(user)
    db.session.flush()

    create_notification(
        user_id=user.id,
        notif_type="system",
        title="Welcome to NOVAXOP",
        message=f"Your {role.replace('_', ' ').title()} workspace is ready. People. Performance. Progress.",
        link="/dashboard",
    )
    log_audit(
        action="USER_REGISTERED",
        entity_type="user",
        entity_id=user.id,
        details=f"Registered {user.email} as {user.role}",
        actor=user,
    )
    db.session.commit()

    token = create_access_token(user)
    return jsonify({"token": token, "user": user.to_dict()}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not verify_password(password, user.password_hash):
        log_audit(
            action="LOGIN_FAILED",
            entity_type="auth",
            details=f"Failed login attempt for {email}",
        )
        db.session.commit()
        return jsonify({"error": "Invalid email or password."}), 401

    if user.status == "inactive":
        return (
            jsonify({"error": "Your account is inactive. Please contact HR Admin."}),
            403,
        )

    log_audit(
        action="LOGIN_SUCCESS",
        entity_type="auth",
        entity_id=user.id,
        details=f"Signed in as {user.role}",
        actor=user,
    )
    db.session.commit()

    token = create_access_token(user)
    unread_count = Notification.query.filter_by(user_id=user.id, is_read=False).count()
    return (
        jsonify(
            {
                "token": token,
                "user": user.to_dict(),
                "unread_notifications": unread_count,
            }
        ),
        200,
    )


@auth_bp.get("/me")
@auth_required
def me():
    unread_count = Notification.query.filter_by(
        user_id=g.current_user.id, is_read=False
    ).count()
    return (
        jsonify(
            {
                "user": g.current_user.to_dict(),
                "unread_notifications": unread_count,
            }
        ),
        200,
    )


@auth_bp.post("/change-password")
@auth_required
def change_password():
    data = request.get_json(silent=True) or {}
    current_password = data.get("current_password") or ""
    new_password = data.get("new_password") or ""

    if not verify_password(current_password, g.current_user.password_hash):
        return jsonify({"error": "Current password is incorrect."}), 400
    if len(new_password) < 6:
        return jsonify({"error": "New password must be at least 6 characters."}), 400

    g.current_user.password_hash = hash_password(new_password)
    log_audit(
        action="PASSWORD_CHANGED",
        entity_type="user",
        entity_id=g.current_user.id,
        details="User updated account password",
    )
    db.session.commit()
    return jsonify({"message": "Password updated successfully."}), 200
