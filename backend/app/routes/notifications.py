from fastapi import APIRouter, Depends, HTTPException
from app.database import get_db
from app.routes.auth import get_current_user
from app.models import serialize_docs, serialize_doc
from bson import ObjectId
from datetime import datetime

router = APIRouter(prefix="/notifications", tags=["Notifications Alert System"])

@router.get("")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    """Fetches user notifications, ordered by creation date descending."""
    db = get_db()
    user_id = current_user["id"]
    
    notifications = await db.notifications.find({"user_id": user_id}).sort("created_at", -1).to_list(length=100)
    return serialize_docs(notifications)

@router.put("/{notification_id}/read")
async def mark_as_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    """Marks a specific notification as read."""
    db = get_db()
    user_id = current_user["id"]
    
    result = await db.notifications.update_one(
        {"_id": ObjectId(notification_id), "user_id": user_id},
        {"$set": {"read": True}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found.")
        
    return {"message": "Notification marked as read"}

@router.post("/mark-all-read")
async def mark_all_read(current_user: dict = Depends(get_current_user)):
    """Marks all notifications for this user as read."""
    db = get_db()
    user_id = current_user["id"]
    
    await db.notifications.update_many(
        {"user_id": user_id, "read": False},
        {"$set": {"read": True}}
    )
    return {"message": "All notifications marked as read"}

@router.delete("/{notification_id}")
async def delete_notification(notification_id: str, current_user: dict = Depends(get_current_user)):
    """Deletes a notification."""
    db = get_db()
    user_id = current_user["id"]
    
    result = await db.notifications.delete_one({"_id": ObjectId(notification_id), "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found.")
    return {"message": "Notification deleted successfully"}
