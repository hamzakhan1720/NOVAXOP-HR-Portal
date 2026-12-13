from datetime import date, timedelta
import pytest

from app import create_app
from config import TestConfig
from extensions import db
from seed import seed_database


@pytest.fixture()
def client():
    app = create_app(TestConfig)
    with app.app_context():
        seed_database(reset=True)
        yield app.test_client()
        db.session.remove()
        db.drop_all()


def _login(client, email, password="Novaxop@2026"):
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200
    return resp.get_json()["token"]


def _auth_header(token):
    return {"Authorization": f"Bearer {token}"}


def test_health_and_auth_roles(client):
    health = client.get("/api/health")
    assert health.status_code == 200

    # Invalid login
    bad = client.post(
        "/api/auth/login", json={"email": "aria.patel@novaxop.io", "password": "wrong"}
    )
    assert bad.status_code == 401

    # Register new employee
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test User",
            "email": "test.user@novaxop.io",
            "password": "Password123",
            "role": "employee",
        },
    )
    assert reg.status_code == 201
    emp_token = reg.get_json()["token"]

    # Employee cannot access audit logs or employee management
    assert (
        client.get("/api/audit-logs", headers=_auth_header(emp_token)).status_code
        == 403
    )
    assert (
        client.get("/api/employees", headers=_auth_header(emp_token)).status_code
        == 403
    )

    # Manager cannot access HR-only audit logs or create employees
    mgr_token = _login(client, "marcus.chen@novaxop.io")
    assert (
        client.get("/api/audit-logs", headers=_auth_header(mgr_token)).status_code
        == 403
    )
    assert (
        client.post(
            "/api/employees",
            json={"full_name": "X", "email": "x@novaxop.io"},
            headers=_auth_header(mgr_token),
        ).status_code
        == 403
    )

    # HR Admin can access audit logs & employees
    hr_token = _login(client, "elena.rostova@novaxop.io")
    assert (
        client.get("/api/audit-logs", headers=_auth_header(hr_token)).status_code == 200
    )
    assert (
        client.get("/api/employees", headers=_auth_header(hr_token)).status_code == 200
    )


def test_attendance_checkin_checkout_flow(client):
    emp_token = _login(client, "aria.patel@novaxop.io")
    headers = _auth_header(emp_token)

    status_before = client.get("/api/attendance/status", headers=headers).get_json()
    assert status_before["state"] == "not_checked_in"

    ci = client.post(
        "/api/attendance/check-in", json={"work_mode": "remote"}, headers=headers
    )
    assert ci.status_code == 201
    assert ci.get_json()["state"] == "checked_in"

    # Duplicate check-in blocked
    dup = client.post("/api/attendance/check-in", json={}, headers=headers)
    assert dup.status_code == 400

    co = client.post("/api/attendance/check-out", headers=headers)
    assert co.status_code == 200
    assert co.get_json()["state"] == "checked_out"
    assert co.get_json()["record"]["working_hours"] > 0

    history = client.get("/api/attendance/history", headers=headers)
    assert history.status_code == 200
    assert len(history.get_json()["records"]) >= 1


def test_leave_overlap_warning_and_manager_approval(client):
    emp_token = _login(client, "aria.patel@novaxop.io")
    mgr_token = _login(client, "marcus.chen@novaxop.io")

    today = date.today()
    next_mon = today + timedelta(days=(7 - today.weekday()))
    next_tue = next_mon + timedelta(days=1)

    # Check overlap with Liam O'Connor's approved leave next week
    ov = client.get(
        f"/api/leaves/overlap-check?start_date={next_mon.isoformat()}&end_date={next_tue.isoformat()}",
        headers=_auth_header(emp_token),
    )
    assert ov.status_code == 200
    assert ov.get_json()["has_overlap"] is True

    # Submit leave: MUST NOT auto-reject even with staffing overlap
    submit = client.post(
        "/api/leaves",
        json={
            "leave_type": "Annual",
            "start_date": next_mon.isoformat(),
            "end_date": next_tue.isoformat(),
            "reason": "Attending an engineering conference.",
        },
        headers=_auth_header(emp_token),
    )
    assert submit.status_code == 201
    leave_data = submit.get_json()["leave"]
    assert leave_data["status"] == "pending"
    assert leave_data["overlap_count"] >= 1
    assert leave_data["overlap_warning"]

    # Employee cannot approve own leave
    self_approve = client.post(
        f"/api/leaves/{leave_data['id']}/review",
        json={"action": "approve"},
        headers=_auth_header(emp_token),
    )
    assert self_approve.status_code == 403

    # Manager approves leave
    review = client.post(
        f"/api/leaves/{leave_data['id']}/review",
        json={"action": "approve", "reviewer_note": "Approved with handoff plan."},
        headers=_auth_header(mgr_token),
    )
    assert review.status_code == 200
    assert review.get_json()["leave"]["status"] == "approved"


def test_timesheet_submission_and_approval(client):
    emp_token = _login(client, "aria.patel@novaxop.io")
    mgr_token = _login(client, "marcus.chen@novaxop.io")

    today = date.today()
    entry_resp = client.post(
        "/api/timesheets/entries",
        json={
            "work_date": today.isoformat(),
            "project_name": "NOVAXOP Analytics",
            "task_description": "Added CSV export verification tests.",
            "hours_worked": 4.5,
        },
        headers=_auth_header(emp_token),
    )
    assert entry_resp.status_code == 201
    ts_id = entry_resp.get_json()["timesheet"]["id"]

    sub_resp = client.post(
        f"/api/timesheets/{ts_id}/submit", headers=_auth_header(emp_token)
    )
    assert sub_resp.status_code == 200
    assert sub_resp.get_json()["timesheet"]["status"] == "submitted"

    rev_resp = client.post(
        f"/api/timesheets/{ts_id}/review",
        json={"action": "approve", "reviewer_note": "Well documented."},
        headers=_auth_header(mgr_token),
    )
    assert rev_resp.status_code == 200
    assert rev_resp.get_json()["timesheet"]["status"] == "approved"


def test_recognition_analytics_and_csv_export(client):
    mgr_token = _login(client, "marcus.chen@novaxop.io")
    hr_token = _login(client, "elena.rostova@novaxop.io")

    # Fetch employee directory
    directory = client.get("/api/employees/directory", headers=_auth_header(mgr_token)).get_json()["directory"]
    aria_id = next(d["id"] for d in directory if d["employee_code"] == "NX-1004")

    rec = client.post(
        "/api/recognitions",
        json={
            "recipient_id": aria_id,
            "category": "Innovation",
            "title": "Smart Attendance Flow",
            "message": "Delivered seamless check-in experience.",
        },
        headers=_auth_header(mgr_token),
    )
    assert rec.status_code == 201

    analytics = client.get("/api/analytics/overview", headers=_auth_header(hr_token))
    assert analytics.status_code == 200
    assert "monthly_trends" in analytics.get_json()

    csv_resp = client.get(
        "/api/analytics/export/attendance", headers=_auth_header(hr_token)
    )
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp.content_type
    assert b"Employee ID,Employee Name" in csv_resp.data
