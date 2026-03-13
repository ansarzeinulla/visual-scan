from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from backend.routes import ai
import uvicorn
import os

app = FastAPI(title="Visual Scan API")

# Include AI routes
app.include_router(ai.router)

# Mount frontend static files
# Assuming the script is run from the project root
frontend_path = os.path.join(os.getcwd(), "frontend")
if os.path.exists(frontend_path):
    app.mount("/", StaticFiles(directory=frontend_path, html=True), name="frontend")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=3000)
