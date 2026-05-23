from fastapi import APIRouter, HTTPException, Depends, status
from app.database import get_db
from app.routes.auth import get_current_user
from app.models import BudgetCreate, BudgetUpdate, BudgetResponse, BudgetRecommendTemplate, serialize_doc, serialize_docs
from bson import ObjectId
from datetime import datetime
from typing import List

router = APIRouter(prefix="/budgets", tags=["Budgets"])

@router.post("", response_model=BudgetResponse)
async def create_or_update_budget(budget_in: BudgetCreate, current_user: dict = Depends(get_current_user)):
    db = get_db()
    user_id = current_user["id"]
    
    # Calculate current spent amount in database for this category & month
    start_date = f"{budget_in.month}-01"
    end_date = f"{budget_in.month}-31"
    expenses = await db.expenses.find({
        "user_id": user_id,
        "category": budget_in.category,
        "date": {"$gte": start_date, "$lte": end_date}
    }).to_list(length=1000)
    spent_amount = sum(e["amount"] for e in expenses)
    
    # Check if budget already exists
    existing = await db.budgets.find_one({
        "user_id": user_id,
        "category": budget_in.category,
        "month": budget_in.month
    })
    
    if existing:
        await db.budgets.update_one(
            {"_id": existing["_id"]},
            {"$set": {"limit_amount": budget_in.limit_amount, "spent_amount": spent_amount}}
        )
        updated = await db.budgets.find_one({"_id": existing["_id"]})
        return serialize_doc(updated)
    else:
        new_budget = {
            "user_id": user_id,
            "category": budget_in.category,
            "limit_amount": budget_in.limit_amount,
            "spent_amount": spent_amount,
            "month": budget_in.month
        }
        result = await db.budgets.insert_one(new_budget)
        new_budget["id"] = str(result.inserted_id)
        return serialize_doc(new_budget)

@router.get("", response_model=List[BudgetResponse])
async def get_budgets(month: str = None, current_user: dict = Depends(get_current_user)):
    db = get_db()
    user_id = current_user["id"]
    
    if not month:
        month = datetime.utcnow().strftime("%Y-%m")
        
    query = {"user_id": user_id, "month": month}
    budgets = await db.budgets.find(query).to_list(length=100)
    
    # If no budgets set, return empty list (let frontend recommend templates)
    return serialize_docs(budgets)

@router.post("/recommend", response_model=List[dict])
async def recommend_budget(template_in: BudgetRecommendTemplate, current_user: dict = Depends(get_current_user)):
    """Recommends budget breakdowns based on income and template selected."""
    income = template_in.income
    if income <= 0:
        income = current_user.get("monthly_income", 10000.0)
        
    template = template_in.template_type.lower()
    
    # Templates mapping
    if template == "student":
        allocations = {
            "Food": 0.20,         # 20%
            "Travel": 0.10,       # 10%
            "Shopping": 0.10,     # 10%
            "Education": 0.20,    # 20%
            "Entertainment": 0.15, # 15%
            "Bills": 0.10,        # 10% (Cell phone, hostel minor, utilities)
            "Others": 0.15        # 15% (or savings)
        }
    elif template == "50/30/20":
        # 50 Needs (Bills + Food), 30 Wants (Shopping, Ent, Travel), 20 Savings (Others/Unallocated)
        allocations = {
            "Bills": 0.35,
            "Food": 0.15,
            "Shopping": 0.10,
            "Entertainment": 0.10,
            "Travel": 0.10,
            "Education": 0.05,
            "Others": 0.15
        }
    elif template == "savings-focused":
        allocations = {
            "Bills": 0.30,
            "Food": 0.15,
            "Shopping": 0.05,
            "Entertainment": 0.05,
            "Travel": 0.05,
            "Education": 0.10,
            "Others": 0.30  # High savings / buffer
        }
    else:
        # Default even split
        allocations = {
            "Food": 0.15,
            "Travel": 0.15,
            "Shopping": 0.15,
            "Education": 0.15,
            "Entertainment": 0.15,
            "Bills": 0.15,
            "Others": 0.10
        }
        
    recommendations = []
    for category, pct in allocations.items():
        limit_amount = income * pct
        recommendations.append({
            "category": category,
            "limit_amount": round(limit_amount, -2), # round to nearest hundred
            "percentage": pct * 100
        })
        
    return recommendations

@router.delete("/{budget_id}")
async def delete_budget(budget_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    user_id = current_user["id"]
    
    result = await db.budgets.delete_one({"_id": ObjectId(budget_id), "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Budget not found.")
    return {"message": "Budget deleted successfully"}
