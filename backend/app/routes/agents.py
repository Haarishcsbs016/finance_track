from fastapi import APIRouter, Depends
from app.database import get_db
from app.routes.auth import get_current_user
from app.models import serialize_docs
from datetime import datetime

router = APIRouter(prefix="/agents", tags=["MCP Multi-Agent System"])

@router.get("/logs")
async def get_agent_logs(current_user: dict = Depends(get_current_user)):
    """Fetches MCP multi-agent execution logs for this user, sorted by date descending."""
    db = get_db()
    logs = await db.agent_logs.find({"user_id": current_user["id"]}).sort("timestamp", -1).to_list(length=100)
    return serialize_docs(logs)

@router.delete("/logs")
async def clear_agent_logs(current_user: dict = Depends(get_current_user)):
    """Clears the agent execution traces."""
    db = get_db()
    await db.agent_logs.delete_many({"user_id": current_user["id"]})
    return {"message": "Agent execution logs cleared successfully"}
