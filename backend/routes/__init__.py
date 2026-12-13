from routes.analytics import analytics_bp
from routes.attendance import attendance_bp
from routes.audit import audit_bp
from routes.auth import auth_bp
from routes.dashboard import dashboard_bp
from routes.employees import employees_bp
from routes.leaves import leaves_bp
from routes.notifications import notifications_bp
from routes.recognition import recognition_bp
from routes.timesheets import timesheets_bp


def register_blueprints(app):
    app.register_blueprint(auth_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(attendance_bp)
    app.register_blueprint(leaves_bp)
    app.register_blueprint(timesheets_bp)
    app.register_blueprint(employees_bp)
    app.register_blueprint(recognition_bp)
    app.register_blueprint(notifications_bp)
    app.register_blueprint(analytics_bp)
    app.register_blueprint(audit_bp)
