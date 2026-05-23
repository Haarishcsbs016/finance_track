from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from datetime import datetime, timedelta
from typing import Optional
import bcrypt
from app.config import settings
from app.database import get_db
from app.models import UserRegister, UserLogin, UserProfileUpdate, TokenResponse, serialize_doc
from bson import ObjectId

router = APIRouter(prefix="/auth", tags=["Authentication"])
security = HTTPBearer()

def hash_password(password: str) -> str:
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(pwd_bytes, salt)
    return hashed.decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(
            plain_password.encode('utf-8'),
            hashed_password.encode('utf-8')
        )
    except Exception:
        return False

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    token = credentials.credentials
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
        
    db = get_db()
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if user is None:
        raise credentials_exception
    return serialize_doc(user)

@router.post("/register", response_model=TokenResponse)
async def register(user_in: UserRegister):
    db = get_db()
    
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_in.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email is already registered."
        )
        
    # Create new user
    new_user = {
        "email": user_in.email,
        "name": user_in.name,
        "hashed_password": hash_password(user_in.password),
        "monthly_income": user_in.monthly_income,
        "financial_goals": [],
        "created_at": datetime.utcnow()
    }
    
    result = await db.users.insert_one(new_user)
    user_id = str(result.inserted_id)
    new_user["id"] = user_id
    
    # Generate token
    access_token = create_access_token(data={"sub": user_id})
    
    # Generate initial notification
    await db.notifications.insert_one({
        "user_id": user_id,
        "message": f"Welcome {user_in.name}! Get started by configuring your monthly budgets.",
        "type": "info",
        "read": False,
        "created_at": datetime.utcnow()
    })
    
    # Prepare response user data (exclude password)
    user_data = new_user.copy()
    del user_data["hashed_password"]
    if "_id" in user_data:
        del user_data["_id"]
    user_data["created_at"] = user_data["created_at"].isoformat()
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_data
    }

@router.post("/login", response_model=TokenResponse)
async def login(credentials_in: UserLogin):
    db = get_db()
    
    # Find user
    user = await db.users.find_one({"email": credentials_in.email})
    if not user or not verify_password(credentials_in.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password."
        )
        
    user_id = str(user["_id"])
    access_token = create_access_token(data={"sub": user_id})
    
    # Prepare response user data
    user_data = serialize_doc(user)
    del user_data["hashed_password"]
    user_data["created_at"] = user_data["created_at"].isoformat()
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_data
    }

@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    user_data = current_user.copy()
    if "hashed_password" in user_data:
        del user_data["hashed_password"]
    return user_data

@router.put("/profile")
async def update_profile(profile_in: UserProfileUpdate, current_user: dict = Depends(get_current_user)):
    db = get_db()
    user_id = ObjectId(current_user["id"])
    
    update_data = {}
    if profile_in.name is not None:
        update_data["name"] = profile_in.name
    if profile_in.monthly_income is not None:
        update_data["monthly_income"] = profile_in.monthly_income
    if profile_in.financial_goals is not None:
        update_data["financial_goals"] = profile_in.financial_goals
        
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields provided for update.")
        
    await db.users.update_one({"_id": user_id}, {"$set": update_data})
    
    updated_user = await db.users.find_one({"_id": user_id})
    user_data = serialize_doc(updated_user)
    del user_data["hashed_password"]
    return user_data
