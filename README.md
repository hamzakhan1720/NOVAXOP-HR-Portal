# NOVAXOP — Intelligent Workforce Management System

**Tagline:** *People. Performance. Progress.*

NOVAXOP is a modern, full-stack, role-based Human Resources & Workforce Management System built with **React**, **Tailwind CSS**, **Recharts**, **Lucide Icons**, **Python Flask**, and **MySQL**.

---

## Key Features

- **Role-Based Authentication & Access Control (RBAC):** Secure JWT authentication and PBKDF2-SHA256 password hashing across three distinct roles: **Employee**, **Manager**, and **HR Administrator**.
- **Workforce Command Center:** Role-tailored dashboards displaying headcount KPIs, live check-in status, 7-day attendance trends, department statistics, pending approvals, and audit feeds.
- **Smart Attendance Management:** One-click Check-In and Check-Out with work-mode tracking (`onsite`, `remote`, `hybrid`), automatic working-hours calculation, personal history, and manager/HR monitoring.
- **Smart Leave Management:** Leave balance tracking, request submission, live **Staffing-Overlap Advisory** (warns about overlapping departmental leaves without auto-rejecting), and manager approval/rejection workflows.
- **Timesheet Management:** Daily work entry logging, automatic weekly timesheet grouping, weekly & monthly summaries, submission, and manager review/approval.
- **Employee & Department Management:** Full CRUD employee directory, department architecture, manager assignment, search, filters, and pagination.
- **Recognition Wall:** Managers and HR Admins can publish appreciation cards across categories (`Excellence`, `Teamwork`, `Innovation`, `Leadership`, `Customer Impact`) with instant notifications.
- **Workforce Analytics & CSV Export:** Interactive Recharts visualizations (monthly trends, leave distribution, departmental metrics) and downloadable CSV reports (`attendance`, `leaves`, `timesheets`, `workforce`).
- **Notification Center & Audit Trail:** Real-time workflow alerts, daily attendance reminders, and an immutable HR security audit log.

---

## Project Structure

```text
novaxop/
├── backend/
│   ├── app.py                  # Flask application factory & API entry point
│   ├── config.py               # Environment & MySQL / SQLAlchemy configuration
│   ├── extensions.py           # SQLAlchemy & CORS initialization
│   ├── models.py               # Normalized ORM models (9 tables)
│   ├── security.py             # Password hashing, JWT tokens, RBAC & audit logging
│   ├── seed.py                 # Database initializer & realistic demo seeder
│   ├── requirements.txt        # Python dependencies
│   ├── .env.example            # Environment variable template
│   ├── database/
│   │   ├── schema.sql          # Pure MySQL 8.0+ DDL schema
│   │   └── seed.sql            # Reference SQL department seed
│   ├── routes/
│   │   ├── auth.py             # Login, registration, profile, password change
│   │   ├── dashboard.py        # Role-specific Command Center metrics
│   │   ├── attendance.py       # Check-in, check-out, history, org monitor
│   │   ├── leaves.py           # Leave requests, overlap advisory, manager review
│   │   ├── timesheets.py       # Daily entries, weekly submit & review, summaries
│   │   ├── employees.py        # Employee & department CRUD + directory
│   │   ├── recognition.py      # Recognition wall feed & publishing
│   │   ├── notifications.py    # Notification center & read state
│   │   ├── analytics.py        # Workforce analytics & CSV downloads
│   │   └── audit.py            # HR-only security & compliance audit logs
│   └── tests/
│       └── test_api.py         # Pytest integration suite
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── api/client.js       # Fetch client + CSV downloader
│       ├── components/         # AppShell, NovaxopLogo, reusable UI primitives
│       ├── context/            # AuthContext & ToastContext
│       └── pages/              # Landing, Login, Register, Dashboards & Modules
└── README.md
```

---

## Installation & Execution

### 1. Prerequisites
- **Python** 3.11+
- **Node.js** 18+ and **npm**
- **MySQL Server** 8.0+ (or MariaDB)

### 2. MySQL Database Setup
Create the database and load the schema (or allow `seed.py` to create the database and tables automatically):

```sql
mysql -u root -p < backend/database/schema.sql
```

Create `backend/.env` from `backend/.env.example` and set your MySQL credentials:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=novaxop_db
```

### 3. Backend Setup (Flask)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
python seed.py
python app.py
```

The Flask API starts on `http://127.0.0.1:5000`.

> **Note:** If you want to preview the application quickly without a running MySQL service, set `ALLOW_SQLITE_FALLBACK=true` in `backend/.env` before running `seed.py` and `app.py`.

### 4. Frontend Setup (React + Vite + Tailwind)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Sample Demo Accounts

All seeded demo accounts use the password **`Novaxop@2026`** (also available as one-click quick-fill cards on the Login page):

| Role | Name | Email | Employee ID |
| --- | --- | --- | --- |
| **HR Administrator** | Elena Rostova | `elena.rostova@novaxop.io` | `NX-1001` |
| **Manager (Engineering)** | Marcus Chen | `marcus.chen@novaxop.io` | `NX-1002` |
| **Manager (Product & Design)** | Sophia Alvarez | `sophia.alvarez@novaxop.io` | `NX-1003` |
| **Employee (Engineering)** | Aria Patel | `aria.patel@novaxop.io` | `NX-1004` |

---

## Running Automated Tests

```bash
cd backend
.\.venv\Scripts\pytest.exe -v
```

---

## Privacy, Fairness & Responsible Data Use

- Collects only essential workplace attributes (no sensitive personal identifiers such as SSNs, medical histories, or home addresses).
- Enforces strict role-based data boundaries at both the Flask API decorator layer and React router level.
- Uses **advisory-only** staffing-overlap warnings for leave coordination—managers retain 100% authority over leave and timesheet approvals.
- Avoids automated employee scoring or ranking systems.
