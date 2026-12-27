from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import ok_response
from app.core.security import require_roles
from app.modules.dashboard.service import build_owner_dashboard, export_owner_dashboard

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard", dependencies=[Depends(require_roles("owner"))])
def get_dashboard_route(
    period: str | None = Query(default=None),
    range: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    effective = period or range or "month"
    return ok_response(build_owner_dashboard(db, effective))


@router.get("/dashboard/export", dependencies=[Depends(require_roles("owner"))])
def get_dashboard_export_route(
    format: str = Query(default="xlsx", pattern="^(xlsx|pdf|csv)$"),
    period: str = Query(default="month", pattern="^(today|week|month)$"),  # FIXED: constrain period to prevent Content-Disposition filename injection
    db: Session = Depends(get_db),
):
    content, media_type, filename = export_owner_dashboard(db, format, period)
    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
