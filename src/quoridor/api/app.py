from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from quoridor.api import analysis_socket, routes
from quoridor.api.records import InvalidGameError


def create_app(page_directory: Path) -> FastAPI:
    """Create the server for the game, with the page itself when it has been built."""
    app = FastAPI(title="Quoridor")
    app.add_exception_handler(InvalidGameError, _report_invalid_game)
    app.include_router(routes.router)
    app.include_router(analysis_socket.router)
    if page_directory.is_dir():
        app.mount("/", StaticFiles(directory=page_directory, html=True))
    return app


def _report_invalid_game(_: Request, error: Exception) -> JSONResponse:
    return JSONResponse({"detail": str(error)}, status_code=status.HTTP_422_UNPROCESSABLE_CONTENT)
