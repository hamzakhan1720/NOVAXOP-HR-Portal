from datetime import date
from flask import Blueprint, g, jsonify, request
from sqlalchemy import or_

from extensions import db
from models import Department, User
from security import auth_required, hash_password, log_audit, roles_required

employees_bp = Blueprint("employees", __name__, url_prefix="/api")


def _next_employee_code() -> str:
    last_user = User.query.order_by(User.id.desc()).first()
    num = 1001 + (last_user.id if last_user else 0)
    while User.query.filter_by(employee_code=f"NX-{num}").first():
        num += 1
    return f"NX-{num}"


@employees_bp.get("/employees")
@roles_required("manager", "hr_admin")
def list_employees():
    page = max(1, int(request.args.get("page", 1)))
    per_page = min(50, max(1, int(request.args.get("per_page", 10))))
    search = request.args.get("search", "").strip().lower()
    department_id = request.args.get("department_id", "").strip()
    role = request.args.get("role", "").strip()
    status = request.args.get("status", "").strip()

    query = User.query
    if g.current_user.role == "manager":
        query = query.filter(
            db.or_(User.manager_id == g.current_user.id, User.id == g.current_user.id)
        )

    if search:
        like_term = f"%{search}%"
        query = query.filter(
            or_(
                User.full_name.ilike(like_term),
                User.email.ilike(like_term),
                User.employee_code.ilike(like_term),
                User.designation.ilike(like_term),
            )
        )
    if department_id:
        query = query.filter(User.department_id == int(department_id))
    if role in ("employee", "manager", "hr_admin"):
        query = query.filter(User.role == role)
    if status in ("active", "inactive", "on_leave"):
        query = query.filter(User.status == status)

    pagination = query.order_by(User.employee_code.asc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    return (
        jsonify(
            {
                "employees": [u.to_dict() for u in pagination.items],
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


@employees_bp.get("/employees/directory")
@auth_required
def directory_for_recognition():
    """Minimal directory (name, code, dept, designation) for recognition recipient selection."""
    users = (
        User.query.filter(User.status != "inactive", User.id != g.current_user.id)
        .order_by(User.full_name.asc())
        .all()
    )
    return (
        jsonify(
            {
                "directory": [
                    {
                        "id": u.id,
                        "employee_code": u.employee_code,
                        "full_name": u.full_name,
                        "designation": u.designation,
                        "department_name": u.department.name if u.department else None,
                        "role": u.role,
                    }
                    for u in users
                ]
            }
        ),
        200,
    )


@employees_bp.get("/employees/managers")
@roles_required("hr_admin")
def list_managers():
    managers = (
        User.query.filter(
            User.role.in_(["manager", "hr_admin"]), User.status != "inactive"
        )
        .order_by(User.full_name.asc())
        .all()
    )
    return (
        jsonify(
            {
                "managers": [
                    {
                        "id": m.id,
                        "full_name": m.full_name,
                        "employee_code": m.employee_code,
                        "department_name": m.department.name if m.department else None,
                        "role": m.role,
                    }
                    for m in managers
                ]
            }
        ),
        200,
    )


@employees_bp.post("/employees")
@roles_required("hr_admin")
def create_employee():
    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or "Novaxop@2026"
    role = (data.get("role") or "employee").strip().lower()
    designation = (data.get("designation") or "Associate").strip()
    department_id = data.get("department_id")
    manager_id = data.get("manager_id")
    joining_date_str = (data.get("joining_date") or date.today().isoformat()).strip()
    employee_code = (data.get("employee_code") or "").strip().upper() or _next_employee_code()

    if len(full_name) < 2:
        return jsonify({"error": "Employee name is required."}), 400
    if "@" not in email:
        return jsonify({"error": "Valid email address is required."}), 400
    if role not in ("employee", "manager", "hr_admin"):
        return jsonify({"error": "Invalid role."}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email already exists."}), 409
    if User.query.filter_by(employee_code=employee_code).first():
        return jsonify({"error": "Employee ID already exists."}), 409

    try:
        joining_date = date.fromisoformat(joining_date_str)
    except ValueError:
        return jsonify({"error": "Invalid joining date."}), 400

    user = User(
        employee_code=employee_code,
        full_name=full_name,
        email=email,
        password_hash=hash_password(password),
        role=role,
        department_id=int(department_id) if department_id else None,
        manager_id=int(manager_id) if manager_id else None,
        designation=designation,
        joining_date=joining_date,
        status="active",
    )
    db.session.add(user)
    db.session.flush()

    log_audit(
        action="EMPLOYEE_CREATED",
        entity_type="user",
        entity_id=user.id,
        details=f"Created {user.employee_code} ({user.full_name}, {user.role})",
    )
    db.session.commit()
    return (
        jsonify({"message": "Employee profile created.", "employee": user.to_dict()}),
        201,
    )


@employees_bp.put("/employees/<int:emp_id>")
@roles_required("hr_admin")
def update_employee(emp_id: int):
    user = db.session.get(User, emp_id)
    if not user:
        return jsonify({"error": "Employee not found."}), 404

    data = request.get_json(silent=True) or {}
    if "full_name" in data and len((data["full_name"] or "").strip()) >= 2:
        user.full_name = data["full_name"].strip()
    if "designation" in data and (data["designation"] or "").strip():
        user.designation = data["designation"].strip()
    if "role" in data and data["role"] in ("employee", "manager", "hr_admin"):
        user.role = data["role"]
    if "department_id" in data:
        user.department_id = int(data["department_id"]) if data["department_id"] else None
    if "manager_id" in data:
        new_mgr = int(data["manager_id"]) if data["manager_id"] else None
        if new_mgr == user.id:
            return jsonify({"error": "An employee cannot be their own manager."}), 400
        user.manager_id = new_mgr
    if "status" in data and data["status"] in ("active", "inactive", "on_leave"):
        user.status = data["status"]
    if "joining_date" in data and data["joining_date"]:
        try:
            user.joining_date = date.fromisoformat(data["joining_date"])
        except ValueError:
            return jsonify({"error": "Invalid joining date format."}), 400

    log_audit(
        action="EMPLOYEE_UPDATED",
        entity_type="user",
        entity_id=user.id,
        details=f"Updated profile for {user.employee_code} ({user.full_name})",
    )
    db.session.commit()
    return jsonify({"message": "Employee updated.", "employee": user.to_dict()}), 200


@employees_bp.get("/departments")
@auth_required
def list_departments():
    departments = Department.query.order_by(Department.name.asc()).all()
    return (
        jsonify(
            {"departments": [d.to_dict(include_stats=True) for d in departments]}
        ),
        200,
    )


@employees_bp.post("/departments")
@roles_required("hr_admin")
def create_department():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    code = (data.get("code") or "").strip().upper()
    description = (data.get("description") or "").strip()

    if len(name) < 2 or len(code) < 2:
        return jsonify({"error": "Department name and code are required."}), 400
    if Department.query.filter(
        or_(Department.name == name, Department.code == code)
    ).first():
        return jsonify({"error": "Department name or code already exists."}), 409

    dept = Department(name=name, code=code, description=description)
    db.session.add(dept)
    db.session.flush()
    log_audit(
        action="DEPARTMENT_CREATED",
        entity_type="department",
        entity_id=dept.id,
        details=f"Created department {dept.name} ({dept.code})",
    )
    db.session.commit()
    return (
        jsonify(
            {
                "message": "Department created.",
                "department": dept.to_dict(include_stats=True),
            }
        ),
        201,
    )


@employees_bp.put("/departments/<int:dept_id>")
@roles_required("hr_admin")
def update_department(dept_id: int):
    dept = db.session.get(Department, dept_id)
    if not dept:
        return jsonify({"error": "Department not found."}), 404

    data = request.get_json(silent=True) or {}
    if "name" in data and len((data["name"] or "").strip()) >= 2:
        dept.name = data["name"].strip()
    if "code" in data and len((data["code"] or "").strip()) >= 2:
        dept.code = data["code"].strip().upper()
    if "description" in data:
        dept.description = (data["description"] or "").strip()

    log_audit(
        action="DEPARTMENT_UPDATED",
        entity_type="department",
        entity_id=dept.id,
        details=f"Updated department {dept.name}",
    )
    db.session.commit()
    return (
        jsonify(
            {
                "message": "Department updated.",
                "department": dept.to_dict(include_stats=True),
            }
        ),
        200,
    )
