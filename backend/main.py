"""
Virtual Ward — FastAPI backend entrypoint

Run:
    pip install -r requirements.txt
    uvicorn main:app --reload --port 7860"""

from app import create_app

app = create_app()
