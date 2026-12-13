-- =============================================================================
-- NOVAXOP – Sample SQL Seed Reference (MySQL 8.0+)
-- Note: For live authentication, run `python seed.py` so password hashes are
-- generated with Werkzeug PBKDF2-SHA256 (`Novaxop@2026`).
-- =============================================================================

USE novaxop_db;

INSERT IGNORE INTO departments (id, name, code, description) VALUES
(1, 'Engineering', 'ENG', 'Platform architecture, cloud services, and frontend systems.'),
(2, 'Product & Design', 'PRD', 'Product strategy, UX research, and interface design.'),
(3, 'People & HR', 'HR', 'Talent operations, culture, compliance, and workforce analytics.'),
(4, 'Finance & Strategy', 'FIN', 'Corporate planning, payroll governance, and financial reporting.'),
(5, 'Operations', 'OPS', 'IT reliability, workplace operations, and security governance.');
