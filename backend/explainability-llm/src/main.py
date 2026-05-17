from datetime import datetime, timezone
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from src.api.routes import router

load_dotenv()

app = FastAPI(title='Explainability LLM')

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_methods=['*'],
    allow_headers=['*'],
)

app.include_router(router)

@app.get('/health')
async def health():
    return {'status': 'ok', 'service': 'explainability-llm', 'timestamp': datetime.now(timezone.utc).isoformat()}

if __name__ == '__main__':
    import uvicorn
    from config import PORT
    uvicorn.run('src.main:app', host='0.0.0.0', port=PORT, reload=True)