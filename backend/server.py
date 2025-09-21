from fastapi import FastAPI, APIRouter, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, date
import hashlib
import secrets
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI(title="ControlAgro API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Pydantic Models
class Company(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    admin_email: str
    admin_password: str
    active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)

class CompanyCreate(BaseModel):
    name: str
    admin_email: str
    admin_password: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    name: str
    surname: str
    dni: str
    qr_code: str = Field(default_factory=lambda: str(uuid.uuid4()))
    active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserCreate(BaseModel):
    company_id: str
    name: str
    surname: str
    dni: str

class TimeEntry(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    user_id: str
    type: str  # 'entry' or 'exit'
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    date: str = Field(default_factory=lambda: datetime.now().strftime("%Y-%m-%d"))

class TimeEntryCreate(BaseModel):
    company_id: str
    user_id: str
    type: str

class Break(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    user_id: str
    start_time: datetime
    end_time: datetime
    date: str
    created_by: str

class BreakCreate(BaseModel):
    company_id: str
    user_id: str
    start_time: datetime
    end_time: datetime
    created_by: str

class LoginRequest(BaseModel):
    email: str
    password: str

class Settings(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    work_hours_alert: int = 8
    monthly_days_alert: int = 23

# Authentication endpoints
@api_router.post("/login")
async def login(login_request: LoginRequest):
    # Check if admin exists
    company = await db.companies.find_one({
        "admin_email": login_request.email,
        "admin_password": login_request.password,
        "active": True
    })
    
    if not company:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )
    
    return {
        "success": True,
        "company_id": company["id"],
        "company_name": company["name"],
        "admin_email": company["admin_email"]
    }

# Company management (superadmin)
@api_router.post("/companies", response_model=Company)
async def create_company(company_data: CompanyCreate):
    company_dict = company_data.dict()
    company = Company(**company_dict)
    
    # Check if email already exists
    existing = await db.companies.find_one({"admin_email": company.admin_email})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already exists"
        )
    
    await db.companies.insert_one(company.dict())
    return company

@api_router.get("/companies", response_model=List[Company])
async def get_companies():
    companies = await db.companies.find({"active": True}).to_list(1000)
    return [Company(**company) for company in companies]

# User management
@api_router.post("/users", response_model=User)
async def create_user(user_data: UserCreate):
    user_dict = user_data.dict()
    user = User(**user_dict)
    
    # Check if DNI already exists in company
    existing = await db.users.find_one({
        "company_id": user.company_id,
        "dni": user.dni,
        "active": True
    })
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="DNI already exists in this company"
        )
    
    await db.users.insert_one(user.dict())
    return user

@api_router.get("/users/{company_id}", response_model=List[User])
async def get_users(company_id: str):
    users = await db.users.find({
        "company_id": company_id,
        "active": True
    }).to_list(1000)
    return [User(**user) for user in users]

@api_router.put("/users/{user_id}", response_model=User)
async def update_user(user_id: str, user_data: dict):
    await db.users.update_one(
        {"id": user_id},
        {"$set": user_data}
    )
    updated_user = await db.users.find_one({"id": user_id})
    return User(**updated_user)

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str):
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"active": False}}
    )
    return {"success": True}

# QR Code validation
@api_router.get("/users/qr/{qr_code}")
async def get_user_by_qr(qr_code: str):
    user = await db.users.find_one({
        "qr_code": qr_code,
        "active": True
    })
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid QR code"
        )
    return User(**user)

# Time entry management
@api_router.post("/time-entries", response_model=TimeEntry)
async def create_time_entry(entry_data: TimeEntryCreate):
    entry_dict = entry_data.dict()
    time_entry = TimeEntry(**entry_dict)
    
    await db.time_entries.insert_one(time_entry.dict())
    return time_entry

@api_router.get("/time-entries/{company_id}")
async def get_time_entries(company_id: str, date: Optional[str] = None):
    query = {"company_id": company_id}
    if date:
        query["date"] = date
    
    entries = await db.time_entries.find(query).sort("timestamp", -1).to_list(1000)
    return [TimeEntry(**entry) for entry in entries]

@api_router.get("/time-entries/{company_id}/today")
async def get_today_entries(company_id: str):
    today = datetime.now().strftime("%Y-%m-%d")
    entries = await db.time_entries.find({
        "company_id": company_id,
        "date": today
    }).sort("timestamp", -1).to_list(1000)
    return [TimeEntry(**entry) for entry in entries]

@api_router.delete("/time-entries/{entry_id}")
async def delete_time_entry(entry_id: str):
    await db.time_entries.delete_one({"id": entry_id})
    return {"success": True}

# Break management
@api_router.post("/breaks", response_model=Break)
async def create_break(break_data: BreakCreate):
    break_dict = break_data.dict()
    break_dict["date"] = break_data.start_time.strftime("%Y-%m-%d")
    break_obj = Break(**break_dict)
    
    await db.breaks.insert_one(break_obj.dict())
    return break_obj

@api_router.get("/breaks/{company_id}")
async def get_breaks(company_id: str, date: Optional[str] = None):
    query = {"company_id": company_id}
    if date:
        query["date"] = date
    
    breaks = await db.breaks.find(query).to_list(1000)
    return [Break(**break_item) for break_item in breaks]

# Settings management
@api_router.post("/settings", response_model=Settings)
async def create_or_update_settings(settings_data: dict):
    company_id = settings_data["company_id"]
    
    existing = await db.settings.find_one({"company_id": company_id})
    if existing:
        await db.settings.update_one(
            {"company_id": company_id},
            {"$set": settings_data}
        )
        updated = await db.settings.find_one({"company_id": company_id})
        return Settings(**updated)
    else:
        settings = Settings(**settings_data)
        await db.settings.insert_one(settings.dict())
        return settings

@api_router.get("/settings/{company_id}", response_model=Settings)
async def get_settings(company_id: str):
    settings = await db.settings.find_one({"company_id": company_id})
    if not settings:
        # Create default settings
        default_settings = Settings(company_id=company_id)
        await db.settings.insert_one(default_settings.dict())
        return default_settings
    return Settings(**settings)

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()