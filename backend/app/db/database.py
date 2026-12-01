from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv

load_dotenv()

# Supabase Connection URL (Aap ko .env file mein dalni hogi)
SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./opticare_dev.db")

# SQLAlchemy compatibility for PostgreSQL
if SQLALCHEMY_DATABASE_URL.startswith("postgres://"):
    SQLALCHEMY_DATABASE_URL = SQLALCHEMY_DATABASE_URL.replace("postgres://", "postgresql+psycopg2://", 1)
elif SQLALCHEMY_DATABASE_URL.startswith("postgresql://") and "+psycopg2" not in SQLALCHEMY_DATABASE_URL:
    SQLALCHEMY_DATABASE_URL = SQLALCHEMY_DATABASE_URL.replace("postgresql://", "postgresql+psycopg2://", 1)

if SQLALCHEMY_DATABASE_URL.startswith("sqlite"):
    engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
else:
    engine = create_engine(SQLALCHEMY_DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    if SQLALCHEMY_DATABASE_URL.startswith("sqlite"):
        try:
            Base.metadata.create_all(bind=engine)
        except Exception as e:
            print(f"DB Init note: {e}")
        return

    from sqlalchemy import text
    commands = [
        "CREATE EXTENSION IF NOT EXISTS pgcrypto;",
        "ALTER TABLE profiles ADD COLUMN IF NOT EXISTS hospital_id UUID;",
        "ALTER TABLE profiles ADD COLUMN IF NOT EXISTS password_hash VARCHAR;",
        "ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone VARCHAR;",
        "ALTER TABLE profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;",
        "ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;",
        "ALTER TABLE profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;",
        "ALTER TABLE profiles ADD COLUMN IF NOT EXISTS age INTEGER;",
        "ALTER TABLE profiles ADD COLUMN IF NOT EXISTS department VARCHAR;",
        "ALTER TABLE profiles ADD COLUMN IF NOT EXISTS clinical_status VARCHAR;",
        "ALTER TABLE profiles ADD COLUMN IF NOT EXISTS bpm VARCHAR;",
        "ALTER TABLE profiles ADD COLUMN IF NOT EXISTS temp VARCHAR;",
        "ALTER TABLE profiles ADD COLUMN IF NOT EXISTS spo2 VARCHAR;",
        "ALTER TABLE profiles ADD COLUMN IF NOT EXISTS subscription_expiry VARCHAR;",
        """
        CREATE TABLE IF NOT EXISTS vitals_logs (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            patient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
            bpm VARCHAR,
            temp VARCHAR,
            spo2 VARCHAR,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        """,
        """
        CREATE TABLE IF NOT EXISTS activity_logs (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            patient_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
            actor_name VARCHAR NOT NULL,
            action VARCHAR NOT NULL,
            status VARCHAR DEFAULT 'info',
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        """,
        "ALTER TABLE emergency_alerts ADD COLUMN IF NOT EXISTS doctor_recommendation TEXT;",
    ]
    for cmd in commands:
        try:
            with engine.begin() as conn:
                conn.execute(text(cmd))
        except Exception as e:
            pass


try:
    init_db()
except Exception as e:
    print(f"Notice: Database initialization deferred until valid DATABASE_URL is connected: {e}")
