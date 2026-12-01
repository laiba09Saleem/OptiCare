import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from ..routes import auth, patients, reports, profile, schedule, debug, patient_portal, nurse, admin


def create_app() -> FastAPI:
    app = FastAPI(title="OptiCare Hospital Platform API")

    # Live Vercel frontend + local dev origins
    allow_origins = [
        "https://opti-care-qwzc.vercel.app",
        "http://localhost:5173",
        "http://localhost:8080",
        "http://localhost:3000",
    ]
    extra_origin = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
    if extra_origin and extra_origin not in allow_origins:
        allow_origins.append(extra_origin)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=allow_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/")
    @app.get("/health")
    def health_check():
        return {"status": "healthy", "service": "OptiCare Backend API"}

    app.include_router(auth.router, prefix="/auth", tags=["auth"])
    app.include_router(patients.router, prefix="/patients", tags=["patients"])
    app.include_router(patient_portal.router, tags=["patient_portal"])
    app.include_router(nurse.router, tags=["nurse"])
    app.include_router(admin.router, tags=["admin"])
    app.include_router(reports.router, tags=["reports"])
    app.include_router(profile.router, tags=["profile"])
    app.include_router(schedule.router, tags=["schedule"])
    app.include_router(debug.router, tags=["debug"])

    return app
