import io
import os
import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from transformers import pipeline
import torch
from PIL import Image
import numpy as np
import cv2

# Global model state
emotion_classifier = None
MODEL_NAME = "dima806/facial_emotions_image_detection"
device = 0 if torch.cuda.is_available() else -1

# Load Haar Cascade for face detection
face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')

async def load_model():
    global emotion_classifier
    print(f"Loading model: {MODEL_NAME} on device {'CUDA' if device == 0 else 'CPU'}...")
    try:
        # Run potentially blocking pipeline creation in a separate thread
        loop = asyncio.get_event_loop()
        # Initializing pipeline. We catch warnings if needed, but standard print is fine.
        emotion_classifier = await loop.run_in_executor(None, lambda: pipeline("image-classification", model=MODEL_NAME, device=device))
        print("Model loaded successfully.")
    except Exception as e:
        print(f"Failed to load model: {e}")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Start loading the model in the background
    asyncio.create_task(load_model())
    yield
    # Shutdown: Clean up if necessary (not needed here)

app = FastAPI(title="EmoVision API", version="1.0.0", lifespan=lifespan)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For development; restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    status = "running"
    if emotion_classifier is None:
        status = "loading_model"
    return {"message": "Welcome to EmoVision API", "status": status}

@app.post("/predict/image")
async def predict_image(file: UploadFile = File(...)):
    global emotion_classifier
    
    if emotion_classifier is None:
        raise HTTPException(status_code=503, detail="Model is still loading. Please try again shortly.")

    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File provided is not an image.")
    
    try:
        # Read image
        image_bytes = await file.read()
        nparr = np.frombuffer(image_bytes, np.uint8)
        image_np = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        # Detect faces
        gray = cv2.cvtColor(image_np, cv2.COLOR_BGR2GRAY)
        faces = face_cascade.detectMultiScale(gray, 1.3, 5)
        
        results = []
        
        for (x, y, w, h) in faces:
            # Crop face
            face_roi = image_np[y:y+h, x:x+w]
            face_pil = Image.fromarray(cv2.cvtColor(face_roi, cv2.COLOR_BGR2RGB))
            
            # Predict using pipeline
            if emotion_classifier:
                predictions = emotion_classifier(face_pil)
                
                # Get top prediction
                top_prediction = max(predictions, key=lambda x: x['score'])
                
                emotion_label = top_prediction['label']
                
                results.append({
                    "top_emotion": emotion_label,
                    "confidence": float(top_prediction['score']),
                    "bbox": [int(x), int(y), int(w), int(h)]
                })
            
        return {"results": results, "face_count": len(results)}
            
    except Exception as e:
        print(f"Error: {e}")
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")

@app.post("/predict/stream")
async def predict_stream(file: UploadFile = File(...)):
    return await predict_image(file)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
