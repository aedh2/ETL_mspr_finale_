from __future__ import annotations

import logging
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.core.config import get_settings
from app.core.errors import register_error_handlers
from app.core.logging import setup_logging
from app.core.middleware import RequestLogMiddleware
from app.core.rate_limit import install_rate_limiter
from app.modules.api import api_router

logger = logging.getLogger(__name__)

MEDIA_MOUNTS = {
    "/media/exercises": "exercisedb_v1_sample",
    "/media/organisations": "organisme",
    "/media/progression": "before after",
}

try:
    from fastapi.middleware.cors import CORSMiddleware
except ImportError:  # pragma: no cover
    CORSMiddleware = None  # type: ignore[assignment]


def create_app() -> FastAPI:
    settings = get_settings()
    setup_logging(level=settings.log_level, json_logs=settings.log_json)

    fastapi_app = FastAPI(
        title=settings.app_name,
        description="API REST francaise pour HealthAI Coaching.",
        version="0.1.0",
        openapi_url=f"{settings.api_prefix}/openapi.json",
        docs_url=f"{settings.api_prefix}/docs",
        redoc_url=f"{settings.api_prefix}/redoc",
    )

    # Ordre conseillé : logging tout devant pour tracer même les erreurs CORS.
    fastapi_app.add_middleware(RequestLogMiddleware)
    if CORSMiddleware is not None:
        fastapi_app.add_middleware(
            CORSMiddleware,
            allow_origins=settings.cors_origins,
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
        )

    install_rate_limiter(fastapi_app)
    register_error_handlers(fastapi_app)

    media_root = Path(settings.media_root)
    if not media_root.is_absolute():
        for candidate in (Path.cwd() / media_root, Path.cwd().parent / media_root, Path("/app") / media_root):
            if candidate.exists():
                media_root = candidate
                break
    for mount_path, subdir in MEDIA_MOUNTS.items():
        target = media_root / subdir
        if target.exists() and target.is_dir():
            fastapi_app.mount(mount_path, StaticFiles(directory=str(target)), name=mount_path.strip("/"))
        else:
            logger.warning("Media directory missing for %s: %s", mount_path, target)

    fastapi_app.include_router(api_router, prefix=settings.api_prefix)

    @fastapi_app.get("/health", tags=["health"])
    def health() -> dict:
        return {"data": {"status": "ok"}}

    return fastapi_app


app = create_app()
