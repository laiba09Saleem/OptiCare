import os
import httpx
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

def upload_to_supabase(file_data, file_name: str, bucket_name: str, content_type: str = "application/octet-stream") -> str:
    """
    Lightweight upload to Supabase Storage using Direct REST API.
    Does not require the 'supabase' python package.
    """
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise ValueError("SUPABASE_URL and SUPABASE_KEY must be set in .env")

    # Construct the upload URL
    # Format: {URL}/storage/v1/object/{bucket}/{filename}
    clean_url = SUPABASE_URL.rstrip('/')
    upload_url = f"{clean_url}/storage/v1/object/{bucket_name}/{file_name}"
    
    headers = {
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "apiKey": SUPABASE_KEY,
        "Content-Type": content_type
    }

    with httpx.Client() as client:
        response = client.post(upload_url, content=file_data, headers=headers)
        
        if response.status_code != 200:
            error_detail = response.text
            print(f"SUPABASE ERROR: {response.status_code} - {error_detail}")
            raise Exception(f"Supabase Upload Failed: {error_detail}")

    # Return the Public URL
    return f"{clean_url}/storage/v1/object/public/{bucket_name}/{file_name}"
