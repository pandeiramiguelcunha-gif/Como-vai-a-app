from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, UploadFile, File
from fastapi.staticfiles import StaticFiles
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
import bcrypt
import jwt
import secrets
from datetime import datetime, timezone, timedelta
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
UPLOADS_DIR = ROOT_DIR / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get("JWT_SECRET", secrets.token_hex(32))
JWT_ALGORITHM = "HS256"

# Create the main app
app = FastAPI(title="PMC Super App - Mobilidade & Fintech Angola")

# Create routers
api_router = APIRouter(prefix="/api")
auth_router = APIRouter(prefix="/auth", tags=["Auth"])
wallet_router = APIRouter(prefix="/wallet", tags=["Wallet"])
trips_router = APIRouter(prefix="/trips", tags=["Trips"])
driver_router = APIRouter(prefix="/driver", tags=["Driver"])
admin_router = APIRouter(prefix="/admin", tags=["Admin"])

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============ MODELS ============

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: Optional[str] = None
    role: str = "passenger"  # passenger, driver, admin

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    phone: Optional[str] = None
    role: str
    created_at: datetime

class WalletResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    wallet_id: str
    user_id: str
    balance: float
    frozen_balance: float
    locked_bonus: float = 0.0
    currency: str = "Kz"
    updated_at: datetime

class TopUpRequest(BaseModel):
    amount: float
    payment_method: str  # unitel_money, multicaixa_express

class TripRequest(BaseModel):
    origin_lat: float
    origin_lng: float
    destination_lat: float
    destination_lng: float
    origin_address: str
    destination_address: str

class TaxiOption(BaseModel):
    operator: str
    price: float
    estimated_time: int  # minutes
    currency: str = "Kz"
    available: bool = True

class TripBooking(BaseModel):
    operator: str
    estimated_price: float

class TripBookRequest(BaseModel):
    """Combined model for trip booking - includes trip details and booking info"""
    origin_lat: float
    origin_lng: float
    destination_lat: float
    destination_lng: float
    origin_address: str
    destination_address: str
    operator: str
    estimated_price: float

class TripResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    trip_id: str
    user_id: str
    operator: str
    origin_address: str
    destination_address: str
    estimated_price: float
    final_price: Optional[float] = None
    status: str  # pending, frozen, in_progress, completed, cancelled
    driver_id: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

class TransactionResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    transaction_id: str
    wallet_id: str
    amount: float
    type: str  # topup, freeze, release, payment, refund
    description: str
    created_at: datetime

class DriverStatusUpdate(BaseModel):
    is_online: bool
    current_lat: Optional[float] = None
    current_lng: Optional[float] = None

class AdminCommissionUpdate(BaseModel):
    commission_rate: float  # percentage (e.g., 5.0 for 5%)

class UserProfileUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None

class TripRating(BaseModel):
    rating: int  # 1-5 stars
    comment: Optional[str] = None

class NotificationResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    notification_id: str
    user_id: str
    title: str
    message: str
    type: str  # trip, wallet, system
    read: bool
    created_at: datetime

# ============ AUTH HELPERS ============

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=60),
        "type": "access"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "refresh"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Não autenticado")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Token inválido")
        user = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Utilizador não encontrado")
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")

async def require_role(request: Request, roles: List[str]) -> dict:
    user = await get_current_user(request)
    if user["role"] not in roles:
        raise HTTPException(status_code=403, detail="Acesso negado")
    return user

# ============ AUTH ENDPOINTS ============

@auth_router.post("/register")
async def register(user_data: UserCreate, response: Response):
    email = user_data.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email já registado")
    
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    password_hash = hash_password(user_data.password)
    
    user_doc = {
        "user_id": user_id,
        "email": email,
        "password_hash": password_hash,
        "name": user_data.name,
        "phone": user_data.phone,
        "role": user_data.role,
        "created_at": datetime.now(timezone.utc)
    }
    await db.users.insert_one(user_doc)
    
    # Create wallet for user
    wallet_doc = {
        "wallet_id": f"wallet_{uuid.uuid4().hex[:12]}",
        "user_id": user_id,
        "balance": 0.0,
        "frozen_balance": 0.0,
        "locked_bonus": 0.0,
        "currency": "Kz",
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    await db.wallets.insert_one(wallet_doc)
    
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    user_doc.pop("password_hash")
    user_doc.pop("_id", None)
    return {"user": user_doc, "access_token": access_token}

@auth_router.post("/login")
async def login(credentials: UserLogin, response: Response):
    email = credentials.email.lower()
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Credenciais inválidas")
    
    if not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Credenciais inválidas")
    
    access_token = create_access_token(user["user_id"], email)
    refresh_token = create_refresh_token(user["user_id"])
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    user.pop("password_hash", None)
    return {"user": user, "access_token": access_token}

@auth_router.get("/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return user

@auth_router.post("/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Sessão terminada com sucesso"}

@auth_router.post("/session")
async def process_google_session(request: Request, response: Response):
    """Process Google OAuth session from Emergent Auth"""
    import requests
    
    body = await request.json()
    session_id = body.get("session_id")
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id em falta")
    
    # Fetch session data from Emergent Auth
    try:
        auth_response = requests.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id}
        )
        if auth_response.status_code != 200:
            raise HTTPException(status_code=401, detail="Sessão inválida")
        
        session_data = auth_response.json()
    except Exception as e:
        logger.error(f"Error fetching session data: {e}")
        raise HTTPException(status_code=500, detail="Erro ao processar autenticação")
    
    email = session_data["email"].lower()
    
    # Check if user exists
    user = await db.users.find_one({"email": email}, {"_id": 0})
    
    if not user:
        # Create new user
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user = {
            "user_id": user_id,
            "email": email,
            "name": session_data.get("name", ""),
            "picture": session_data.get("picture", ""),
            "phone": None,
            "role": "passenger",
            "auth_provider": "google",
            "created_at": datetime.now(timezone.utc)
        }
        await db.users.insert_one(user)
        
        # Create wallet
        wallet_doc = {
            "wallet_id": f"wallet_{uuid.uuid4().hex[:12]}",
            "user_id": user_id,
            "balance": 0.0,
            "frozen_balance": 0.0,
            "locked_bonus": 0.0,
            "currency": "Kz",
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        await db.wallets.insert_one(wallet_doc)
    
    # Store session
    await db.user_sessions.insert_one({
        "user_id": user["user_id"],
        "session_token": session_data["session_token"],
        "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
        "created_at": datetime.now(timezone.utc)
    })
    
    access_token = create_access_token(user["user_id"], email)
    refresh_token = create_refresh_token(user["user_id"])
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    response.set_cookie(key="session_token", value=session_data["session_token"], httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    user.pop("password_hash", None)
    user.pop("_id", None)
    return {"user": user, "access_token": access_token}

# ============ USER PROFILE ENDPOINTS ============

@auth_router.put("/profile")
async def update_profile(profile: UserProfileUpdate, request: Request):
    """Update user profile"""
    user = await get_current_user(request)
    
    update_data = {}
    if profile.name:
        update_data["name"] = profile.name
    if profile.phone is not None:
        update_data["phone"] = profile.phone
    
    if not update_data:
        raise HTTPException(status_code=400, detail="Nenhum dado para atualizar")
    
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": update_data}
    )
    
    updated_user = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0, "password_hash": 0})
    return {"message": "Perfil atualizado", "user": updated_user}

@auth_router.post("/upload-photo")
async def upload_photo(request: Request, file: UploadFile = File(...)):
    """Upload profile photo for security verification"""
    user = await get_current_user(request)
    
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Ficheiro deve ser uma imagem")
    
    # Limit file size (5MB)
    contents = await file.read()
    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Imagem demasiado grande (máx. 5MB)")
    
    # Save file
    ext = file.filename.rsplit(".", 1)[-1] if "." in file.filename else "jpg"
    filename = f"{user['user_id']}_photo.{ext}"
    filepath = UPLOADS_DIR / filename
    
    with open(filepath, "wb") as f:
        f.write(contents)
    
    photo_url = f"/api/uploads/{filename}"
    
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"photo_url": photo_url, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"message": "Foto carregada com sucesso", "photo_url": photo_url}

@auth_router.get("/stats")
async def get_user_stats(request: Request):
    """Get user statistics"""
    user = await get_current_user(request)
    
    # Get trip stats
    total_trips = await db.trips.count_documents({"user_id": user["user_id"], "status": "completed"})
    
    # Get total spent
    transactions = await db.transactions.find(
        {"user_id": user["user_id"], "type": "payment"},
        {"_id": 0, "amount": 1}
    ).to_list(1000)
    total_spent = abs(sum(t.get("amount", 0) for t in transactions))
    
    # Get favorite operator
    trips = await db.trips.find(
        {"user_id": user["user_id"], "status": "completed"},
        {"_id": 0, "operator": 1}
    ).to_list(1000)
    
    operator_counts = {}
    for trip in trips:
        op = trip.get("operator", "unknown")
        operator_counts[op] = operator_counts.get(op, 0) + 1
    
    favorite_operator = max(operator_counts, key=operator_counts.get) if operator_counts else None
    
    # Get average rating given
    ratings = await db.ratings.find(
        {"user_id": user["user_id"]},
        {"_id": 0, "rating": 1}
    ).to_list(1000)
    avg_rating = sum(r.get("rating", 0) for r in ratings) / len(ratings) if ratings else 0
    
    return {
        "total_trips": total_trips,
        "total_spent": total_spent,
        "favorite_operator": favorite_operator,
        "average_rating_given": round(avg_rating, 1),
        "member_since": user.get("created_at")
    }

# ============ RATINGS ENDPOINTS ============

@trips_router.post("/{trip_id}/rate")
async def rate_trip(trip_id: str, rating: TripRating, request: Request):
    """Rate a completed trip"""
    user = await get_current_user(request)
    
    if rating.rating < 1 or rating.rating > 5:
        raise HTTPException(status_code=400, detail="Avaliação deve ser entre 1 e 5")
    
    trip = await db.trips.find_one({"trip_id": trip_id, "user_id": user["user_id"]})
    if not trip:
        raise HTTPException(status_code=404, detail="Viagem não encontrada")
    
    if trip["status"] != "completed":
        raise HTTPException(status_code=400, detail="Só pode avaliar viagens concluídas")
    
    # Check if already rated
    existing_rating = await db.ratings.find_one({"trip_id": trip_id})
    if existing_rating:
        raise HTTPException(status_code=400, detail="Esta viagem já foi avaliada")
    
    rating_doc = {
        "rating_id": f"rating_{uuid.uuid4().hex[:12]}",
        "trip_id": trip_id,
        "user_id": user["user_id"],
        "driver_id": trip.get("driver_id"),
        "operator": trip["operator"],
        "rating": rating.rating,
        "comment": rating.comment,
        "created_at": datetime.now(timezone.utc)
    }
    await db.ratings.insert_one(rating_doc)
    
    # Update trip with rating
    await db.trips.update_one(
        {"trip_id": trip_id},
        {"$set": {"rating": rating.rating, "rating_comment": rating.comment}}
    )
    
    # Create notification for driver if PMC Frota
    if trip.get("driver_id"):
        await db.notifications.insert_one({
            "notification_id": f"notif_{uuid.uuid4().hex[:12]}",
            "user_id": trip["driver_id"],
            "title": "Nova avaliação",
            "message": f"Recebeu uma avaliação de {rating.rating} estrelas",
            "type": "rating",
            "read": False,
            "created_at": datetime.now(timezone.utc)
        })
    
    return {"message": "Avaliação registada", "rating": rating.rating}

@trips_router.get("/{trip_id}/rating")
async def get_trip_rating(trip_id: str, request: Request):
    """Get rating for a trip"""
    user = await get_current_user(request)
    
    rating = await db.ratings.find_one(
        {"trip_id": trip_id},
        {"_id": 0}
    )
    
    return rating

# ============ NOTIFICATIONS ENDPOINTS ============

@api_router.get("/notifications", response_model=List[NotificationResponse])
async def get_notifications(request: Request):
    """Get user notifications"""
    user = await get_current_user(request)
    
    notifications = await db.notifications.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    return notifications

@api_router.get("/notifications/unread-count")
async def get_unread_count(request: Request):
    """Get count of unread notifications"""
    user = await get_current_user(request)
    
    count = await db.notifications.count_documents({
        "user_id": user["user_id"],
        "read": False
    })
    
    return {"count": count}

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, request: Request):
    """Mark notification as read"""
    user = await get_current_user(request)
    
    result = await db.notifications.update_one(
        {"notification_id": notification_id, "user_id": user["user_id"]},
        {"$set": {"read": True}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Notificação não encontrada")
    
    return {"message": "Notificação marcada como lida"}

@api_router.put("/notifications/read-all")
async def mark_all_notifications_read(request: Request):
    """Mark all notifications as read"""
    user = await get_current_user(request)
    
    await db.notifications.update_many(
        {"user_id": user["user_id"], "read": False},
        {"$set": {"read": True}}
    )
    
    return {"message": "Todas as notificações marcadas como lidas"}

# ============ WALLET ENDPOINTS ============

@wallet_router.get("/balance", response_model=WalletResponse)
async def get_wallet_balance(request: Request):
    user = await get_current_user(request)
    wallet = await db.wallets.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if not wallet:
        raise HTTPException(status_code=404, detail="Carteira não encontrada")
    # Ensure locked_bonus exists for old wallets
    if "locked_bonus" not in wallet:
        wallet["locked_bonus"] = 0.0
    return wallet

@wallet_router.post("/topup")
async def topup_wallet(topup: TopUpRequest, request: Request):
    """MOCK: Simulate wallet top-up via Unitel Money or Multicaixa Express"""
    user = await get_current_user(request)
    
    if topup.amount <= 0:
        raise HTTPException(status_code=400, detail="Valor inválido")
    
    if topup.payment_method not in ["unitel_money", "multicaixa_express"]:
        raise HTTPException(status_code=400, detail="Método de pagamento inválido")
    
    # MOCK: In production, integrate with AppyPay or Gpayment
    wallet = await db.wallets.find_one({"user_id": user["user_id"]})
    if not wallet:
        raise HTTPException(status_code=404, detail="Carteira não encontrada")
    
    new_balance = wallet["balance"] + topup.amount
    
    await db.wallets.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"balance": new_balance, "updated_at": datetime.now(timezone.utc)}}
    )
    
    # Record transaction
    transaction = {
        "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
        "wallet_id": wallet["wallet_id"],
        "user_id": user["user_id"],
        "amount": topup.amount,
        "type": "topup",
        "payment_method": topup.payment_method,
        "description": f"Carregamento via {topup.payment_method.replace('_', ' ').title()}",
        "status": "completed",
        "created_at": datetime.now(timezone.utc)
    }
    await db.transactions.insert_one(transaction)
    
    return {
        "message": "Carregamento efetuado com sucesso",
        "new_balance": new_balance,
        "transaction_id": transaction["transaction_id"]
    }

@wallet_router.get("/transactions", response_model=List[TransactionResponse])
async def get_transactions(request: Request):
    user = await get_current_user(request)
    transactions = await db.transactions.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return transactions

# ============ TRIPS ENDPOINTS ============

# MOCK Taxi Operators - Beta: Only PMC Frota
TAXI_OPERATORS = {
    "pmc_frota": {"name": "PMC Frota", "base_price": 380, "per_km": 120, "min_time": 3, "max_time": 8}
}

# Future operators (disabled for beta)
# "yango": {"name": "Yango", "base_price": 500, "per_km": 150, "min_time": 3, "max_time": 8},
# "heetch": {"name": "Heetch", "base_price": 450, "per_km": 140, "min_time": 4, "max_time": 10},
# "tleva": {"name": "T'leva", "base_price": 400, "per_km": 130, "min_time": 5, "max_time": 12},
# "ugo": {"name": "UGO", "base_price": 550, "per_km": 160, "min_time": 2, "max_time": 7},

def calculate_distance(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Simple distance calculation (in km) - MOCK"""
    import math
    R = 6371  # Earth's radius in km
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lng = math.radians(lng2 - lng1)
    
    a = math.sin(delta_lat/2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lng/2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    return R * c

@trips_router.post("/compare", response_model=List[TaxiOption])
async def compare_taxi_prices(trip: TripRequest, request: Request):
    """Compare prices across all taxi operators - MOCK"""
    await get_current_user(request)
    
    distance = calculate_distance(trip.origin_lat, trip.origin_lng, trip.destination_lat, trip.destination_lng)
    if distance < 1:
        distance = 2  # Minimum 2km
    
    options = []
    import random
    
    for key, operator in TAXI_OPERATORS.items():
        price = operator["base_price"] + (distance * operator["per_km"])
        # Add some randomness to simulate real-time pricing
        price = round(price * random.uniform(0.95, 1.15), 0)
        estimated_time = random.randint(operator["min_time"], operator["max_time"])
        
        options.append(TaxiOption(
            operator=key,
            price=price,
            estimated_time=estimated_time,
            currency="Kz",
            available=random.random() > 0.1  # 90% availability
        ))
    
    # Sort by price
    options.sort(key=lambda x: x.price)
    return options

@trips_router.post("/book")
async def book_trip(book_request: TripBookRequest, request: Request):
    """Book a trip and freeze wallet balance"""
    user = await get_current_user(request)
    
    if book_request.operator not in TAXI_OPERATORS:
        raise HTTPException(status_code=400, detail="Operadora inválida")
    
    # Check wallet balance
    wallet = await db.wallets.find_one({"user_id": user["user_id"]})
    if not wallet:
        raise HTTPException(status_code=404, detail="Carteira não encontrada")
    
    available_balance = wallet["balance"] - wallet["frozen_balance"]
    if available_balance < book_request.estimated_price:
        raise HTTPException(status_code=400, detail="Saldo insuficiente na carteira PMC")
    
    # Freeze balance
    new_frozen = wallet["frozen_balance"] + book_request.estimated_price
    await db.wallets.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"frozen_balance": new_frozen, "updated_at": datetime.now(timezone.utc)}}
    )
    
    # Create trip
    trip_id = f"trip_{uuid.uuid4().hex[:12]}"
    trip_doc = {
        "trip_id": trip_id,
        "user_id": user["user_id"],
        "operator": book_request.operator,
        "origin_lat": book_request.origin_lat,
        "origin_lng": book_request.origin_lng,
        "destination_lat": book_request.destination_lat,
        "destination_lng": book_request.destination_lng,
        "origin_address": book_request.origin_address,
        "destination_address": book_request.destination_address,
        "estimated_price": book_request.estimated_price,
        "final_price": None,
        "status": "frozen",
        "driver_id": None,
        "created_at": datetime.now(timezone.utc),
        "completed_at": None
    }
    await db.trips.insert_one(trip_doc)
    
    # Record freeze transaction
    await db.transactions.insert_one({
        "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
        "wallet_id": wallet["wallet_id"],
        "user_id": user["user_id"],
        "trip_id": trip_id,
        "amount": -book_request.estimated_price,
        "type": "freeze",
        "description": f"Reserva de viagem - {TAXI_OPERATORS[book_request.operator]['name']}",
        "status": "completed",
        "created_at": datetime.now(timezone.utc)
    })
    
    trip_doc.pop("_id", None)
    return {"message": "Viagem reservada com sucesso", "trip": trip_doc}

@trips_router.get("/history", response_model=List[TripResponse])
async def get_trip_history(request: Request):
    user = await get_current_user(request)
    trips = await db.trips.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return trips

@trips_router.get("/active")
async def get_active_trip(request: Request):
    user = await get_current_user(request)
    trip = await db.trips.find_one(
        {"user_id": user["user_id"], "status": {"$in": ["frozen", "in_progress"]}},
        {"_id": 0}
    )
    return trip

# ============ DRIVER ENDPOINTS ============

@driver_router.post("/status")
async def update_driver_status(status: DriverStatusUpdate, request: Request):
    user = await require_role(request, ["driver"])
    
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {
            "is_online": status.is_online,
            "current_lat": status.current_lat,
            "current_lng": status.current_lng,
            "last_location_update": datetime.now(timezone.utc)
        }}
    )
    return {"message": "Estado atualizado", "is_online": status.is_online}

@driver_router.get("/pending-trips")
async def get_pending_trips(request: Request):
    user = await require_role(request, ["driver"])
    trips = await db.trips.find(
        {"status": "frozen", "operator": "pmc_frota"},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    return trips

@driver_router.post("/accept/{trip_id}")
async def accept_trip(trip_id: str, request: Request):
    user = await require_role(request, ["driver"])
    
    trip = await db.trips.find_one({"trip_id": trip_id})
    if not trip:
        raise HTTPException(status_code=404, detail="Viagem não encontrada")
    
    if trip["status"] != "frozen":
        raise HTTPException(status_code=400, detail="Viagem não disponível")
    
    await db.trips.update_one(
        {"trip_id": trip_id},
        {"$set": {"status": "in_progress", "driver_id": user["user_id"]}}
    )
    
    return {"message": "Viagem aceite", "trip_id": trip_id}

@driver_router.post("/complete/{trip_id}")
async def complete_trip(trip_id: str, request: Request):
    user = await require_role(request, ["driver"])
    
    trip = await db.trips.find_one({"trip_id": trip_id})
    if not trip:
        raise HTTPException(status_code=404, detail="Viagem não encontrada")
    
    if trip["driver_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Não autorizado")
    
    if trip["status"] != "in_progress":
        raise HTTPException(status_code=400, detail="Viagem não está em progresso")
    
    # Get commission rate from settings
    settings = await db.settings.find_one({"key": "commission_rate"})
    commission_rate = settings["value"] if settings else 0.07  # 7% default
    
    final_price = trip["estimated_price"]
    commission = final_price * commission_rate
    driver_earnings = final_price - commission
    
    # Update trip
    await db.trips.update_one(
        {"trip_id": trip_id},
        {"$set": {
            "status": "completed",
            "final_price": final_price,
            "commission": commission,
            "driver_earnings": driver_earnings,
            "completed_at": datetime.now(timezone.utc)
        }}
    )
    
    # Update passenger wallet - release frozen funds
    passenger_wallet = await db.wallets.find_one({"user_id": trip["user_id"]})
    new_balance = passenger_wallet["balance"] - final_price
    new_frozen = passenger_wallet["frozen_balance"] - trip["estimated_price"]
    
    await db.wallets.update_one(
        {"user_id": trip["user_id"]},
        {"$set": {
            "balance": new_balance,
            "frozen_balance": new_frozen,
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    
    # Record payment transaction
    await db.transactions.insert_one({
        "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
        "wallet_id": passenger_wallet["wallet_id"],
        "user_id": trip["user_id"],
        "trip_id": trip_id,
        "amount": -final_price,
        "type": "payment",
        "description": f"Pagamento de viagem - {TAXI_OPERATORS.get(trip['operator'], {}).get('name', trip['operator'])}",
        "status": "completed",
        "created_at": datetime.now(timezone.utc)
    })
    
    # Credit driver wallet
    driver_wallet = await db.wallets.find_one({"user_id": user["user_id"]})
    if driver_wallet:
        await db.wallets.update_one(
            {"user_id": user["user_id"]},
            {"$inc": {"balance": driver_earnings}, "$set": {"updated_at": datetime.now(timezone.utc)}}
        )
        
        await db.transactions.insert_one({
            "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
            "wallet_id": driver_wallet["wallet_id"],
            "user_id": user["user_id"],
            "trip_id": trip_id,
            "amount": driver_earnings,
            "type": "earnings",
            "description": f"Ganhos de viagem (comissão: {commission_rate*100:.1f}%)",
            "status": "completed",
            "created_at": datetime.now(timezone.utc)
        })
    
    # Check and unlock referral bonus for passenger's first trip
    passenger_completed = await db.trips.count_documents({
        "user_id": trip["user_id"], "status": "completed"
    })
    if passenger_completed == 1:
        await unlock_referral_bonus(trip["user_id"])
    
    # Check and unlock referral bonus for driver's first completed trip
    driver_completed = await db.trips.count_documents({
        "driver_id": user["user_id"], "status": "completed"
    })
    if driver_completed == 1:
        await unlock_referral_bonus(user["user_id"])
    
    return {
        "message": "Viagem concluída",
        "final_price": final_price,
        "commission": commission,
        "driver_earnings": driver_earnings
    }

async def unlock_referral_bonus(user_id: str):
    """Unlock referral bonus when a referred user completes their first trip"""
    # Check if this user was referred and bonus is still locked
    referral_use = await db.referral_uses.find_one({
        "referred_user_id": user_id,
        "unlocked": False
    })
    if not referral_use:
        return
    
    bonus = referral_use["bonus_amount"]
    
    # Unlock for referred user: move locked_bonus to balance
    await db.wallets.update_one(
        {"user_id": user_id},
        {
            "$inc": {"balance": bonus, "locked_bonus": -bonus},
            "$set": {"updated_at": datetime.now(timezone.utc)}
        }
    )
    
    # Unlock for referrer: move locked_bonus to balance
    await db.wallets.update_one(
        {"user_id": referral_use["referrer_user_id"]},
        {
            "$inc": {"balance": bonus, "locked_bonus": -bonus},
            "$set": {"updated_at": datetime.now(timezone.utc)}
        }
    )
    
    # Mark referral as unlocked
    await db.referral_uses.update_one(
        {"_id": referral_use["_id"]},
        {"$set": {"unlocked": True, "unlocked_at": datetime.now(timezone.utc)}}
    )
    
    # Update transaction statuses
    await db.transactions.update_many(
        {"user_id": {"$in": [user_id, referral_use["referrer_user_id"]]}, "type": "referral_locked", "status": "locked"},
        {"$set": {"status": "completed", "type": "referral"}}
    )
    
    # Notify both users
    for uid in [user_id, referral_use["referrer_user_id"]]:
        await db.notifications.insert_one({
            "notification_id": f"notif_{uuid.uuid4().hex[:12]}",
            "user_id": uid,
            "title": "Bónus desbloqueado!",
            "message": f"O seu bónus de referência de {bonus} Kz foi desbloqueado!",
            "type": "wallet",
            "read": False,
            "created_at": datetime.now(timezone.utc)
        })
    
    logger.info(f"Referral bonus unlocked for {user_id} and {referral_use['referrer_user_id']}")

@driver_router.get("/earnings")
async def get_driver_earnings(request: Request):
    user = await require_role(request, ["driver"])
    
    # Get completed trips
    trips = await db.trips.find(
        {"driver_id": user["user_id"], "status": "completed"},
        {"_id": 0}
    ).to_list(1000)
    
    total_earnings = sum(t.get("driver_earnings", 0) for t in trips)
    total_trips = len(trips)
    
    # Today's earnings
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_trips = []
    for t in trips:
        completed_at = t.get("completed_at")
        if completed_at:
            # Handle both offset-naive and offset-aware datetimes
            if completed_at.tzinfo is None:
                completed_at = completed_at.replace(tzinfo=timezone.utc)
            if completed_at >= today_start:
                today_trips.append(t)
    today_earnings = sum(t.get("driver_earnings", 0) for t in today_trips)
    
    return {
        "total_earnings": total_earnings,
        "total_trips": total_trips,
        "today_earnings": today_earnings,
        "today_trips": len(today_trips)
    }

# ============ ADMIN ENDPOINTS ============

@admin_router.get("/dashboard")
async def get_admin_dashboard(request: Request):
    await require_role(request, ["admin"])
    
    # Get total users
    total_users = await db.users.count_documents({})
    total_drivers = await db.users.count_documents({"role": "driver"})
    total_passengers = await db.users.count_documents({"role": "passenger"})
    
    # Get wallet stats
    wallets = await db.wallets.find({}, {"_id": 0, "balance": 1, "frozen_balance": 1}).to_list(10000)
    total_balance = sum(w["balance"] for w in wallets)
    total_frozen = sum(w["frozen_balance"] for w in wallets)
    
    # Get trip stats
    total_trips = await db.trips.count_documents({})
    completed_trips = await db.trips.count_documents({"status": "completed"})
    pending_trips = await db.trips.count_documents({"status": {"$in": ["frozen", "in_progress"]}})
    
    # Get revenue
    completed_trip_docs = await db.trips.find(
        {"status": "completed"},
        {"_id": 0, "final_price": 1, "commission": 1}
    ).to_list(10000)
    total_revenue = sum(t.get("commission", 0) for t in completed_trip_docs)
    total_gmv = sum(t.get("final_price", 0) for t in completed_trip_docs)
    
    # Operator stats
    operator_stats = {}
    all_trips = await db.trips.find({}, {"_id": 0, "operator": 1, "status": 1}).to_list(10000)
    for trip in all_trips:
        op = trip["operator"]
        if op not in operator_stats:
            operator_stats[op] = {"total": 0, "completed": 0}
        operator_stats[op]["total"] += 1
        if trip["status"] == "completed":
            operator_stats[op]["completed"] += 1
    
    return {
        "users": {
            "total": total_users,
            "drivers": total_drivers,
            "passengers": total_passengers
        },
        "wallets": {
            "total_balance": total_balance,
            "total_frozen": total_frozen
        },
        "trips": {
            "total": total_trips,
            "completed": completed_trips,
            "pending": pending_trips
        },
        "revenue": {
            "total_commission": total_revenue,
            "total_gmv": total_gmv
        },
        "operator_stats": operator_stats
    }

@admin_router.get("/transactions")
async def get_all_transactions(request: Request, limit: int = 100):
    await require_role(request, ["admin"])
    transactions = await db.transactions.find({}, {"_id": 0}).sort("created_at", -1).to_list(limit)
    return transactions

@admin_router.put("/commission")
async def update_commission_rate(data: AdminCommissionUpdate, request: Request):
    await require_role(request, ["admin"])
    
    if data.commission_rate < 0 or data.commission_rate > 50:
        raise HTTPException(status_code=400, detail="Taxa de comissão inválida (0-50%)")
    
    await db.settings.update_one(
        {"key": "commission_rate"},
        {"$set": {"value": data.commission_rate / 100, "updated_at": datetime.now(timezone.utc)}},
        upsert=True
    )
    
    return {"message": "Taxa de comissão atualizada", "rate": data.commission_rate}

@admin_router.get("/commission")
async def get_commission_rate(request: Request):
    await require_role(request, ["admin"])
    settings = await db.settings.find_one({"key": "commission_rate"}, {"_id": 0})
    rate = round(settings["value"] * 100, 2) if settings else 7.0
    return {"rate": rate}

@admin_router.get("/users")
async def get_all_users(request: Request):
    """Get all users for admin"""
    await require_role(request, ["admin"])
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

# ============ PROMO CODE ENDPOINTS ============

class PromoCodeCreate(BaseModel):
    code: str
    discount_percent: float  # 0-100
    max_uses: int = 100
    expires_at: Optional[datetime] = None

@admin_router.post("/promo-codes")
async def create_promo_code(promo: PromoCodeCreate, request: Request):
    """Create a promotional code"""
    await require_role(request, ["admin"])
    
    existing = await db.promo_codes.find_one({"code": promo.code.upper()})
    if existing:
        raise HTTPException(status_code=400, detail="Código já existe")
    
    promo_doc = {
        "promo_id": f"promo_{uuid.uuid4().hex[:12]}",
        "code": promo.code.upper(),
        "discount_percent": promo.discount_percent,
        "max_uses": promo.max_uses,
        "used_count": 0,
        "expires_at": promo.expires_at,
        "active": True,
        "created_at": datetime.now(timezone.utc)
    }
    await db.promo_codes.insert_one(promo_doc)
    promo_doc.pop("_id", None)
    
    return {"message": "Código promocional criado", "promo": promo_doc}

@admin_router.get("/promo-codes")
async def get_promo_codes(request: Request):
    """Get all promo codes"""
    await require_role(request, ["admin"])
    promos = await db.promo_codes.find({}, {"_id": 0}).to_list(100)
    return promos

@api_router.post("/promo-codes/validate")
async def validate_promo_code(request: Request):
    """Validate a promo code"""
    user = await get_current_user(request)
    body = await request.json()
    code = body.get("code", "").upper()
    
    promo = await db.promo_codes.find_one({"code": code, "active": True}, {"_id": 0})
    if not promo:
        raise HTTPException(status_code=404, detail="Código inválido ou expirado")
    
    if promo["used_count"] >= promo["max_uses"]:
        raise HTTPException(status_code=400, detail="Código esgotado")
    
    if promo.get("expires_at") and datetime.now(timezone.utc) > promo["expires_at"]:
        raise HTTPException(status_code=400, detail="Código expirado")
    
    # Check if user already used this code
    used = await db.promo_uses.find_one({"user_id": user["user_id"], "promo_id": promo["promo_id"]})
    if used:
        raise HTTPException(status_code=400, detail="Já utilizou este código")
    
    return {"valid": True, "discount_percent": promo["discount_percent"]}

@api_router.post("/promo-codes/apply")
async def apply_promo_code(request: Request):
    """Apply a promo code to wallet (bonus credit)"""
    user = await get_current_user(request)
    body = await request.json()
    code = body.get("code", "").upper()
    
    promo = await db.promo_codes.find_one({"code": code, "active": True})
    if not promo:
        raise HTTPException(status_code=404, detail="Código inválido")
    
    # Check if already used
    used = await db.promo_uses.find_one({"user_id": user["user_id"], "promo_id": promo["promo_id"]})
    if used:
        raise HTTPException(status_code=400, detail="Já utilizou este código")
    
    # Apply bonus (e.g., 10% = 1000 Kz bonus)
    bonus_amount = promo["discount_percent"] * 100  # Convert to Kz
    
    # Update wallet
    await db.wallets.update_one(
        {"user_id": user["user_id"]},
        {"$inc": {"balance": bonus_amount}, "$set": {"updated_at": datetime.now(timezone.utc)}}
    )
    
    # Record use
    await db.promo_uses.insert_one({
        "user_id": user["user_id"],
        "promo_id": promo["promo_id"],
        "code": code,
        "bonus_amount": bonus_amount,
        "created_at": datetime.now(timezone.utc)
    })
    
    # Increment used count
    await db.promo_codes.update_one(
        {"promo_id": promo["promo_id"]},
        {"$inc": {"used_count": 1}}
    )
    
    # Record transaction
    wallet = await db.wallets.find_one({"user_id": user["user_id"]})
    await db.transactions.insert_one({
        "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
        "wallet_id": wallet["wallet_id"],
        "user_id": user["user_id"],
        "amount": bonus_amount,
        "type": "promo",
        "description": f"Código promocional: {code}",
        "status": "completed",
        "created_at": datetime.now(timezone.utc)
    })
    
    return {"message": f"Código aplicado! Bónus de {bonus_amount} Kz adicionado", "bonus": bonus_amount}

# ============ REFERRAL SYSTEM ============

@api_router.get("/referral/code")
async def get_referral_code(request: Request):
    """Get user's referral code"""
    user = await get_current_user(request)
    
    # Generate or get existing code
    ref = await db.referrals.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if not ref:
        code = f"PMC{user['user_id'][-6:].upper()}"
        ref = {
            "user_id": user["user_id"],
            "code": code,
            "referral_count": 0,
            "total_earned": 0,
            "created_at": datetime.now(timezone.utc)
        }
        await db.referrals.insert_one(ref)
        ref.pop("_id", None)
    
    return ref

@api_router.post("/referral/apply")
async def apply_referral_code(request: Request):
    """Apply a referral code - bonus appears in wallet but is locked until first trip"""
    user = await get_current_user(request)
    body = await request.json()
    code = body.get("code", "").upper()
    
    # Check if user already used a referral
    existing = await db.referral_uses.find_one({"referred_user_id": user["user_id"]})
    if existing:
        raise HTTPException(status_code=400, detail="Já utilizou um código de referência")
    
    # Find referrer
    referrer = await db.referrals.find_one({"code": code})
    if not referrer:
        raise HTTPException(status_code=404, detail="Código de referência inválido")
    
    if referrer["user_id"] == user["user_id"]:
        raise HTTPException(status_code=400, detail="Não pode usar o seu próprio código")
    
    REFERRAL_BONUS = 250  # 250 Kz for each
    
    # Add bonus as LOCKED (visible but not spendable until first trip)
    await db.wallets.update_one(
        {"user_id": user["user_id"]},
        {"$inc": {"locked_bonus": REFERRAL_BONUS}, "$set": {"updated_at": datetime.now(timezone.utc)}}
    )
    
    await db.wallets.update_one(
        {"user_id": referrer["user_id"]},
        {"$inc": {"locked_bonus": REFERRAL_BONUS}, "$set": {"updated_at": datetime.now(timezone.utc)}}
    )
    
    # Update referral stats
    await db.referrals.update_one(
        {"user_id": referrer["user_id"]},
        {"$inc": {"referral_count": 1, "total_earned": REFERRAL_BONUS}}
    )
    
    # Record use (unlocked=false until first trip)
    await db.referral_uses.insert_one({
        "referrer_user_id": referrer["user_id"],
        "referred_user_id": user["user_id"],
        "code": code,
        "bonus_amount": REFERRAL_BONUS,
        "unlocked": False,
        "unlocked_at": None,
        "created_at": datetime.now(timezone.utc)
    })
    
    # Record locked bonus transactions
    for uid in [user["user_id"], referrer["user_id"]]:
        wallet = await db.wallets.find_one({"user_id": uid})
        if wallet:
            await db.transactions.insert_one({
                "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
                "wallet_id": wallet["wallet_id"],
                "user_id": uid,
                "amount": REFERRAL_BONUS,
                "type": "referral_locked",
                "description": "Bónus de referência (bloqueado até 1ª viagem)",
                "status": "locked",
                "created_at": datetime.now(timezone.utc)
            })
    
    return {
        "message": f"Código aplicado! Bónus de {REFERRAL_BONUS} Kz adicionado (desbloqueado na 1ª viagem)",
        "bonus": REFERRAL_BONUS,
        "locked": True
    }

# ============ ROOT ENDPOINT ============

@api_router.get("/")
async def root():
    return {"message": "PMC Super App API - Mobilidade & Fintech Angola", "version": "1.0.0"}

# Include routers
api_router.include_router(auth_router)
api_router.include_router(wallet_router)
api_router.include_router(trips_router)
api_router.include_router(driver_router)
api_router.include_router(admin_router)
app.include_router(api_router)

# Mount uploads directory for serving photos
app.mount("/api/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup event
@app.on_event("startup")
async def startup_event():
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("user_id", unique=True)
    await db.wallets.create_index("user_id", unique=True)
    await db.trips.create_index("trip_id", unique=True)
    await db.transactions.create_index("transaction_id", unique=True)
    
    # Seed admin user
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@pmc.ao")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    
    existing_admin = await db.users.find_one({"email": admin_email})
    if not existing_admin:
        admin_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": admin_id,
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Administrador PMC",
            "phone": None,
            "role": "admin",
            "created_at": datetime.now(timezone.utc)
        })
        
        # Create admin wallet
        await db.wallets.insert_one({
            "wallet_id": f"wallet_{uuid.uuid4().hex[:12]}",
            "user_id": admin_id,
            "balance": 0.0,
            "frozen_balance": 0.0,
            "locked_bonus": 0.0,
            "currency": "Kz",
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        })
        logger.info(f"Admin user created: {admin_email}")
    
    # Seed test driver
    driver_email = "motorista@pmc.ao"
    existing_driver = await db.users.find_one({"email": driver_email})
    if not existing_driver:
        driver_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": driver_id,
            "email": driver_email,
            "password_hash": hash_password("motorista123"),
            "name": "Motorista Teste",
            "phone": "+244923456789",
            "role": "driver",
            "is_online": False,
            "created_at": datetime.now(timezone.utc)
        })
        
        await db.wallets.insert_one({
            "wallet_id": f"wallet_{uuid.uuid4().hex[:12]}",
            "user_id": driver_id,
            "balance": 0.0,
            "frozen_balance": 0.0,
            "locked_bonus": 0.0,
            "currency": "Kz",
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        })
        logger.info(f"Test driver created: {driver_email}")
    
    # Set default commission rate
    existing_rate = await db.settings.find_one({"key": "commission_rate"})
    if not existing_rate:
        await db.settings.insert_one({
            "key": "commission_rate",
            "value": 0.07,  # 7% default
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        })
    
    logger.info("PMC Super App started successfully!")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
