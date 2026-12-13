import os
from datetime import date, datetime, timedelta
from dotenv import load_dotenv

load_dotenv()

from app import create_app
from extensions import db
from models import (
    AttendanceRecord,
    AuditLog,
    Department,
    LeaveRequest,
    Notification,
    Recognition,
    Timesheet,
    TimesheetEntry,
    User,
)
from security import hash_password


def ensure_mysql_database_exists():
    uri = os.getenv("DATABASE_URL", "")
    if uri and not uri.startswith("mysql"):
        return
    if os.getenv("ALLOW_SQLITE_FALLBACK", "false").lower() == "true":
        return
    try:
        import pymysql

        conn = pymysql.connect(
            host=os.getenv("DB_HOST", "127.0.0.1"),
            port=int(os.getenv("DB_PORT", "3306")),
            user=os.getenv("DB_USER", "root"),
            password=os.getenv("DB_PASSWORD", ""),
            connect_timeout=3,
        )
        db_name = os.getenv("DB_NAME", "novaxop_db")
        with conn.cursor() as cur:
            cur.execute(
                f"CREATE DATABASE IF NOT EXISTS `{db_name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            )
        conn.commit()
        conn.close()
    except Exception as exc:
        print(f"[NOVAXOP] Could not pre-create MySQL database automatically: {exc}")


def seed_database(reset: bool = False):
    if reset:
        db.drop_all()
    db.create_all()

    if Department.query.count() > 0:
        print("[NOVAXOP] Database already contains data. Skipping seed.")
        return

    today = date.today()
    now = datetime.now()
    demo_pw = hash_password("Novaxop@2026")

    # 1. Departments
    departments = [
        Department(
            name="Engineering",
            code="ENG",
            description="Platform architecture, cloud services, and frontend systems.",
        ),
        Department(
            name="Product & Design",
            code="PRD",
            description="Product strategy, UX research, and interface design.",
        ),
        Department(
            name="People & HR",
            code="HR",
            description="Talent operations, culture, compliance, and workforce analytics.",
        ),
        Department(
            name="Finance & Strategy",
            code="FIN",
            description="Corporate planning, payroll governance, and financial reporting.",
        ),
        Department(
            name="Operations",
            code="OPS",
            description="IT reliability, workplace operations, and security governance.",
        ),
    ]
    db.session.add_all(departments)
    db.session.flush()
    dept_map = {d.code: d for d in departments}

    # 2. Leadership & HR
    elena = User(
        employee_code="NX-1001",
        full_name="Elena Rostova",
        email="elena.rostova@novaxop.io",
        password_hash=demo_pw,
        role="hr_admin",
        department_id=dept_map["HR"].id,
        designation="VP of People Operations",
        joining_date=date(2023, 2, 15),
        status="active",
    )
    marcus = User(
        employee_code="NX-1002",
        full_name="Marcus Chen",
        email="marcus.chen@novaxop.io",
        password_hash=demo_pw,
        role="manager",
        department_id=dept_map["ENG"].id,
        designation="Engineering Manager",
        joining_date=date(2023, 5, 1),
        status="active",
    )
    sophia = User(
        employee_code="NX-1003",
        full_name="Sophia Alvarez",
        email="sophia.alvarez@novaxop.io",
        password_hash=demo_pw,
        role="manager",
        department_id=dept_map["PRD"].id,
        designation="Director of Product Design",
        joining_date=date(2023, 7, 10),
        status="active",
    )
    db.session.add_all([elena, marcus, sophia])
    db.session.flush()

    marcus.manager_id = elena.id
    sophia.manager_id = elena.id

    # 3. Employees
    employees = [
        User(
            employee_code="NX-1004",
            full_name="Aria Patel",
            email="aria.patel@novaxop.io",
            password_hash=demo_pw,
            role="employee",
            department_id=dept_map["ENG"].id,
            manager_id=marcus.id,
            designation="Senior Frontend Engineer",
            joining_date=date(2024, 1, 15),
            status="active",
            annual_leave_balance=16.0,
            sick_leave_balance=9.0,
            casual_leave_balance=5.0,
        ),
        User(
            employee_code="NX-1005",
            full_name="Liam O'Connor",
            email="liam.oconnor@novaxop.io",
            password_hash=demo_pw,
            role="employee",
            department_id=dept_map["ENG"].id,
            manager_id=marcus.id,
            designation="Backend Systems Engineer",
            joining_date=date(2024, 3, 4),
            status="active",
        ),
        User(
            employee_code="NX-1006",
            full_name="Nadia Al-Mansoor",
            email="nadia.almansoor@novaxop.io",
            password_hash=demo_pw,
            role="employee",
            department_id=dept_map["ENG"].id,
            manager_id=marcus.id,
            designation="Cloud Infrastructure Engineer",
            joining_date=date(2024, 6, 12),
            status="active",
        ),
        User(
            employee_code="NX-1007",
            full_name="Daniel Kim",
            email="daniel.kim@novaxop.io",
            password_hash=demo_pw,
            role="employee",
            department_id=dept_map["ENG"].id,
            manager_id=marcus.id,
            designation="QA Automation Lead",
            joining_date=date(2024, 8, 20),
            status="active",
        ),
        User(
            employee_code="NX-1008",
            full_name="Maya Lin",
            email="maya.lin@novaxop.io",
            password_hash=demo_pw,
            role="employee",
            department_id=dept_map["PRD"].id,
            manager_id=sophia.id,
            designation="Senior Product Designer",
            joining_date=date(2024, 2, 1),
            status="active",
        ),
        User(
            employee_code="NX-1009",
            full_name="Lucas Moreau",
            email="lucas.moreau@novaxop.io",
            password_hash=demo_pw,
            role="employee",
            department_id=dept_map["PRD"].id,
            manager_id=sophia.id,
            designation="UX Researcher",
            joining_date=date(2024, 9, 5),
            status="active",
        ),
        User(
            employee_code="NX-1010",
            full_name="Priya Nair",
            email="priya.nair@novaxop.io",
            password_hash=demo_pw,
            role="employee",
            department_id=dept_map["HR"].id,
            manager_id=elena.id,
            designation="People Operations Specialist",
            joining_date=date(2024, 4, 18),
            status="active",
        ),
        User(
            employee_code="NX-1011",
            full_name="Ethan Brooks",
            email="ethan.brooks@novaxop.io",
            password_hash=demo_pw,
            role="employee",
            department_id=dept_map["FIN"].id,
            manager_id=elena.id,
            designation="Financial Analyst",
            joining_date=date(2024, 5, 22),
            status="active",
        ),
        User(
            employee_code="NX-1012",
            full_name="Zara Vance",
            email="zara.vance@novaxop.io",
            password_hash=demo_pw,
            role="employee",
            department_id=dept_map["OPS"].id,
            manager_id=elena.id,
            designation="Security & IT Analyst",
            joining_date=date(2024, 10, 1),
            status="active",
        ),
    ]
    db.session.add_all(employees)
    db.session.flush()

    all_users = [elena, marcus, sophia] + employees

    # 4. Attendance Records (last 14 days + today's partial check-ins)
    for offset in range(14, 0, -1):
        d = today - timedelta(days=offset)
        if d.weekday() >= 5:
            continue
        for idx, u in enumerate(all_users):
            # Vary check-in slightly for realistic analytics
            if (idx + offset) % 11 == 0:
                continue  # Simulate occasional absence
            late_min = 42 if (idx + offset) % 6 == 0 else 5 + (idx % 18)
            ci = datetime(d.year, d.month, d.day, 9, late_min, 0)
            work_hrs = 8.15 if late_min <= 30 else 7.75
            co = ci + timedelta(hours=work_hrs)
            status = "late" if late_min > 30 else "present"
            mode = ["hybrid", "onsite", "remote"][(idx + offset) % 3]
            db.session.add(
                AttendanceRecord(
                    user_id=u.id,
                    attendance_date=d,
                    check_in=ci,
                    check_out=co,
                    working_hours=round(work_hrs, 2),
                    status=status,
                    work_mode=mode,
                )
            )

    # Today's attendance: check in most teammates, leave Aria Patel ready for live demo check-in
    for idx, u in enumerate(all_users):
        if u.email in ("aria.patel@novaxop.io", "daniel.kim@novaxop.io"):
            continue
        ci_hour = 9
        ci_min = 8 + (idx % 20)
        ci = datetime(today.year, today.month, today.day, ci_hour, ci_min, 0)
        db.session.add(
            AttendanceRecord(
                user_id=u.id,
                attendance_date=today,
                check_in=ci,
                check_out=None,
                working_hours=0.0,
                status="present",
                work_mode="hybrid" if idx % 2 == 0 else "onsite",
            )
        )

    # 5. Leave Requests (including realistic overlap scenario)
    next_mon = today + timedelta(days=(7 - today.weekday()))
    next_wed = next_mon + timedelta(days=2)
    next_thu = next_mon + timedelta(days=3)
    prev_mon = today - timedelta(days=today.weekday() + 7)

    aria, liam, nadia, daniel, maya, lucas = employees[:6]

    leaves = [
        LeaveRequest(
            user_id=liam.id,
            leave_type="Annual",
            start_date=next_mon,
            end_date=next_wed,
            total_days=3,
            reason="Scheduled family travel out of town.",
            status="approved",
            overlap_count=0,
            reviewed_by=marcus.id,
            reviewer_note="Approved ahead of sprint freeze.",
            reviewed_at=now - timedelta(days=3),
        ),
        LeaveRequest(
            user_id=nadia.id,
            leave_type="Casual",
            start_date=next_mon + timedelta(days=1),
            end_date=next_thu,
            total_days=3,
            reason="Attending university convocation ceremony.",
            status="pending",
            overlap_count=1,
            overlap_warning=(
                "Staffing-Overlap Advisory: 1 teammate(s) in Engineering "
                "(Liam O'Connor (approved)) have overlapping leave requests. "
                "Estimated team coverage: 60%. Manager review required."
            ),
        ),
        LeaveRequest(
            user_id=daniel.id,
            leave_type="Sick",
            start_date=today + timedelta(days=1),
            end_date=today + timedelta(days=2),
            total_days=2,
            reason="Dental surgery and post-procedure recovery.",
            status="pending",
            overlap_count=0,
        ),
        LeaveRequest(
            user_id=aria.id,
            leave_type="Annual",
            start_date=prev_mon,
            end_date=prev_mon + timedelta(days=1),
            total_days=2,
            reason="Short personal recharge break.",
            status="approved",
            overlap_count=0,
            reviewed_by=marcus.id,
            reviewer_note="Approved. Enjoy your break!",
            reviewed_at=now - timedelta(days=10),
        ),
        LeaveRequest(
            user_id=maya.id,
            leave_type="Casual",
            start_date=next_mon + timedelta(days=2),
            end_date=next_mon + timedelta(days=3),
            total_days=2,
            reason="Relocation logistics and home setup.",
            status="pending",
            overlap_count=0,
        ),
        LeaveRequest(
            user_id=lucas.id,
            leave_type="Unpaid",
            start_date=prev_mon + timedelta(days=2),
            end_date=prev_mon + timedelta(days=3),
            total_days=2,
            reason="Personal workshop attendance.",
            status="rejected",
            overlap_count=1,
            overlap_warning="Staffing-Overlap Advisory: 1 teammate had overlapping leave.",
            reviewed_by=sophia.id,
            reviewer_note="Design sprint user testing fell on these dates; rescheduled for next month.",
            reviewed_at=now - timedelta(days=8),
        ),
    ]
    db.session.add_all(leaves)

    # 6. Weekly Timesheets & Entries
    curr_week_start = today - timedelta(days=today.weekday())
    curr_week_end = curr_week_start + timedelta(days=6)
    last_week_start = curr_week_start - timedelta(days=7)
    last_week_end = last_week_start + timedelta(days=6)

    # Aria's draft timesheet for current week
    aria_curr_ts = Timesheet(
        user_id=aria.id,
        week_start_date=curr_week_start,
        week_end_date=curr_week_end,
        total_hours=16.5,
        status="draft",
    )
    db.session.add(aria_curr_ts)
    db.session.flush()
    db.session.add_all(
        [
            TimesheetEntry(
                timesheet_id=aria_curr_ts.id,
                user_id=aria.id,
                work_date=curr_week_start,
                project_name="NOVAXOP Command UI",
                task_description="Built responsive workforce KPI grid and dark theme tokens.",
                hours_worked=8.5,
            ),
            TimesheetEntry(
                timesheet_id=aria_curr_ts.id,
                user_id=aria.id,
                work_date=curr_week_start + timedelta(days=1),
                project_name="NOVAXOP Command UI",
                task_description="Integrated Recharts attendance & department analytics.",
                hours_worked=8.0,
            ),
        ]
    )

    # Aria's approved timesheet for last week
    aria_prev_ts = Timesheet(
        user_id=aria.id,
        week_start_date=last_week_start,
        week_end_date=last_week_end,
        total_hours=40.0,
        status="approved",
        submitted_at=now - timedelta(days=4),
        reviewed_by=marcus.id,
        reviewer_note="Great velocity on sprint 14 deliverables.",
        reviewed_at=now - timedelta(days=3),
    )
    db.session.add(aria_prev_ts)
    db.session.flush()
    for d_off in range(5):
        db.session.add(
            TimesheetEntry(
                timesheet_id=aria_prev_ts.id,
                user_id=aria.id,
                work_date=last_week_start + timedelta(days=d_off),
                project_name="Portal Modernization",
                task_description=f"Frontend module sprint tasks & code review (Day {d_off + 1}).",
                hours_worked=8.0,
            )
        )

    # Liam & Nadia submitted timesheets pending Marcus Chen's review
    for emp, proj, hrs in [
        (liam, "Auth & RBAC API", [8.0, 8.5, 7.5, 8.0, 8.0]),
        (nadia, "MySQL Cluster & CI", [7.5, 8.0, 8.5, 8.0, 7.0]),
    ]:
        ts = Timesheet(
            user_id=emp.id,
            week_start_date=last_week_start,
            week_end_date=last_week_end,
            total_hours=sum(hrs),
            status="submitted",
            submitted_at=now - timedelta(days=1),
        )
        db.session.add(ts)
        db.session.flush()
        for d_off, h in enumerate(hrs):
            db.session.add(
                TimesheetEntry(
                    timesheet_id=ts.id,
                    user_id=emp.id,
                    work_date=last_week_start + timedelta(days=d_off),
                    project_name=proj,
                    task_description=f"Delivered {proj} milestone tasks and unit verification.",
                    hours_worked=h,
                )
            )

    # 7. Recognition Wall
    recognitions = [
        Recognition(
            sender_id=marcus.id,
            recipient_id=aria.id,
            category="Excellence",
            title="Zero-Defect Design System Launch",
            message="Aria architected the new NOVAXOP component library ahead of schedule with 100% accessibility compliance.",
        ),
        Recognition(
            sender_id=elena.id,
            recipient_id=marcus.id,
            category="Leadership",
            title="Cross-Team Mentorship & Delivery",
            message="Marcus guided four engineers through the Q4 platform upgrade while keeping team morale high.",
        ),
        Recognition(
            sender_id=sophia.id,
            recipient_id=maya.id,
            category="Innovation",
            title="Workforce Command Center UX",
            message="Maya's streamlined leave-overlap advisory card made manager reviews 3x clearer and faster.",
        ),
        Recognition(
            sender_id=marcus.id,
            recipient_id=liam.id,
            category="Teamwork",
            title="Database Performance Tuning",
            message="Liam stepped in to optimize our MySQL indexing and cut analytics query latency by 65%.",
        ),
    ]
    db.session.add_all(recognitions)

    # 8. Notifications
    notifications = [
        Notification(
            user_id=aria.id,
            type="recognition",
            title="Recognition Received: Zero-Defect Design System Launch",
            message="Marcus Chen appreciated you for Excellence on the Recognition Wall.",
            link="/recognition",
        ),
        Notification(
            user_id=aria.id,
            type="timesheet",
            title="Timesheet Approved",
            message=f"Your timesheet for week {last_week_start} (40.0 hrs) was approved by Marcus Chen.",
            link="/timesheets",
            is_read=True,
        ),
        Notification(
            user_id=marcus.id,
            type="leave",
            title="Leave Requests Awaiting Review",
            message="Nadia Al-Mansoor and Daniel Kim have pending leave requests for your review.",
            link="/leaves",
        ),
        Notification(
            user_id=marcus.id,
            type="timesheet",
            title="Team Timesheets Submitted",
            message="Liam O'Connor and Nadia Al-Mansoor submitted weekly timesheets for approval.",
            link="/timesheets",
        ),
        Notification(
            user_id=elena.id,
            type="system",
            title="Workforce Audit Snapshot Ready",
            message="Monthly attendance and leave compliance CSV exports are available in Workforce Analytics.",
            link="/analytics",
        ),
    ]
    db.session.add_all(notifications)

    # 9. Audit Trail
    audit_entries = [
        AuditLog(
            actor_id=elena.id,
            actor_name=elena.full_name,
            actor_role=elena.role,
            action="SYSTEM_INITIALIZED",
            entity_type="system",
            details="Initialized NOVAXOP Intelligent Workforce Management workspace",
            ip_address="127.0.0.1",
        ),
        AuditLog(
            actor_id=marcus.id,
            actor_name=marcus.full_name,
            actor_role=marcus.role,
            action="LEAVE_APPROVED",
            entity_type="leave_request",
            details="Approved Annual leave for Liam O'Connor (3 days)",
            ip_address="127.0.0.1",
        ),
        AuditLog(
            actor_id=marcus.id,
            actor_name=marcus.full_name,
            actor_role=marcus.role,
            action="RECOGNITION_POSTED",
            entity_type="recognition",
            details="Recognized Aria Patel for Excellence: Zero-Defect Design System Launch",
            ip_address="127.0.0.1",
        ),
        AuditLog(
            actor_id=marcus.id,
            actor_name=marcus.full_name,
            actor_role=marcus.role,
            action="TIMESHEET_APPROVED",
            entity_type="timesheet",
            details="Approved weekly timesheet for Aria Patel (40.0h)",
            ip_address="127.0.0.1",
        ),
    ]
    db.session.add_all(audit_entries)

    db.session.commit()
    print("[NOVAXOP] Seed completed successfully.")


if __name__ == "__main__":
    ensure_mysql_database_exists()
    app = create_app()
    with app.app_context():
        seed_database(reset=False)
