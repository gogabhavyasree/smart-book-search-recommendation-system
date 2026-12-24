import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routes import auth, books, chat, dashboard, live_users, reading_list, recommendations, shelf_finder
from app.services.live_users_manager import live_users_manager


async def _presence_cleanup_loop():
    while True:
        await asyncio.sleep(10)
        try:
            await live_users_manager.cleanup_expired_sessions()
        except Exception:
            pass


@asynccontextmanager
async def lifespan(_app: FastAPI):
    live_users_manager.clear_all_sessions_sync()
    cleanup_task = asyncio.create_task(_presence_cleanup_loop())
    try:
        yield
    finally:
        cleanup_task.cancel()
        try:
            await cleanup_task
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title="Smart Book Search & Recommendation System API",
    description="Phase 1 + Phase 2 RESTful & WebSocket Backend for the University Smart Library Platform.",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(books.router)
app.include_router(shelf_finder.router)
app.include_router(recommendations.router)
app.include_router(reading_list.router)
app.include_router(dashboard.router)
app.include_router(chat.router)
app.include_router(live_users.router)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "phase": "Phase 2", "service": "smart-library-api"}
