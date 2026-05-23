import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.config import settings
from app.database import Database
from app.routes import auth, expenses, budgets, rag, chatbot, notifications, agents

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup actions
    await Database.connect_db()
    yield
    # Shutdown actions
    await Database.close_db()

app = FastAPI(
    title="AI Expense Tracker & Budget Helper API",
    description="Intelligent Personal Finance management system API with RAG and MCP multi-agent flows",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API routes registration
app.include_router(auth.router, prefix="/api")
app.include_router(expenses.router, prefix="/api")
app.include_router(budgets.router, prefix="/api")
app.include_router(rag.router, prefix="/api")
app.include_router(chatbot.router, prefix="/api")
app.include_router(notifications.router, prefix="/api")
app.include_router(agents.router, prefix="/api")

@app.get("/")
def read_root():
    return {
        "status": "online",
        "app": "AI Expense Tracker & Budget Helper",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.PORT, reload=True)
