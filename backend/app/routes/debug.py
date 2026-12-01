from fastapi import APIRouter, Depends
from ..db.database import engine
from ..db.models import Profile
from ..core.deps import require_roles

router = APIRouter()

@router.get("/debug/db-info")
def get_db_info(_admin: Profile = Depends(require_roles("admin"))):
    """Return live DB host and database name for admin deployment verification."""
    return {
        "drivername": engine.url.drivername,
        "host": engine.url.host,
        "port": engine.url.port,
        "database": engine.url.database,
        "username": engine.url.username,
    }
