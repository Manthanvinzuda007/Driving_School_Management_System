import re
from datetime import datetime
from zoneinfo import ZoneInfo

from app.core.config import IST

MOBILE_RE = re.compile(r"^[6-9]\d{9}$")


def validate_indian_mobile(value: str) -> str:
    cleaned = value.strip()
    if not MOBILE_RE.match(cleaned):
        raise ValueError("Mobile must be 10 digits starting with 6, 7, 8, or 9.")
    return cleaned


def validate_tz_aware(dt: datetime) -> datetime:
    if dt.tzinfo is None or dt.utcoffset() is None:
        raise ValueError("Datetime must be timezone-aware.")
    return dt


def validate_quarter_hour(dt: datetime) -> datetime:
    validate_tz_aware(dt)
    local_dt = dt.astimezone(IST)
    if local_dt.minute not in (0, 15, 30, 45) or local_dt.second != 0 or local_dt.microsecond != 0:
        raise ValueError("Time must align to 15-minute intervals (:00, :15, :30, :45).")
    return dt


def to_ist(dt: datetime) -> datetime:
    return dt.astimezone(ZoneInfo("Asia/Kolkata"))
