from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

# Helper to serialize MongoDB object
def serialize_doc(doc: Dict[str, Any]) -> Dict[str, Any]:
    if not doc:
        return doc
    serialized = doc.copy()
    if "_id" in serialized:
        serialized["id"] = str(serialized["_id"])
        del serialized["_id"]
    return serialized

def serialize_docs(docs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    return [serialize_doc(doc) for doc in docs]

# --- USER SCHEMAS ---
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    monthly_income: float = 0.0

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: Dict[str, Any]

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    monthly_income: float
    financial_goals: List[str]
    created_at: datetime

class UserProfileUpdate(BaseModel):
    name: Optional[str] = None
    monthly_income: Optional[float] = None
    financial_goals: Optional[List[str]] = None

# --- EXPENSE SCHEMAS ---
class ExpenseCreate(BaseModel):
    amount: float
    description: str
    category: Optional[str] = None  # If None, AI will auto-categorize
    date: str  # Format: YYYY-MM-DD

class ExpenseUpdate(BaseModel):
    amount: Optional[float] = None
    description: Optional[str] = None
    category: Optional[str] = None
    date: Optional[str] = None

class ExpenseResponse(BaseModel):
    id: str
    user_id: str
    amount: float
    description: str
    category: str
    date: str
    created_at: datetime

# --- BUDGET SCHEMAS ---
class BudgetCreate(BaseModel):
    category: str
    limit_amount: float
    month: str  # Format: YYYY-MM

class BudgetUpdate(BaseModel):
    limit_amount: float

class BudgetResponse(BaseModel):
    id: str
    user_id: str
    category: str
    limit_amount: float
    spent_amount: float
    month: str

class BudgetRecommendTemplate(BaseModel):
    income: float
    template_type: str  # e.g., "50/30/20", "student", "savings-focused"

# --- NOTIFICATION SCHEMAS ---
class NotificationResponse(BaseModel):
    id: str
    user_id: str
    message: str
    type: str  # 'info', 'warning', 'alert'
    read: bool
    created_at: datetime

# --- RAG SCHEMAS ---
class RAGChunkResponse(BaseModel):
    document_id: str
    text: str
    score: Optional[float] = None

class RAGDocumentResponse(BaseModel):
    id: str
    title: str
    chunk_count: int
    created_at: datetime

# --- CHAT SCHEMAS ---
class ChatMessageModel(BaseModel):
    role: str  # 'user', 'assistant'
    content: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class ChatQuery(BaseModel):
    message: str
    history: List[Dict[str, str]] = []  # List of {"role": "user"|"assistant", "content": ""}

class ChatResponse(BaseModel):
    response: str
    sources: List[Dict[str, Any]] = []  # Document chunks retrieved

# --- MCP MULTI-AGENT SCHEMAS ---
class AgentLog(BaseModel):
    agent_name: str
    action: str
    message: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
