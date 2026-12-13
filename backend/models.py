from datetime import datetime, date, timezone
from extensions import db


def utcnow():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Department(db.Model):
    __tablename__ = "departments"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(100), nullable=False, unique=True)
    code = db.Column(db.String(20), nullable=False, unique=True)
    description = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    employees = db.relationship("User", back_populates="department", lazy="dynamic")

    def to_dict(self, include_stats: bool = False):
        data = {
            "id": self.id,
            "name": self.name,
            "code": self.code,
            "description": self.description or "",
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_stats:
            data["employee_count"] = self.employees.count()
            data["active_count"] = self.employees.filter_by(status="active").count()
        return data


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    employee_code = db.Column(db.String(20), nullable=False, unique=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(150), nullable=False, unique=True, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(
        db.Enum("employee", "manager", "hr_admin", name="user_roles"),
        nullable=False,
        default="employee",
    )
    department_id = db.Column(
        db.Integer, db.ForeignKey("departments.id", ondelete="SET NULL"), nullable=True
    )
    manager_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    designation = db.Column(db.String(120), nullable=False, default="Associate")
    joining_date = db.Column(db.Date, nullable=False, default=date.today)
    status = db.Column(
        db.Enum("active", "inactive", "on_leave", name="user_status"),
        nullable=False,
        default="active",
    )
    annual_leave_balance = db.Column(db.Float, nullable=False, default=18.0)
    sick_leave_balance = db.Column(db.Float, nullable=False, default=10.0)
    casual_leave_balance = db.Column(db.Float, nullable=False, default=6.0)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(
        db.DateTime, nullable=False, default=utcnow, onupdate=utcnow
    )

    department = db.relationship("Department", back_populates="employees")
    manager = db.relationship(
        "User", remote_side=[id], backref=db.backref("direct_reports", lazy="dynamic")
    )

    def to_dict(self):
        return {
            "id": self.id,
            "employee_code": self.employee_code,
            "full_name": self.full_name,
            "email": self.email,
            "role": self.role,
            "department_id": self.department_id,
            "department_name": self.department.name if self.department else None,
            "department_code": self.department.code if self.department else None,
            "manager_id": self.manager_id,
            "manager_name": self.manager.full_name if self.manager else None,
            "designation": self.designation,
            "joining_date": self.joining_date.isoformat() if self.joining_date else None,
            "status": self.status,
            "leave_balances": {
                "Annual": float(self.annual_leave_balance),
                "Sick": float(self.sick_leave_balance),
                "Casual": float(self.casual_leave_balance),
            },
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class AttendanceRecord(db.Model):
    __tablename__ = "attendance_records"
    __table_args__ = (
        db.UniqueConstraint("user_id", "attendance_date", name="uq_attendance_user_date"),
    )

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    attendance_date = db.Column(db.Date, nullable=False, index=True)
    check_in = db.Column(db.DateTime, nullable=True)
    check_out = db.Column(db.DateTime, nullable=True)
    working_hours = db.Column(db.Float, nullable=False, default=0.0)
    status = db.Column(
        db.Enum("present", "late", "half_day", "absent", name="attendance_status"),
        nullable=False,
        default="present",
    )
    work_mode = db.Column(
        db.Enum("onsite", "remote", "hybrid", name="work_modes"),
        nullable=False,
        default="hybrid",
    )
    notes = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    user = db.relationship("User", backref=db.backref("attendance_records", lazy="dynamic"))

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "employee_name": self.user.full_name if self.user else None,
            "employee_code": self.user.employee_code if self.user else None,
            "department_name": (
                self.user.department.name if self.user and self.user.department else None
            ),
            "attendance_date": self.attendance_date.isoformat(),
            "check_in": self.check_in.isoformat() if self.check_in else None,
            "check_out": self.check_out.isoformat() if self.check_out else None,
            "working_hours": round(float(self.working_hours or 0.0), 2),
            "status": self.status,
            "work_mode": self.work_mode,
            "notes": self.notes or "",
        }


class LeaveRequest(db.Model):
    __tablename__ = "leave_requests"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    leave_type = db.Column(
        db.Enum("Annual", "Sick", "Casual", "Parental", "Unpaid", name="leave_types"),
        nullable=False,
    )
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=False)
    total_days = db.Column(db.Integer, nullable=False)
    reason = db.Column(db.Text, nullable=False)
    status = db.Column(
        db.Enum("pending", "approved", "rejected", name="leave_status"),
        nullable=False,
        default="pending",
    )
    overlap_count = db.Column(db.Integer, nullable=False, default=0)
    overlap_warning = db.Column(db.Text, nullable=True)
    reviewed_by = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    reviewer_note = db.Column(db.Text, nullable=True)
    reviewed_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    user = db.relationship("User", foreign_keys=[user_id], backref="leave_requests")
    reviewer = db.relationship("User", foreign_keys=[reviewed_by])

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "employee_name": self.user.full_name if self.user else None,
            "employee_code": self.user.employee_code if self.user else None,
            "department_id": self.user.department_id if self.user else None,
            "department_name": (
                self.user.department.name if self.user and self.user.department else None
            ),
            "leave_type": self.leave_type,
            "start_date": self.start_date.isoformat(),
            "end_date": self.end_date.isoformat(),
            "total_days": self.total_days,
            "reason": self.reason,
            "status": self.status,
            "overlap_count": self.overlap_count,
            "overlap_warning": self.overlap_warning,
            "reviewed_by": self.reviewed_by,
            "reviewer_name": self.reviewer.full_name if self.reviewer else None,
            "reviewer_note": self.reviewer_note or "",
            "reviewed_at": self.reviewed_at.isoformat() if self.reviewed_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Timesheet(db.Model):
    __tablename__ = "timesheets"
    __table_args__ = (
        db.UniqueConstraint("user_id", "week_start_date", name="uq_timesheet_user_week"),
    )

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    week_start_date = db.Column(db.Date, nullable=False)
    week_end_date = db.Column(db.Date, nullable=False)
    total_hours = db.Column(db.Float, nullable=False, default=0.0)
    status = db.Column(
        db.Enum("draft", "submitted", "approved", "rejected", name="timesheet_status"),
        nullable=False,
        default="draft",
    )
    submitted_at = db.Column(db.DateTime, nullable=True)
    reviewed_by = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    reviewer_note = db.Column(db.Text, nullable=True)
    reviewed_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    user = db.relationship("User", foreign_keys=[user_id], backref="timesheets")
    reviewer = db.relationship("User", foreign_keys=[reviewed_by])
    entries = db.relationship(
        "TimesheetEntry",
        back_populates="timesheet",
        cascade="all, delete-orphan",
        order_by="TimesheetEntry.work_date.asc()",
    )

    def to_dict(self, include_entries: bool = True):
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "employee_name": self.user.full_name if self.user else None,
            "employee_code": self.user.employee_code if self.user else None,
            "department_name": (
                self.user.department.name if self.user and self.user.department else None
            ),
            "week_start_date": self.week_start_date.isoformat(),
            "week_end_date": self.week_end_date.isoformat(),
            "total_hours": round(float(self.total_hours or 0.0), 2),
            "status": self.status,
            "submitted_at": self.submitted_at.isoformat() if self.submitted_at else None,
            "reviewed_by": self.reviewed_by,
            "reviewer_name": self.reviewer.full_name if self.reviewer else None,
            "reviewer_note": self.reviewer_note or "",
            "reviewed_at": self.reviewed_at.isoformat() if self.reviewed_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "entry_count": len(self.entries),
        }
        if include_entries:
            data["entries"] = [entry.to_dict() for entry in self.entries]
        return data


class TimesheetEntry(db.Model):
    __tablename__ = "timesheet_entries"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    timesheet_id = db.Column(
        db.Integer, db.ForeignKey("timesheets.id", ondelete="CASCADE"), nullable=False
    )
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    work_date = db.Column(db.Date, nullable=False)
    project_name = db.Column(db.String(120), nullable=False, default="Core Operations")
    task_description = db.Column(db.Text, nullable=False)
    hours_worked = db.Column(db.Float, nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    timesheet = db.relationship("Timesheet", back_populates="entries")

    def to_dict(self):
        return {
            "id": self.id,
            "timesheet_id": self.timesheet_id,
            "user_id": self.user_id,
            "work_date": self.work_date.isoformat(),
            "project_name": self.project_name,
            "task_description": self.task_description,
            "hours_worked": round(float(self.hours_worked), 2),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Recognition(db.Model):
    __tablename__ = "recognitions"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    sender_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    recipient_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    category = db.Column(
        db.Enum(
            "Teamwork",
            "Innovation",
            "Leadership",
            "Excellence",
            "Customer Impact",
            name="recognition_categories",
        ),
        nullable=False,
        default="Excellence",
    )
    title = db.Column(db.String(140), nullable=False)
    message = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    sender = db.relationship("User", foreign_keys=[sender_id])
    recipient = db.relationship("User", foreign_keys=[recipient_id])

    def to_dict(self):
        return {
            "id": self.id,
            "sender_id": self.sender_id,
            "sender_name": self.sender.full_name if self.sender else None,
            "sender_designation": self.sender.designation if self.sender else None,
            "recipient_id": self.recipient_id,
            "recipient_name": self.recipient.full_name if self.recipient else None,
            "recipient_designation": (
                self.recipient.designation if self.recipient else None
            ),
            "recipient_department": (
                self.recipient.department.name
                if self.recipient and self.recipient.department
                else None
            ),
            "category": self.category,
            "title": self.title,
            "message": self.message,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Notification(db.Model):
    __tablename__ = "notifications"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    type = db.Column(
        db.Enum(
            "leave",
            "timesheet",
            "attendance",
            "recognition",
            "system",
            name="notification_types",
        ),
        nullable=False,
        default="system",
    )
    title = db.Column(db.String(150), nullable=False)
    message = db.Column(db.Text, nullable=False)
    is_read = db.Column(db.Boolean, nullable=False, default=False)
    link = db.Column(db.String(120), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "type": self.type,
            "title": self.title,
            "message": self.message,
            "is_read": bool(self.is_read),
            "link": self.link or "/notifications",
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class AuditLog(db.Model):
    __tablename__ = "audit_logs"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    actor_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    actor_name = db.Column(db.String(120), nullable=False)
    actor_role = db.Column(db.String(40), nullable=False)
    action = db.Column(db.String(100), nullable=False)
    entity_type = db.Column(db.String(60), nullable=False)
    entity_id = db.Column(db.Integer, nullable=True)
    details = db.Column(db.Text, nullable=True)
    ip_address = db.Column(db.String(64), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "actor_id": self.actor_id,
            "actor_name": self.actor_name,
            "actor_role": self.actor_role,
            "action": self.action,
            "entity_type": self.entity_type,
            "entity_id": self.entity_id,
            "details": self.details or "",
            "ip_address": self.ip_address or "127.0.0.1",
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
