from functools import lru_cache
from pathlib import Path
from zoneinfo import ZoneInfo

from pydantic import model_validator  # FIXED: validate production secrets at startup
from pydantic_settings import BaseSettings, SettingsConfigDict

IST = ZoneInfo("Asia/Kolkata")
BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    app_env: str = "development"
    database_url: str = "postgresql+psycopg://firstgear:firstgear@127.0.0.1:5433/firstgear"
    test_database_url: str = (
        "postgresql+psycopg://firstgear:firstgear@127.0.0.1:5433/firstgear_test"
    )
    secret_key: str = "dev-insecure-secret-change-me"
    webhook_secret: str = "firstgear-webhook-secret-dev"
    access_token_minutes: int = 15
    refresh_token_days: int = 7
    cookie_secure: bool = False
    cors_origins: str = "http://127.0.0.1:5173,http://localhost:5173"
    upload_dir: str = "uploads"
    notification_channel: str = "log"
    enable_scheduler: bool = True

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @model_validator(mode="after")  # FIXED: block insecure default secrets in production
    def check_production_secrets(self) -> "Settings":
        if self.app_env.lower() == "production":
            if self.secret_key in ("dev-insecure-secret-change-me", "change-this-to-a-long-random-secret-in-production"):
                raise ValueError("SECRET_KEY must be set to a strong random value in production.")
            if self.webhook_secret == "firstgear-webhook-secret-dev":
                raise ValueError("WEBHOOK_SECRET must be set to a strong random value in production.")
            if not self.cookie_secure:
                raise ValueError("COOKIE_SECURE must be true in production.")
        return self

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def upload_path(self) -> Path:
        p = Path(self.upload_dir)
        return p if p.is_absolute() else BASE_DIR / p


@lru_cache
def get_settings() -> Settings:
    return Settings()
