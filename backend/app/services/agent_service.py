import asyncio
from typing import List, Dict, Any
from datetime import datetime
from app.database import get_db
from bson import ObjectId
from app.services.ai_service import AIService

class AgentService:
    @classmethod
    async def log_agent_activity(cls, user_id: str, agent_name: str, action: str, message: str):
        """Helper to write agent execution logs to MongoDB."""
        db = get_db()
        log_entry = {
            "user_id": user_id,
            "agent_name": agent_name,
            "action": action,
            "message": message,
            "timestamp": datetime.utcnow()
        }
        await db.agent_logs.insert_one(log_entry)

    @classmethod
    async def run_mcp_workflow(cls, user_id: str, trigger_expense: Dict[str, Any]):
        """
        Coordinates the multi-agent workflow when an expense is added.
        Fires multiple agents in a cascading sequence:
        1. Notification Agent (checks limits)
        2. Expense Analysis Agent (calculates current totals)
        3. Prediction Agent (projects end-of-month totals)
        4. Saving Agent (recommends optimizations)
        5. Budget Planning Agent (suggests budget adjustments)
        """
        db = get_db()
        
        # Start the sequence
        # --- 1. Notification Agent ---
        category = trigger_expense.get("category", "Others")
        amount = trigger_expense.get("amount", 0.0)
        
        # Check current month budget for this category
        now = datetime.utcnow()
        current_month = now.strftime("%Y-%m")
        
        budget = await db.budgets.find_one({
            "user_id": user_id,
            "category": category,
            "month": current_month
        })
        
        if budget:
            limit = budget["limit_amount"]
            spent = budget["spent_amount"]
            percent = (spent / limit) * 100 if limit > 0 else 0
            
            await cls.log_agent_activity(
                user_id=user_id,
                agent_name="Notification Agent",
                action="BUDGET_CHECK",
                message=f"Checked budget for category '{category}'. Spent: ₹{spent:.2f} of limit ₹{limit:.2f} ({percent:.1f}%)."
            )
            
            if percent >= 100:
                msg = f"ALERT: You have exceeded 100% of your '{category}' budget! (Spent ₹{spent:.2f} of ₹{limit:.2f})"
                await db.notifications.insert_one({
                    "user_id": user_id,
                    "message": msg,
                    "type": "alert",
                    "read": False,
                    "created_at": datetime.utcnow()
                })
                await cls.log_agent_activity(
                    user_id=user_id,
                    agent_name="Notification Agent",
                    action="TRIGGER_ALERT",
                    message=f"Budget exceeded. Sent high-priority alert for '{category}'."
                )
            elif percent >= 80:
                msg = f"WARNING: You have used {percent:.1f}% of your '{category}' budget. (Spent ₹{spent:.2f} of ₹{limit:.2f})"
                await db.notifications.insert_one({
                    "user_id": user_id,
                    "message": msg,
                    "type": "warning",
                    "read": False,
                    "created_at": datetime.utcnow()
                })
                await cls.log_agent_activity(
                    user_id=user_id,
                    agent_name="Notification Agent",
                    action="TRIGGER_WARNING",
                    message=f"Budget usage warning. Sent moderate alert for '{category}'."
                )
        else:
            await cls.log_agent_activity(
                user_id=user_id,
                agent_name="Notification Agent",
                action="BUDGET_CHECK",
                message=f"No budget limit configured for category '{category}' for {current_month}."
            )

        # Allow small delay to simulate async coordination (gives great visual effect in UI)
        await asyncio.sleep(0.5)

        # --- 2. Expense Analysis Agent ---
        # Get all expenses for current month
        start_date = f"{current_month}-01"
        end_date = f"{current_month}-31"
        
        expenses_cursor = db.expenses.find({
            "user_id": user_id,
            "date": {"$gte": start_date, "$lte": end_date}
        })
        expenses = await expenses_cursor.to_list(length=1000)
        total_spent = sum(e["amount"] for e in expenses)
        
        category_spent = {}
        for e in expenses:
            cat = e["category"]
            category_spent[cat] = category_spent.get(cat, 0) + e["amount"]
            
        top_category = max(category_spent, key=category_spent.get) if category_spent else "None"
        top_cat_pct = (category_spent[top_category] / total_spent * 100) if total_spent > 0 else 0
        
        await cls.log_agent_activity(
            user_id=user_id,
            agent_name="Expense Analysis Agent",
            action="ANALYZE_TRENDS",
            message=f"Analyzed {len(expenses)} transactions. Total spent this month: ₹{total_spent:.2f}. "
                    f"Top category is '{top_category}' accounting for {top_cat_pct:.1f}% (₹{category_spent.get(top_category, 0):.2f})."
        )
        
        await asyncio.sleep(0.5)

        # --- 3. Prediction Agent ---
        # Project expenses for the month
        day_of_month = now.day
        days_in_month = 30  # Simplification
        
        daily_average = total_spent / day_of_month if day_of_month > 0 else 0
        projected_spend = daily_average * days_in_month
        
        user = await db.users.find_one({"_id": ObjectId(user_id)})
        income = user.get("monthly_income", 0.0) if user else 0.0
        
        risk_level = "low"
        risk_msg = "Current rate is well within income buffers."
        if projected_spend > income:
            risk_level = "critical"
            risk_msg = f"CRITICAL: Projected spend (₹{projected_spend:.2f}) exceeds total monthly income (₹{income:.2f})!"
        elif projected_spend > (income * 0.85):
            risk_level = "high"
            risk_msg = f"HIGH RISK: Projected spend (₹{projected_spend:.2f}) is approaching your total income limit."
            
        await cls.log_agent_activity(
            user_id=user_id,
            agent_name="Prediction Agent",
            action="PROJECT_SPEND",
            message=f"Daily spend rate: ₹{daily_average:.2f}/day. Projected end of month: ₹{projected_spend:.2f}. "
                    f"Risk Status: {risk_level.upper()}. Note: {risk_msg}"
        )
        
        if risk_level in ["critical", "high"]:
            await db.notifications.insert_one({
                "user_id": user_id,
                "message": f"Budget Risk Alert: Projected spend of ₹{projected_spend:.2f} exceeds standard parameters.",
                "type": "alert" if risk_level == "critical" else "warning",
                "read": False,
                "created_at": datetime.utcnow()
            })
            
        await asyncio.sleep(0.5)

        # --- 4. Saving Agent ---
        # Suggest cost reductions based on high spending
        savings_tips = []
        if top_category == "Food" and category_spent.get("Food", 0) > 3000:
            savings_tips.append("Reduce food deliveries (Zomato/Swiggy) by 2 orders/week to save approx ₹3,000/month.")
        elif top_category == "Shopping" and category_spent.get("Shopping", 0) > 4000:
            savings_tips.append("Implement a 48-hour cool-off rule for non-essential online purchases.")
        elif top_category == "Travel" and category_spent.get("Travel", 0) > 2000:
            savings_tips.append("Consider carpooling or public transport passes to cut commute costs by 25%.")
            
        # Default tip
        savings_tips.append(f"Ensure that at least 15% of your income (₹{income * 0.15:.2f}) is swept to savings immediately on receipt.")
        tip_msg = " Recommendations: " + " | ".join(savings_tips)
        
        await cls.log_agent_activity(
            user_id=user_id,
            agent_name="Saving Agent",
            action="RECOMMEND_SAVINGS",
            message=f"Analyzed saving opportunities for '{top_category}'.{tip_msg}"
        )
        
        await asyncio.sleep(0.5)

        # --- 5. Budget Planner Agent ---
        # Generate next month's proposed budget limits
        proposed_budgets = []
        if income > 0:
            # 50/30/20 standard baseline recommendation
            needs_limit = income * 0.50
            wants_limit = income * 0.30
            savings_limit = income * 0.20
            
            proposed_budgets.append(f"Needs (Rent/Bills): ₹{needs_limit:.0f}")
            proposed_budgets.append(f"Wants (Food/Shopping/Entertainment): ₹{wants_limit:.0f}")
            proposed_budgets.append(f"Savings: ₹{savings_limit:.0f}")
            
        plan_msg = "Recommended monthly split: " + ", ".join(proposed_budgets)
        await cls.log_agent_activity(
            user_id=user_id,
            agent_name="Budget Planner Agent",
            action="ALLOCATE_BUDGETS",
            message=f"Recalculated ideal limits based on income of ₹{income:.2f}. {plan_msg}"
        )
        
        # Add summary notification
        await db.notifications.insert_one({
            "user_id": user_id,
            "message": f"MCP workflow finished processing. 5 Agents completed execution checks.",
            "type": "info",
            "read": False,
            "created_at": datetime.utcnow()
        })
