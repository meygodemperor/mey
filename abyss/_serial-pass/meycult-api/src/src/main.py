import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from src.routes import health, sync, heroes, debug, wager, resolution, store, redemption, amoe

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    logger.info("MeyCult API starting up")
    yield
    logger.info("MeyCult API shutting down")


app = FastAPI(title="MeyCult API", version="0.1.0", lifespan=lifespan)


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    import traceback
    tb = traceback.format_exc()
    logger.error("Unhandled exception: %s\n%s", exc, tb)
    from fastapi.responses import JSONResponse
    return JSONResponse(
        status_code=500,
        content={"detail": f"{type(exc).__name__}: {exc}\n{tb[:2000]}"},
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(sync.router)
app.include_router(heroes.router)
app.include_router(debug.router)
app.include_router(wager.router)
app.include_router(resolution.router)
app.include_router(store.router)
app.include_router(redemption.router)
app.include_router(redemption.fee_router)
app.include_router(amoe.router)
