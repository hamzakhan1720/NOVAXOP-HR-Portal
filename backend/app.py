import os
from flask import Flask, jsonify

from config import Config
from extensions import cors, db
from routes import register_blueprints


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    db.init_app(app)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config.get("CORS_ORIGINS", "*")}},
        supports_credentials=True,
    )

    register_blueprints(app)

    @app.get("/api/health")
    def health():
        engine_name = db.engine.dialect.name
        return (
            jsonify(
                {
                    "status": "healthy",
                    "service": "NOVAXOP Workforce Management API",
                    "database_dialect": engine_name,
                }
            ),
            200,
        )

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Endpoint not found."}), 404

    @app.errorhandler(500)
    def server_error(_err):
        return jsonify({"error": "Internal server error."}), 500

    return app


if __name__ == "__main__":
    application = create_app()
    with application.app_context():
        try:
            db.create_all()
        except Exception as exc:
            print(
                f"[NOVAXOP] Database connection warning: {exc}\n"
                "Ensure MySQL is running and configured in backend/.env, "
                "or set ALLOW_SQLITE_FALLBACK=true for local preview."
            )
    port = int(os.getenv("PORT", "5000"))
    application.run(host="0.0.0.0", port=port, debug=True)
