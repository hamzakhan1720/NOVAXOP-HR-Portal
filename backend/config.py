import os
from datetime import timedelta
from urllib.parse import quote_plus
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.abspath(os.path.dirname(__file__))


def build_database_uri() -> str:
    explicit_url = os.getenv("DATABASE_URL")

    if explicit_url:
        return explicit_url

    db_user = os.getenv("DB_USER", "root")
    db_password = quote_plus(os.getenv("DB_PASSWORD", ""))
    db_host = os.getenv("DB_HOST", "127.0.0.1")
    db_port = os.getenv("DB_PORT", "3306")
    db_name = os.getenv("DB_NAME", "novaxop_db")

    mysql_uri = (
        f"mysql+pymysql://{db_user}:{db_password}@{db_host}:{db_port}/{db_name}"
        "?charset=utf8mb4"
    )

    if os.getenv("ALLOW_SQLITE_FALLBACK", "false").lower() == "true":
        try:
            import pymysql

            conn = pymysql.connect(
                host=db_host,
                port=int(db_port),
                user=db_user,
                password=os.getenv("DB_PASSWORD", ""),
                connect_timeout=2,
            )
            conn.close()
            return mysql_uri

        except Exception:
            sqlite_path = os.path.join(BASE_DIR, "novaxop_preview.db")
            return f"sqlite:///{sqlite_path}"

    return mysql_uri


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")

    JWT_ACCESS_TOKEN_EXPIRES = timedelta(
        hours=int(os.getenv("JWT_ACCESS_TOKEN_EXPIRES_HOURS", "12"))
    )

    SQLALCHEMY_DATABASE_URI = build_database_uri()
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    SQLALCHEMY_ENGINE_OPTIONS = {
        "pool_pre_ping": True,
    }

    if os.getenv("DB_SSL", "false").lower() == "true":
        SQLALCHEMY_ENGINE_OPTIONS["connect_args"] = {
            "ssl": {
                "ca": os.path.join(BASE_DIR, "ca.pem")
            }
        }

    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]


class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "TEST_DATABASE_URL",
        "sqlite:///:memory:"
    )
    SQLALCHEMY_ENGINE_OPTIONS = {}
