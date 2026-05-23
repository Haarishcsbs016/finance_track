from fastapi import APIRouter, HTTPException, Depends, status, Query
from app.database import get_db
from app.routes.auth import get_current_user
from app.models import ExpenseCreate, ExpenseUpdate, ExpenseResponse, serialize_doc, serialize_docs
from app.services.ai_service import AIService
from app.services.agent_service import AgentService
from bson import ObjectId
from datetime import datetime
from typing import List, Optional
import asyncio

router = APIRouter(prefix="/expenses", tags=["Expenses"])

def auto_categorize_keywords(description: str) -> str:
    desc_lower = description.lower()
    rules = {
        "Food": ["restaurant", "mcdonald", "cafe", "pizza", "burger", "grocery", "swiggy", "zomato", "food", "dinner", "lunch", "breakfast", "starbucks", "supermarket", "subway", "kfc", "eats", "dining"],
        "Travel": ["uber", "ola", "taxi", "bus", "train", "flight", "metro", "petrol", "fuel", "auto", "ticket", "travel", "commute", "cab", "transport"],
        "Shopping": ["amazon", "flipkart", "zara", "h&m", "clothes", "shoes", "mall", "shop", "myntra", "purchase", "shopping", "store"],
        "Education": ["book", "course", "tuition", "school", "college", "fee", "udemy", "coursera", "stationery", "class", "tuition", "exam"],
        "Entertainment": ["netflix", "spotify", "movie", "cinema", "game", "concert", "bar", "club", "pub", "ticket", "play", "show", "gaming", "steam", "theater"],
        "Bills": ["rent", "electricity", "water", "gas", "internet", "wifi", "phone", "mobile", "recharge", "subscription", "bill", "invoice", "insurance"]
    }
    
    for category, keywords in rules.items():
        for keyword in keywords:
            if keyword in desc_lower:
                return category
    return "Others"

async def determine_category(description: str) -> str:
    # 1. Check keywords first (instant)
    cat = auto_categorize_keywords(description)
    if cat != "Others":
        return cat
        
    # 2. Check if AI keys are configured
    provider = AIService.get_api_provider()
    if provider != "mock":
        prompt = (
            f"Classify this expense description into exactly one of these categories: "
            f"Food, Travel, Shopping, Education, Entertainment, Bills, Others.\n"
            f"Respond ONLY with the category name (e.g. 'Food').\n\n"
            f"Description: {description}"
        )
        try:
            res = await AIService.generate_text(prompt, system_instruction="You are a personal finance classifier. Return only the single word category name.")
            cleaned = res.strip().title()
            valid = ["Food", "Travel", "Shopping", "Education", "Entertainment", "Bills", "Others"]
            if cleaned in valid:
                return cleaned
        except Exception as e:
            print(f"Error calling AI categorization fallback: {e}")
            
    return "Others"

async def update_budget_spent(user_id: str, category: str, date_str: str):
    """Calculates total spent in a category for a month and updates the budget record."""
    db = get_db()
    # Extract month YYYY-MM from date_str YYYY-MM-DD
    month = date_str[:7]
    
    start_date = f"{month}-01"
    end_date = f"{month}-31"
    
    expenses = await db.expenses.find({
        "user_id": user_id,
        "category": category,
        "date": {"$gte": start_date, "$lte": end_date}
    }).to_list(length=1000)
    
    total_spent = sum(e["amount"] for e in expenses)
    
    await db.budgets.update_one(
        {"user_id": user_id, "category": category, "month": month},
        {"$set": {"spent_amount": total_spent}},
        upsert=False
    )

@router.post("", response_model=ExpenseResponse)
async def create_expense(expense_in: ExpenseCreate, current_user: dict = Depends(get_current_user)):
    db = get_db()
    user_id = current_user["id"]
    
    # Run auto-categorization if category not provided
    category = expense_in.category
    if not category:
        category = await determine_category(expense_in.description)
        
    new_expense = {
        "user_id": user_id,
        "amount": expense_in.amount,
        "description": expense_in.description,
        "category": category,
        "date": expense_in.date,
        "created_at": datetime.utcnow()
    }
    
    result = await db.expenses.insert_one(new_expense)
    expense_id = str(result.inserted_id)
    new_expense["id"] = expense_id
    
    # 1. Update budget spent totals
    await update_budget_spent(user_id, category, expense_in.date)
    
    # 2. Trigger the MCP Multi-Agent workflow in the background (no blocking)
    asyncio.create_task(AgentService.run_mcp_workflow(user_id, new_expense))
    
    return serialize_doc(new_expense)

@router.get("", response_model=List[ExpenseResponse])
async def get_expenses(
    category: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    db = get_db()
    user_id = current_user["id"]
    
    query = {"user_id": user_id}
    if category:
        query["category"] = category
        
    date_query = {}
    if start_date:
        date_query["$gte"] = start_date
    if end_date:
        date_query["$lte"] = end_date
        
    if date_query:
        query["date"] = date_query
        
    expenses = await db.expenses.find(query).sort("date", -1).to_list(length=1000)
    return serialize_docs(expenses)

@router.get("/{expense_id}", response_model=ExpenseResponse)
async def get_expense(expense_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    expense = await db.expenses.find_one({"_id": ObjectId(expense_id), "user_id": current_user["id"]})
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found.")
    return serialize_doc(expense)

@router.put("/{expense_id}", response_model=ExpenseResponse)
async def update_expense(expense_id: str, expense_in: ExpenseUpdate, current_user: dict = Depends(get_current_user)):
    db = get_db()
    user_id = current_user["id"]
    
    # Check if exists
    old_expense = await db.expenses.find_one({"_id": ObjectId(expense_id), "user_id": user_id})
    if not old_expense:
        raise HTTPException(status_code=404, detail="Expense not found.")
        
    update_data = {}
    if expense_in.amount is not None:
        update_data["amount"] = expense_in.amount
    if expense_in.description is not None:
        update_data["description"] = expense_in.description
    if expense_in.category is not None:
        update_data["category"] = expense_in.category
    if expense_in.date is not None:
        update_data["date"] = expense_in.date
        
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update.")
        
    await db.expenses.update_one({"_id": ObjectId(expense_id)}, {"$set": update_data})
    
    # Fetch updated expense
    updated_expense = await db.expenses.find_one({"_id": ObjectId(expense_id)})
    
    # Update budgets for BOTH old and new categories/months if they changed
    await update_budget_spent(user_id, old_expense["category"], old_expense["date"])
    if (old_expense["category"] != updated_expense["category"] or 
        old_expense["date"][:7] != updated_expense["date"][:7] or
        old_expense["amount"] != updated_expense["amount"]):
        await update_budget_spent(user_id, updated_expense["category"], updated_expense["date"])
        
    # Re-run MCP sequence
    asyncio.create_task(AgentService.run_mcp_workflow(user_id, updated_expense))
    
    return serialize_doc(updated_expense)

@router.delete("/{expense_id}")
async def delete_expense(expense_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    user_id = current_user["id"]
    
    # Check if exists
    expense = await db.expenses.find_one({"_id": ObjectId(expense_id), "user_id": user_id})
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found.")
        
    await db.expenses.delete_one({"_id": ObjectId(expense_id)})
    
    # Update budget totals
    await update_budget_spent(user_id, expense["category"], expense["date"])
    
    # Trigger multi-agent logs update
    simulated_trigger = expense.copy()
    simulated_trigger["amount"] = 0.0 # triggers recount
    asyncio.create_task(AgentService.run_mcp_workflow(user_id, simulated_trigger))
    
    return {"message": "Expense deleted successfully"}
