from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.errors import ok_response, register_exception_handlers
from app.jobs.scheduler import create_scheduler
from app.modules.auth.router import router as auth_router
from app.modules.billing.router import router as billing_router
from app.modules.booking.router import router as booking_router
from app.modules.courses.router import router as courses_router
from app.modules.dashboard.router import router as dashboard_router
from app.modules.fleet.router import router as fleet_router
from app.modules.leads.router import router as leads_router
from app.modules.learners.router import router as learners_router
from app.modules.licence.router import router as licence_router
from app.modules.notifications.router import router as notifications_router
from app.modules.progress.router import router as progress_router
from app.modules.settings.router import router as settings_router


def create_app() -> FastAPI:
    settings = get_settings()

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        settings.upload_path.mkdir(parents=True, exist_ok=True)
        scheduler = None
        if settings.enable_scheduler and settings.app_env != "test":
            scheduler = create_scheduler()
            scheduler.start()
        try:
            yield
        finally:
            if scheduler and scheduler.running:
                scheduler.shutdown(wait=False)

    app = FastAPI(
        title="FirstGear Driving School API",
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)

    @app.get("/api/v1/health", tags=["health"])
    def health():
        return ok_response({"status": "ok"})

    for router in (
        auth_router,
        courses_router,
        leads_router,
        learners_router,
        booking_router,
        progress_router,
        licence_router,
        fleet_router,
        billing_router,
        dashboard_router,
        settings_router,
        notifications_router,
    ):
        app.include_router(router, prefix="/api/v1")

    return app


app = create_app()
