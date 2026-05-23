from fastapi import APIRouter, HTTPException, Depends, status
from app.database import get_db
from app.routes.auth import get_current_user
from app.models import ChatQuery, ChatResponse, serialize_docs
from app.services.rag_service import RAGService
from app.services.ai_service import AIService
from bson import ObjectId
from datetime import datetime
from typing import List

router = APIRouter(prefix="/chatbot", tags=["AI Chatbot Advisor"])

@router.post("/query", response_model=ChatResponse)
async def query_chatbot(query_in: ChatQuery, current_user: dict = Depends(get_current_user)):
    db = get_db()
    user_id = current_user["id"]
    user_message = query_in.message
    
    # 1. Retrieve RAG vector chunks
    retrieved_chunks = []
    try:
        retrieved_chunks = await RAGService.retrieve_relevant_chunks(user_message, limit=3)
    except Exception as e:
        print(f"RAG retrieval error: {e}")
        
    # 2. Gather user's personal financial context
    now = datetime.utcnow()
    current_month = now.strftime("%Y-%m")
    
    # Fetch income
    income = current_user.get("monthly_income", 0.0)
    
    # Fetch expenses for current month
    start_date = f"{current_month}-01"
    end_date = f"{current_month}-31"
    expenses = await db.expenses.find({
        "user_id": user_id,
        "date": {"$gte": start_date, "$lte": end_date}
    }).to_list(length=1000)
    total_spent = sum(e["amount"] for e in expenses)
    
    # Fetch budget configurations
    budgets = await db.budgets.find({
        "user_id": user_id,
        "month": current_month
    }).to_list(length=100)
    
    budget_details = []
    for b in budgets:
        pct = (b["spent_amount"] / b["limit_amount"] * 100) if b["limit_amount"] > 0 else 0
        budget_details.append(
            f"- {b['category']}: limit ₹{b['limit_amount']:.0f}, spent ₹{b['spent_amount']:.0f} ({pct:.1f}% used)"
        )
        
    budget_summary_str = "\n".join(budget_details) if budget_details else "No budget limits set yet."
    
    # 3. Assemble prompt with instructions
    context_text = ""
    if retrieved_chunks:
        context_parts = []
        for idx, chunk in enumerate(retrieved_chunks):
            context_parts.append(
                f"[Source Document: {chunk['document_title']} (Confidence: {chunk['score']:.2f})]\n{chunk['text']}"
            )
        context_text = "\n\n".join(context_parts)
        
    system_instruction = (
        "You are an intelligent, friendly personal finance assistant and mentor. Your goal is to help users manage their money, "
        "understand their spending behavior, suggest saving strategies, and build positive budgeting habits.\n\n"
        "Here is the user's current financial profile:\n"
        f"- User Name: {current_user['name']}\n"
        f"- Monthly Income: ₹{income:.2f}\n"
        f"- Spent this Month: ₹{total_spent:.2f}\n"
        f"- Active Budgets (Current Month):\n{budget_summary_str}\n\n"
    )
    
    if context_text:
        system_instruction += (
            "You have retrieved the following verified financial knowledge articles. "
            "Use this information to ground your recommendations and give trustworthy advice:\n"
            f"--- RAG CONTEXT ---\n{context_text}\n--------------------\n\n"
        )
    else:
        system_instruction += "No reference financial documents were retrieved. Give advice based on standard financial planning practices.\n\n"

    system_instruction += (
        "If the user asks questions that relate to their spending, look at their profile above and provide calculations or comments. "
        "Maintain a helpful, encouraging tone. When displaying monetary amounts, format them with the Rupee symbol (₹)."
    )
    
    # 4. format chat history
    prompt = ""
    for hist in query_in.history[-6:]: # Keep last 6 exchanges to avoid token overload
        prompt += f"{hist['role'].upper()}: {hist['content']}\n"
    prompt += f"USER: {user_message}\nASSISTANT:"
    
    # 5. Call AI generation
    ai_response = await AIService.generate_text(prompt, system_instruction=system_instruction)
    
    # 6. Save messages to chat log database
    await db.chat_history.insert_one({
        "user_id": user_id,
        "role": "user",
        "content": user_message,
        "timestamp": datetime.utcnow()
    })
    await db.chat_history.insert_one({
        "user_id": user_id,
        "role": "assistant",
        "content": ai_response,
        "timestamp": datetime.utcnow()
    })
    
    # Prepare clean sources lists for frontend rendering
    sources_out = []
    for chunk in retrieved_chunks:
        sources_out.append({
            "title": chunk["document_title"],
            "text": chunk["text"][:300] + "...", # snippet
            "score": chunk["score"]
        })
        
    return {
        "response": ai_response,
        "sources": sources_out
    }

@router.get("/history", response_model=List[dict])
async def get_chat_history(current_user: dict = Depends(get_current_user)):
    """Fetches the conversation log history for this user."""
    db = get_db()
    logs = await db.chat_history.find({"user_id": current_user["id"]}).sort("timestamp", 1).to_list(length=100)
    
    formatted = []
    for log in logs:
        formatted.append({
            "role": log["role"],
            "content": log["content"],
            "timestamp": log["timestamp"].isoformat()
        })
    return formatted

@router.delete("/history")
async def clear_chat_history(current_user: dict = Depends(get_current_user)):
    """Resets conversation logs for a clean slate."""
    db = get_db()
    await db.chat_history.delete_many({"user_id": current_user["id"]})
    return {"message": "Chat history cleared successfully"}
