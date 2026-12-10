# Lightweight Python base image (no PyTorch bloat — ~10x smaller & faster cold starts)
FROM python:3.10-slim

# System libraries required by OpenCV & ONNX Runtime
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python dependencies (includes RapidOCR ONNX models + Gemini Vision REST support)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend source
COPY . .

RUN mkdir -p data/card_images

EXPOSE 8080

CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8080}"]
