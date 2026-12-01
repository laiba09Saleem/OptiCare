# Use an official lightweight Python image
FROM python:3.10-slim

# Set environment variables
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PORT=7860

# Set working directory inside the container
WORKDIR /app

# Install system dependencies (needed for PostgreSQL and compiling Python packages)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements file first to leverage Docker cache
COPY requirements.txt .

# Install dependencies
# Note: We also explicitly install sqlalchemy, psycopg2-binary, and python-dotenv
# to guarantee that the database connection works perfectly out of the box.
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt && \
    pip install --no-cache-dir sqlalchemy psycopg2-binary python-dotenv

# Copy the rest of the application code
COPY . .

# Create a non-privileged user and group for security (required by Hugging Face Spaces)
RUN groupadd -g 1000 appuser && \
    useradd -r -u 1000 -g appuser appuser && \
    chown -R appuser:appuser /app

# Switch to the non-privileged user
USER appuser

# Expose the API port (Default FastAPI port is 8000, Hugging Face uses 7860)
EXPOSE 7860
# Run the FastAPI app using uvicorn.
# We bind it to 0.0.0.0 and read the port dynamically from the environment variable PORT.
# This makes it compatible with both Hugging Face Spaces (which uses port 7860) and Render/Railway (which use dynamic ports).
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT}"]
