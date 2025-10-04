from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
from enum import Enum
import bcrypt
from jose import JWTError, jwt


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
SECRET_KEY = os.environ.get('SECRET_KEY', 'pmc-vagas-secret-key-2025')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Security
security = HTTPBearer()

# Create the main app without a prefix
app = FastAPI(title="PMC Vagas API", version="2.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# ==================== ENUMS ====================
class UserType(str, Enum):
    TRABALHADOR = "trabalhador"
    EMPRESARIO = "empresario"


class PlanType(str, Enum):
    TRABALHADOR_6MESES = "trabalhador_6meses"  # €15
    EMPRESARIO_30DIAS = "empresario_30dias"    # €25


class VagaStatus(str, Enum):
    ATIVA = "ativa"
    PAUSADA = "pausada"
    ENCERRADA = "encerrada"


# ==================== MODELS ====================
class Pais(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    codigo: str  # BR, PT, US, etc.
    bandeira: str  # emoji da bandeira
    moeda: str   # BRL, EUR, USD, etc.
    ativo: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Profissao(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    categoria: str
    contador_profissionais: int = 0
    especial_africa: bool = False  # Para "Vendedor Ambulante"
    ativa: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Usuario(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    email: EmailStr
    telefone: str
    tipo: UserType
    pais_id: str
    password_hash: str
    ativo: bool = True
    plano_ativo: Optional[str] = None
    plano_expira: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


class PerfilTrabalhador(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    usuario_id: str
    profissao_ids: List[str]  # Pode ter múltiplas profissões
    experiencia_anos: Optional[int] = 0
    descricao: Optional[str] = ""
    disponibilidade: str = "imediata"  # imediata, 15_dias, 30_dias
    salario_minimo: Optional[float] = None
    banco_talentos_ativo: bool = False
    visivel_empresarios: bool = True
    habilidades: List[str] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class PerfilEmpresario(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    usuario_id: str
    nome_empresa: str
    setor: str
    descricao_empresa: Optional[str] = ""
    website: Optional[str] = ""
    tamanho_empresa: Optional[str] = ""  # "startup", "pequena", "media", "grande"
    ano_fundacao: Optional[int] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class Vaga(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    empresario_id: str
    titulo: str
    profissao_id: str
    pais_id: str
    cidade: str
    salario: float
    moeda: str
    descricao: str
    requisitos: List[str] = []
    beneficios: List[str] = []
    tipo_contrato: str  # "efetivo", "temporario", "estagio", etc.
    status: VagaStatus = VagaStatus.ATIVA
    vagas_disponiveis: int = 1
    candidaturas: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: Optional[datetime] = None


class Candidatura(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    vaga_id: str
    trabalhador_id: str
    mensagem: Optional[str] = ""
    status: str = "pendente"  # pendente, aceita, rejeitada
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Pagamento(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    usuario_id: str
    plano: PlanType
    valor: float
    moeda: str = "EUR"
    status: str = "pendente"  # pendente, aprovado, rejeitado
    gateway_payment_id: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


# ==================== REQUEST/RESPONSE MODELS ====================
class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    email: Optional[str] = None


class PaisResponse(BaseModel):
    id: str
    nome: str
    codigo: str
    bandeira: str
    moeda: str


class ProfissaoResponse(BaseModel):
    id: str
    nome: str
    categoria: str
    contador_profissionais: int
    especial_africa: bool


class UsuarioCreate(BaseModel):
    nome: str
    email: EmailStr
    telefone: str
    tipo: UserType
    pais_id: str
    password: str


class UsuarioResponse(BaseModel):
    id: str
    nome: str
    email: str
    telefone: str
    tipo: UserType
    pais_id: str
    ativo: bool
    plano_ativo: Optional[str]
    plano_expira: Optional[datetime]


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class PerfilTrabalhadorCreate(BaseModel):
    profissao_ids: List[str]
    experiencia_anos: Optional[int] = 0
    descricao: Optional[str] = ""
    disponibilidade: str = "imediata"
    salario_minimo: Optional[float] = None
    banco_talentos_ativo: bool = False
    visivel_empresarios: bool = True
    habilidades: List[str] = []


class PerfilTrabalhadorUpdate(BaseModel):
    profissao_ids: Optional[List[str]] = None
    experiencia_anos: Optional[int] = None
    descricao: Optional[str] = None
    disponibilidade: Optional[str] = None
    salario_minimo: Optional[float] = None
    banco_talentos_ativo: Optional[bool] = None
    visivel_empresarios: Optional[bool] = None
    habilidades: Optional[List[str]] = None


class PerfilTrabalhadorResponse(BaseModel):
    id: str
    usuario_id: str
    profissao_ids: List[str]
    experiencia_anos: int
    descricao: str
    disponibilidade: str
    salario_minimo: Optional[float]
    banco_talentos_ativo: bool
    visivel_empresarios: bool
    habilidades: List[str]


class PerfilEmpresarioCreate(BaseModel):
    nome_empresa: str
    setor: str
    descricao_empresa: Optional[str] = ""
    website: Optional[str] = ""
    tamanho_empresa: Optional[str] = ""
    ano_fundacao: Optional[int] = None


class PerfilEmpresarioUpdate(BaseModel):
    nome_empresa: Optional[str] = None
    setor: Optional[str] = None
    descricao_empresa: Optional[str] = None
    website: Optional[str] = None
    tamanho_empresa: Optional[str] = None
    ano_fundacao: Optional[int] = None


class PerfilEmpresarioResponse(BaseModel):
    id: str
    usuario_id: str
    nome_empresa: str
    setor: str
    descricao_empresa: str
    website: str
    tamanho_empresa: str
    ano_fundacao: Optional[int]


# ==================== DADOS INICIAIS ====================
PAISES_INICIAIS = [
    {"nome": "Brasil", "codigo": "BR", "bandeira": "🇧🇷", "moeda": "BRL"},
    {"nome": "Portugal", "codigo": "PT", "bandeira": "🇵🇹", "moeda": "EUR"},
    {"nome": "Estados Unidos", "codigo": "US", "bandeira": "🇺🇸", "moeda": "USD"},
    {"nome": "Alemanha", "codigo": "DE", "bandeira": "🇩🇪", "moeda": "EUR"},
    {"nome": "França", "codigo": "FR", "bandeira": "🇫🇷", "moeda": "EUR"},
    {"nome": "Espanha", "codigo": "ES", "bandeira": "🇪🇸", "moeda": "EUR"},
    {"nome": "Itália", "codigo": "IT", "bandeira": "🇮🇹", "moeda": "EUR"},
    {"nome": "Reino Unido", "codigo": "GB", "bandeira": "🇬🇧", "moeda": "GBP"},
    {"nome": "Canadá", "codigo": "CA", "bandeira": "🇨🇦", "moeda": "CAD"},
    {"nome": "Austrália", "codigo": "AU", "bandeira": "🇦🇺", "moeda": "AUD"},
    {"nome": "Angola", "codigo": "AO", "bandeira": "🇦🇴", "moeda": "AOA"},
    {"nome": "Moçambique", "codigo": "MZ", "bandeira": "🇲🇿", "moeda": "MZN"},
    {"nome": "Cabo Verde", "codigo": "CV", "bandeira": "🇨🇻", "moeda": "CVE"},
    {"nome": "África do Sul", "codigo": "ZA", "bandeira": "🇿🇦", "moeda": "ZAR"},
    {"nome": "Argentina", "codigo": "AR", "bandeira": "🇦🇷", "moeda": "ARS"},
    {"nome": "Chile", "codigo": "CL", "bandeira": "🇨🇱", "moeda": "CLP"},
    {"nome": "México", "codigo": "MX", "bandeira": "🇲🇽", "moeda": "MXN"}
]

PROFISSOES_INICIAIS = [
    {"nome": "Ajudante de Pedreiro", "categoria": "Construção", "contador_profissionais": 23},
    {"nome": "Carpinteiro", "categoria": "Construção", "contador_profissionais": 18},
    {"nome": "Cozinheiro", "categoria": "Gastronomia", "contador_profissionais": 31},
    {"nome": "Cuidador de Idosos", "categoria": "Saúde", "contador_profissionais": 42},
    {"nome": "Eletricista", "categoria": "Técnico", "contador_profissionais": 27},
    {"nome": "Eletricista Auto", "categoria": "Automotivo", "contador_profissionais": 15},
    {"nome": "Empregada Doméstica", "categoria": "Doméstico", "contador_profissionais": 67},
    {"nome": "Encanador", "categoria": "Técnico", "contador_profissionais": 19},
    {"nome": "Jardineiro", "categoria": "Paisagismo", "contador_profissionais": 34},
    {"nome": "Mecânico", "categoria": "Automotivo", "contador_profissionais": 29},
    {"nome": "Motorista", "categoria": "Transporte", "contador_profissionais": 45},
    {"nome": "Pedreiro", "categoria": "Construção", "contador_profissionais": 38},
    {"nome": "Pintor", "categoria": "Construção", "contador_profissionais": 22},
    {"nome": "Segurança", "categoria": "Segurança", "contador_profissionais": 51},
    {"nome": "Soldador", "categoria": "Técnico", "contador_profissionais": 16},
    {"nome": "Vendedor Ambulante", "categoria": "Vendas", "contador_profissionais": 78, "especial_africa": True}
]


# ==================== UTILITY FUNCTIONS ====================
def hash_password(password: str) -> str:
    """Hash password usando bcrypt"""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


def verify_password(password: str, hashed: str) -> bool:
    """Verificar password"""
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    """Criar JWT token"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Obter usuário atual através do JWT token"""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Token inválido",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        token_data = TokenData(email=email)
    except JWTError:
        raise credentials_exception
    
    user = await db.usuarios.find_one({"email": token_data.email, "ativo": True})
    if user is None:
        raise credentials_exception
    return UsuarioResponse(**user)


async def get_current_trabalhador(current_user: UsuarioResponse = Depends(get_current_user)):
    """Verificar se usuário atual é trabalhador"""
    if current_user.tipo != UserType.TRABALHADOR:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso apenas para trabalhadores"
        )
    return current_user


async def get_current_empresario(current_user: UsuarioResponse = Depends(get_current_user)):
    """Verificar se usuário atual é empresário"""
    if current_user.tipo != UserType.EMPRESARIO:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso apenas para empresários"
        )
    return current_user


async def init_database():
    """Inicializar dados base no banco"""
    # Verificar se já existem países
    existing_paises = await db.paises.count_documents({})
    if existing_paises == 0:
        logger.info("Inicializando países...")
        paises_docs = [Pais(**pais).dict() for pais in PAISES_INICIAIS]
        await db.paises.insert_many(paises_docs)
        logger.info(f"Inseridos {len(paises_docs)} países")
    
    # Verificar se já existem profissões
    existing_profissoes = await db.profissoes.count_documents({})
    if existing_profissoes == 0:
        logger.info("Inicializando profissões...")
        profissoes_docs = [Profissao(**prof).dict() for prof in PROFISSOES_INICIAIS]
        await db.profissoes.insert_many(profissoes_docs)
        logger.info(f"Inseridas {len(profissoes_docs)} profissões")


# ==================== ROUTES ====================
@api_router.get("/")
async def root():
    return {"message": "PMC Vagas API - Sistema de Empregos Internacional", "version": "2.0.0"}


# ==================== PAÍSES ROUTES ====================
@api_router.get("/paises", response_model=List[PaisResponse])
async def get_paises():
    """Listar todos os países disponíveis"""
    paises = await db.paises.find({"ativo": True}).to_list(100)
    return [PaisResponse(**pais) for pais in paises]


@api_router.get("/paises/{pais_id}", response_model=PaisResponse)
async def get_pais(pais_id: str):
    """Obter detalhes de um país específico"""
    pais = await db.paises.find_one({"id": pais_id, "ativo": True})
    if not pais:
        raise HTTPException(status_code=404, detail="País não encontrado")
    return PaisResponse(**pais)


# ==================== PROFISSÕES ROUTES ====================
@api_router.get("/profissoes", response_model=List[ProfissaoResponse])
async def get_profissoes():
    """Listar todas as profissões disponíveis"""
    profissoes = await db.profissoes.find({"ativa": True}).sort("nome", 1).to_list(100)
    return [ProfissaoResponse(**prof) for prof in profissoes]


@api_router.get("/profissoes/categoria/{categoria}", response_model=List[ProfissaoResponse])
async def get_profissoes_por_categoria(categoria: str):
    """Listar profissões por categoria"""
    profissoes = await db.profissoes.find({
        "ativa": True, 
        "categoria": {"$regex": categoria, "$options": "i"}
    }).sort("nome", 1).to_list(100)
    return [ProfissaoResponse(**prof) for prof in profissoes]


@api_router.get("/profissoes/{profissao_id}", response_model=ProfissaoResponse)
async def get_profissao(profissao_id: str):
    """Obter detalhes de uma profissão específica"""
    profissao = await db.profissoes.find_one({"id": profissao_id, "ativa": True})
    if not profissao:
        raise HTTPException(status_code=404, detail="Profissão não encontrada")
    return ProfissaoResponse(**profissao)


# ==================== USUÁRIOS ROUTES ====================
@api_router.post("/usuarios/cadastro", response_model=UsuarioResponse)
async def criar_usuario(usuario_data: UsuarioCreate):
    """Cadastrar novo usuário (trabalhador ou empresário)"""
    # Verificar se email já existe
    existing_user = await db.usuarios.find_one({"email": usuario_data.email})
    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email já cadastrado no sistema"
        )
    
    # Verificar se país existe
    pais = await db.paises.find_one({"id": usuario_data.pais_id, "ativo": True})
    if not pais:
        raise HTTPException(status_code=400, detail="País não válido")
    
    # Criar usuário
    password_hash = hash_password(usuario_data.password)
    usuario = Usuario(
        nome=usuario_data.nome,
        email=usuario_data.email,
        telefone=usuario_data.telefone,
        tipo=usuario_data.tipo,
        pais_id=usuario_data.pais_id,
        password_hash=password_hash
    )
    
    # Inserir no banco
    await db.usuarios.insert_one(usuario.dict())
    
    return UsuarioResponse(**usuario.dict())


@api_router.post("/usuarios/login", response_model=Token)
async def login_usuario(login_data: LoginRequest):
    """Login de usuário"""
    # Buscar usuário
    usuario = await db.usuarios.find_one({"email": login_data.email, "ativo": True})
    if not usuario:
        raise HTTPException(
            status_code=401,
            detail="Email ou senha incorretos"
        )
    
    # Verificar senha
    if not verify_password(login_data.password, usuario["password_hash"]):
        raise HTTPException(
            status_code=401,
            detail="Email ou senha incorretos"
        )
    
    # Criar token JWT
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": usuario["email"]}, expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer"}


@api_router.get("/usuarios/me", response_model=UsuarioResponse)
async def get_me(current_user: UsuarioResponse = Depends(get_current_user)):
    """Obter dados do usuário atual"""
    return current_user


@api_router.get("/usuarios/{usuario_id}", response_model=UsuarioResponse)
async def get_usuario(usuario_id: str):
    """Obter dados de um usuário"""
    usuario = await db.usuarios.find_one({"id": usuario_id, "ativo": True})
    if not usuario:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    return UsuarioResponse(**usuario)


# ==================== PERFIL TRABALHADOR ROUTES ====================
@api_router.post("/perfil/trabalhador", response_model=PerfilTrabalhadorResponse)
async def criar_perfil_trabalhador(
    perfil_data: PerfilTrabalhadorCreate,
    current_user: UsuarioResponse = Depends(get_current_trabalhador)
):
    """Criar perfil de trabalhador"""
    # Verificar se já tem perfil
    existing_perfil = await db.perfis_trabalhador.find_one({"usuario_id": current_user.id})
    if existing_perfil:
        raise HTTPException(status_code=400, detail="Perfil de trabalhador já existe")
    
    # Verificar se profissões existem
    for prof_id in perfil_data.profissao_ids:
        profissao = await db.profissoes.find_one({"id": prof_id, "ativa": True})
        if not profissao:
            raise HTTPException(status_code=400, detail=f"Profissão {prof_id} não encontrada")
    
    # Criar perfil
    perfil = PerfilTrabalhador(
        usuario_id=current_user.id,
        **perfil_data.dict()
    )
    
    # Inserir no banco
    await db.perfis_trabalhador.insert_one(perfil.dict())
    
    return PerfilTrabalhadorResponse(**perfil.dict())


@api_router.get("/perfil/trabalhador/me", response_model=PerfilTrabalhadorResponse)
async def get_meu_perfil_trabalhador(current_user: UsuarioResponse = Depends(get_current_trabalhador)):
    """Obter meu perfil de trabalhador"""
    perfil = await db.perfis_trabalhador.find_one({"usuario_id": current_user.id})
    if not perfil:
        raise HTTPException(status_code=404, detail="Perfil de trabalhador não encontrado")
    return PerfilTrabalhadorResponse(**perfil)


@api_router.put("/perfil/trabalhador/me", response_model=PerfilTrabalhadorResponse)
async def atualizar_perfil_trabalhador(
    perfil_update: PerfilTrabalhadorUpdate,
    current_user: UsuarioResponse = Depends(get_current_trabalhador)
):
    """Atualizar meu perfil de trabalhador"""
    # Buscar perfil existente
    perfil = await db.perfis_trabalhador.find_one({"usuario_id": current_user.id})
    if not perfil:
        raise HTTPException(status_code=404, detail="Perfil de trabalhador não encontrado")
    
    # Preparar dados para atualização
    update_data = perfil_update.dict(exclude_unset=True)
    if update_data:
        update_data["updated_at"] = datetime.utcnow()
        
        # Verificar profissões se foram fornecidas
        if "profissao_ids" in update_data:
            for prof_id in update_data["profissao_ids"]:
                profissao = await db.profissoes.find_one({"id": prof_id, "ativa": True})
                if not profissao:
                    raise HTTPException(status_code=400, detail=f"Profissão {prof_id} não encontrada")
        
        # Atualizar
        await db.perfis_trabalhador.update_one(
            {"usuario_id": current_user.id},
            {"$set": update_data}
        )
    
    # Retornar perfil atualizado
    perfil_atualizado = await db.perfis_trabalhador.find_one({"usuario_id": current_user.id})
    return PerfilTrabalhadorResponse(**perfil_atualizado)


# ==================== PERFIL EMPRESÁRIO ROUTES ====================
@api_router.post("/perfil/empresario", response_model=PerfilEmpresarioResponse)
async def criar_perfil_empresario(
    perfil_data: PerfilEmpresarioCreate,
    current_user: UsuarioResponse = Depends(get_current_empresario)
):
    """Criar perfil de empresário"""
    # Verificar se já tem perfil
    existing_perfil = await db.perfis_empresario.find_one({"usuario_id": current_user.id})
    if existing_perfil:
        raise HTTPException(status_code=400, detail="Perfil de empresário já existe")
    
    # Criar perfil
    perfil = PerfilEmpresario(
        usuario_id=current_user.id,
        **perfil_data.dict()
    )
    
    # Inserir no banco
    await db.perfis_empresario.insert_one(perfil.dict())
    
    return PerfilEmpresarioResponse(**perfil.dict())


@api_router.get("/perfil/empresario/me", response_model=PerfilEmpresarioResponse)
async def get_meu_perfil_empresario(current_user: UsuarioResponse = Depends(get_current_empresario)):
    """Obter meu perfil de empresário"""
    perfil = await db.perfis_empresario.find_one({"usuario_id": current_user.id})
    if not perfil:
        raise HTTPException(status_code=404, detail="Perfil de empresário não encontrado")
    return PerfilEmpresarioResponse(**perfil)


@api_router.put("/perfil/empresario/me", response_model=PerfilEmpresarioResponse)
async def atualizar_perfil_empresario(
    perfil_update: PerfilEmpresarioUpdate,
    current_user: UsuarioResponse = Depends(get_current_empresario)
):
    """Atualizar meu perfil de empresário"""
    # Buscar perfil existente
    perfil = await db.perfis_empresario.find_one({"usuario_id": current_user.id})
    if not perfil:
        raise HTTPException(status_code=404, detail="Perfil de empresário não encontrado")
    
    # Preparar dados para atualização
    update_data = perfil_update.dict(exclude_unset=True)
    if update_data:
        update_data["updated_at"] = datetime.utcnow()
        
        # Atualizar
        await db.perfis_empresario.update_one(
            {"usuario_id": current_user.id},
            {"$set": update_data}
        )
    
    # Retornar perfil atualizado
    perfil_atualizado = await db.perfis_empresario.find_one({"usuario_id": current_user.id})
    return PerfilEmpresarioResponse(**perfil_atualizado)


# ==================== BUSCA ROUTES ====================
@api_router.get("/busca/trabalhadores")
async def buscar_trabalhadores(
    profissao_id: Optional[str] = None,
    pais_id: Optional[str] = None,
    experiencia_min: Optional[int] = None,
    disponibilidade: Optional[str] = None,
    banco_talentos: Optional[bool] = None,
    limit: Optional[int] = 20
):
    """Buscar trabalhadores com filtros"""
    # Filtro base - apenas perfis visíveis
    match_filter = {"visivel_empresarios": True}
    
    if profissao_id:
        match_filter["profissao_ids"] = profissao_id
    
    if disponibilidade:
        match_filter["disponibilidade"] = disponibilidade
        
    if experiencia_min:
        match_filter["experiencia_anos"] = {"$gte": experiencia_min}
        
    if banco_talentos is not None:
        match_filter["banco_talentos_ativo"] = banco_talentos
    
    # Buscar perfis de trabalhadores
    perfis = await db.perfis_trabalhador.find(match_filter).to_list(limit or 100)
    
    # Buscar dados dos usuários
    result = []
    for perfil in perfis:
        usuario = await db.usuarios.find_one({"id": perfil["usuario_id"], "ativo": True})
        if usuario:
            # Filtro por país se especificado
            if pais_id and usuario["pais_id"] != pais_id:
                continue
                
            # Remover campos sensíveis do usuário
            usuario_safe = {
                "id": usuario["id"],
                "nome": usuario["nome"],
                "telefone": usuario["telefone"],
                "pais_id": usuario["pais_id"],
                "tipo": usuario["tipo"]
            }
            
            # Combinar dados do perfil com dados do usuário
            trabalhador = {
                "perfil_id": perfil["id"],
                "usuario": usuario_safe,
                "profissao_ids": perfil["profissao_ids"],
                "experiencia_anos": perfil["experiencia_anos"],
                "descricao": perfil["descricao"],
                "disponibilidade": perfil["disponibilidade"],
                "salario_minimo": perfil.get("salario_minimo"),
                "banco_talentos_ativo": perfil["banco_talentos_ativo"],
                "habilidades": perfil.get("habilidades", [])
            }
            result.append(trabalhador)
    
    return result


@api_router.get("/busca/empresarios")
async def buscar_empresarios(
    setor: Optional[str] = None,
    pais_id: Optional[str] = None,
    tamanho_empresa: Optional[str] = None,
    limit: Optional[int] = 20
):
    """Buscar empresários com filtros"""
    # Filtro base
    match_filter = {}
    
    if setor:
        match_filter["setor"] = {"$regex": setor, "$options": "i"}
        
    if tamanho_empresa:
        match_filter["tamanho_empresa"] = tamanho_empresa
    
    # Buscar perfis de empresários
    perfis = await db.perfis_empresario.find(match_filter).to_list(limit or 100)
    
    # Buscar dados dos usuários
    result = []
    for perfil in perfis:
        usuario = await db.usuarios.find_one({"id": perfil["usuario_id"], "ativo": True})
        if usuario:
            # Filtro por país se especificado
            if pais_id and usuario["pais_id"] != pais_id:
                continue
                
            # Remover campos sensíveis do usuário
            usuario_safe = {
                "id": usuario["id"],
                "nome": usuario["nome"],
                "telefone": usuario["telefone"],
                "pais_id": usuario["pais_id"],
                "tipo": usuario["tipo"]
            }
            
            # Combinar dados do perfil com dados do usuário
            empresario = {
                "perfil_id": perfil["id"],
                "usuario": usuario_safe,
                "nome_empresa": perfil["nome_empresa"],
                "setor": perfil["setor"],
                "descricao_empresa": perfil["descricao_empresa"],
                "website": perfil.get("website", ""),
                "tamanho_empresa": perfil.get("tamanho_empresa", ""),
                "ano_fundacao": perfil.get("ano_fundacao")
            }
            result.append(empresario)
    
    return result


# ==================== STATS ROUTES ====================
@api_router.get("/stats/geral")
async def get_stats_geral():
    """Estatísticas gerais da plataforma"""
    total_usuarios = await db.usuarios.count_documents({"ativo": True})
    total_trabalhadores = await db.usuarios.count_documents({"ativo": True, "tipo": "trabalhador"})
    total_empresarios = await db.usuarios.count_documents({"ativo": True, "tipo": "empresario"})
    total_vagas = await db.vagas.count_documents({"status": "ativa"}) if "vagas" in await db.list_collection_names() else 0
    total_paises = await db.paises.count_documents({"ativo": True})
    total_profissoes = await db.profissoes.count_documents({"ativa": True})
    
    # Stats de perfis
    total_perfis_trabalhador = await db.perfis_trabalhador.count_documents({}) if "perfis_trabalhador" in await db.list_collection_names() else 0
    total_perfis_empresario = await db.perfis_empresario.count_documents({}) if "perfis_empresario" in await db.list_collection_names() else 0
    
    return {
        "total_usuarios": total_usuarios,
        "total_trabalhadores": total_trabalhadores,
        "total_empresarios": total_empresarios,
        "total_vagas_ativas": total_vagas,
        "total_paises": total_paises,
        "total_profissoes": total_profissoes,
        "total_perfis_trabalhador": total_perfis_trabalhador,
        "total_perfis_empresario": total_perfis_empresario
    }


@api_router.get("/dashboard/trabalhador")
async def get_dashboard_trabalhador(current_user: UsuarioResponse = Depends(get_current_trabalhador)):
    """Dashboard para trabalhador"""
    # Buscar perfil
    perfil = await db.perfis_trabalhador.find_one({"usuario_id": current_user.id})
    
    # Stats básicas
    stats = {
        "tem_perfil": perfil is not None,
        "banco_talentos_ativo": perfil.get("banco_talentos_ativo", False) if perfil else False,
        "total_candidaturas": 0,  # Será implementado na próxima fase
        "candidaturas_pendentes": 0,
        "plano_ativo": current_user.plano_ativo,
        "plano_expira": current_user.plano_expira
    }
    
    return stats


@api_router.get("/dashboard/empresario")
async def get_dashboard_empresario(current_user: UsuarioResponse = Depends(get_current_empresario)):
    """Dashboard para empresário"""
    # Buscar perfil
    perfil = await db.perfis_empresario.find_one({"usuario_id": current_user.id})
    
    # Stats básicas
    stats = {
        "tem_perfil": perfil is not None,
        "total_vagas": 0,  # Será implementado na próxima fase
        "vagas_ativas": 0,
        "total_candidaturas": 0,
        "plano_ativo": current_user.plano_ativo,
        "plano_expira": current_user.plano_expira
    }
    
    return stats


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# ==================== EVENTS ====================
@app.on_event("startup")
async def startup_event():
    logger.info("Iniciando PMC Vagas API v2.0...")
    await init_database()
    logger.info("PMC Vagas API v2.0 iniciada com sucesso!")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()