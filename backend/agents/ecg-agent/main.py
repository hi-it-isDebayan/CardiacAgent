from fastapi import FastAPI
from api.routes import router as api_router
from config import PORT

app = FastAPI(
    title="ECG Agent",
    description="CardiacAgent — ECG analysis deep learning agent",
    version="1.0.0",
)

app.include_router(api_router)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=PORT, reload=True)
