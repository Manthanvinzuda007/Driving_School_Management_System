from typing import Any

from fastapi import FastAPI, HTTPException, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class AppError(Exception):
    def __init__(self, code: str, message: str, status_code: int = status.HTTP_400_BAD_REQUEST):
        self.code = code
        self.message = message
        self.status_code = status_code
        super().__init__(message)


def ok_response(data: Any = None, status_code: int = status.HTTP_200_OK) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={"ok": True, "data": jsonable_encoder(data if data is not None else {})},
    )


def error_response(code: str, message: str, status_code: int) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={"ok": False, "error": {"code": code, "message": message}},
    )


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def handle_app_error(_request, exc: AppError) -> JSONResponse:
        return error_response(exc.code, exc.message, exc.status_code)

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(_request, exc: RequestValidationError) -> JSONResponse:
        first_err = exc.errors()[0] if exc.errors() else None
        msg = first_err.get("msg", "Invalid input.") if first_err else "Invalid input."
        loc = ".".join(str(x) for x in first_err.get("loc", []) if x != "body") if first_err else ""
        detail = f"{loc}: {msg}" if loc else msg
        return error_response("VALIDATION", detail, status.HTTP_422_UNPROCESSABLE_ENTITY)

    @app.exception_handler(HTTPException)
    async def handle_http_exception(_request, exc: HTTPException) -> JSONResponse:
        code_map = {
            401: "AUTH_REQUIRED",
            403: "FORBIDDEN",
            404: "NOT_FOUND",
            409: "CONFLICT",
            422: "VALIDATION",
            429: "RATE_LIMITED",
        }
        code = code_map.get(exc.status_code, "SERVER_ERROR")
        message = str(exc.detail) if exc.detail else "Request failed."
        return error_response(code, message, exc.status_code)

    @app.exception_handler(Exception)
    async def handle_unexpected_error(_request, _exc: Exception) -> JSONResponse:
        return error_response(
            "SERVER_ERROR",
            "An internal server error occurred.",
            status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
