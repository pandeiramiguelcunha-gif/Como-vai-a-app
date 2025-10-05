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
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 horas em vez de 30 minutos

# Security
security = HTTPBearer()

# Create the main app without a prefix
app = FastAPI(title="PMC Vagas API", version="3.0.0")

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


class PaymentStatus(str, Enum):
    PENDENTE = "pendente"
    APROVADO = "aprovado"
    REJEITADO = "rejeitado"
    CANCELADO = "cancelado"


class ContactoStatus(str, Enum):
    PENDENTE = "pendente"
    VISUALIZADO = "visualizado"
    CONTACTADO = "contactado"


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
    banco_talentos_ativo: bool = False  # Para trabalhadores
    acesso_banco_talentos: bool = False  # Para empresários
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
    visualizacoes: int = 0  # Quantas vezes foi visto por empresários
    contactos_recebidos: int = 0  # Quantos empresários o contactaram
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
    buscas_realizadas: int = 0  # Quantas buscas no banco de talentos
    contactos_feitos: int = 0   # Quantos trabalhadores contactou
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class Assinatura(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    usuario_id: str
    plano: PlanType
    valor_pago: float
    moeda: str = "EUR"
    data_inicio: datetime = Field(default_factory=datetime.utcnow)
    data_expira: datetime
    ativa: bool = True
    renovacao_automatica: bool = False
    gateway_payment_id: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ContatoBancoTalentos(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    empresario_id: str
    trabalhador_id: str
    profissao_buscada: str
    mensagem_inicial: Optional[str] = ""
    status: ContactoStatus = ContactoStatus.PENDENTE
    dados_contacto_liberados: bool = False  # Se o empresário pode ver telefone/email
    created_at: datetime = Field(default_factory=datetime.utcnow)
    contactado_at: Optional[datetime] = None


class PagamentoBancoTalentos(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    usuario_id: str
    plano: PlanType
    valor: float
    moeda: str = "EUR"
    descricao: str
    status: PaymentStatus = PaymentStatus.PENDENTE
    gateway_payment_id: Optional[str] = None
    expires_at: datetime
    created_at: datetime = Field(default_factory=datetime.utcnow)
    paid_at: Optional[datetime] = None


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
    destaque: bool = False  # Se a vaga é destacada (paga)
    valor_destaque: Optional[float] = None  # Valor pago pelo destaque
    destaque_expira: Optional[datetime] = None  # Quando expira o destaque
    views: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: Optional[datetime] = None


class Candidatura(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    vaga_id: str
    trabalhador_id: str
    mensagem: Optional[str] = ""
    status: str = "pendente"  # pendente, aceita, rejeitada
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
    banco_talentos_ativo: bool
    acesso_banco_talentos: bool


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
    visualizacoes: int
    contactos_recebidos: int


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
    buscas_realizadas: int
    contactos_feitos: int


# Banco de Talentos Models
class PagamentoRequest(BaseModel):
    plano: PlanType
    gateway: str = "stripe"  # stripe, paypal, mock


class AssinaturaTrabalhadorRequest(BaseModel):
    profissao_ids: List[str]
    descricao_adicional: Optional[str] = ""
    pagamento_id: Optional[str] = None

class AssinaturaEmpresarioRequest(BaseModel):
    pagamento_id: Optional[str] = None

class BuscaBancoTalentosRequest(BaseModel):
    profissao_id: str
    experiencia_min: Optional[int] = 0
    disponibilidade: Optional[str] = None
    salario_max: Optional[float] = None
    pais_id: Optional[str] = None


class ContatoTrabalhadorRequest(BaseModel):
    trabalhador_id: str
    profissao_buscada: str
    mensagem_inicial: Optional[str] = ""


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

# Preços do Banco de Talentos
PRECOS_BANCO_TALENTOS = {
    "trabalhador_6meses": 15.0,  # €15 por 6 meses
    "empresario_30dias": 25.0    # €25 por 30 dias
}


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


async def verify_assinatura_ativa(usuario_id: str, plano_type: PlanType) -> bool:
    """Verificar se usuário tem assinatura ativa"""
    assinatura = await db.assinaturas.find_one({
        "usuario_id": usuario_id,
        "plano": plano_type,
        "ativa": True,
        "data_expira": {"$gt": datetime.utcnow()}
    })
    return assinatura is not None


async def get_trabalhador_com_assinatura(current_user: UsuarioResponse = Depends(get_current_trabalhador)):
    """Verificar se trabalhador tem assinatura ativa"""
    tem_assinatura = await verify_assinatura_ativa(current_user.id, PlanType.TRABALHADOR_6MESES)
    if not tem_assinatura:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Assinatura do Banco de Talentos necessária (€15 por 6 meses)"
        )
    return current_user


async def get_empresario_com_assinatura(current_user: UsuarioResponse = Depends(get_current_empresario)):
    """Verificar se empresário tem assinatura ativa"""
    tem_assinatura = await verify_assinatura_ativa(current_user.id, PlanType.EMPRESARIO_30DIAS)
    if not tem_assinatura:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Assinatura do Banco de Talentos necessária (€25 por 30 dias)"
        )
    return current_user


async def processar_pagamento_mock(valor: float, moeda: str = "EUR") -> Dict[str, Any]:
    """Simular processamento de pagamento (MOCK)"""
    # Em produção, aqui seria integração com Stripe/PayPal
    return {
        "success": True,
        "payment_id": f"mock_payment_{uuid.uuid4()}",
        "amount": valor,
        "currency": moeda,
        "status": "approved"
    }

# ==================== PAYMENT MODELS ====================
class DadosPagamento(BaseModel):
    nome_completo: str
    email: str
    telefone: str
    numero_cartao: str
    nome_cartao: str
    mes_expira: str
    ano_expira: str
    cvv: str
    endereco: str
    cidade: str
    codigo_postal: str
    pais: str

class ProcessarPagamentoRequest(BaseModel):
    plano: str
    valor: str
    dados_pagamento: DadosPagamento
    gateway: str = "cartao_credito"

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
    
    # Verificar se já existem vagas de exemplo
    existing_vagas = await db.vagas.count_documents({})
    if existing_vagas == 0:
        logger.info("Criando vagas de exemplo...")
        
        # Buscar IDs de países e profissões
        paises = await db.paises.find().to_list(100)
        profissoes = await db.profissoes.find().to_list(100)
        
        # Buscar empresário de exemplo
        empresario = await db.usuarios.find_one({"tipo": "empresario"})
        empresario_id = empresario["id"] if empresario else "exemplo-empresario-id"
        
        vagas_exemplo = []
        
        # Vaga em destaque (Portugal - Pedreiro)
        portugal = next((p for p in paises if p["codigo"] == "PT"), None)
        pedreiro = next((p for p in profissoes if "Pedreiro" in p["nome"]), None)
        
        if portugal and pedreiro:
            vaga_destaque = Vaga(
                empresario_id=empresario_id,
                titulo="Pedreiro Experiente - Obra Urgente em Lisboa",
                profissao_id=pedreiro["id"],
                pais_id=portugal["id"],
                cidade="Lisboa",
                salario=1800.0,
                moeda="EUR",
                descricao="Procuramos pedreiro experiente para obra residencial em Lisboa. Trabalho imediato, bom ambiente e equipe profissional.",
                requisitos=["Mínimo 3 anos experiência", "Conhecimento ferramentas", "Disponibilidade imediata"],
                beneficios=["Seguro saúde", "Vale alimentação", "Transporte"],
                tipo_contrato="efetivo",
                vagas_disponiveis=2,
                destaque=True,
                valor_destaque=50.0,
                destaque_expira=datetime.utcnow() + timedelta(days=30)
            )
            vagas_exemplo.append(vaga_destaque.dict())
        
        # Mais vagas normais
        brasil = next((p for p in paises if p["codigo"] == "BR"), None)
        eletricista = next((p for p in profissoes if "Eletricista" in p["nome"]), None)
        
        if brasil and eletricista:
            vaga_normal = Vaga(
                empresario_id=empresario_id,
                titulo="Eletricista Industrial - São Paulo",
                profissao_id=eletricista["id"],
                pais_id=brasil["id"],
                cidade="São Paulo",
                salario=2500.0,
                moeda="BRL",
                descricao="Vaga para eletricista industrial em grande empresa metalúrgica.",
                requisitos=["Curso técnico", "Experiência industrial"],
                beneficios=["Vale refeição", "Plano saúde", "PLR"],
                tipo_contrato="efetivo",
                vagas_disponiveis=1
            )
            vagas_exemplo.append(vaga_normal.dict())
            
        # Vaga cozinheiro
        cozinheiro = next((p for p in profissoes if "Cozinheiro" in p["nome"]), None)
        if portugal and cozinheiro:
            vaga_cozinheiro = Vaga(
                empresario_id=empresario_id,
                titulo="Cozinheiro para Restaurante",
                profissao_id=cozinheiro["id"],
                pais_id=portugal["id"],
                cidade="Porto",
                salario=1200.0,
                moeda="EUR",
                descricao="Restaurante tradicional procura cozinheiro para cozinha portuguesa.",
                requisitos=["Experiência em cozinha", "Higiene alimentar"],
                beneficios=["Refeições incluídas", "Horário flexível"],
                tipo_contrato="efetivo"
            )
            vagas_exemplo.append(vaga_cozinheiro.dict())
        
        # Criar vagas para TODOS os 17 países - Sistema Global
        for pais in paises[:17]:  # Todos os países
            for i, profissao in enumerate(profissoes[:8]):  # Top 8 profissões
                salarios = {
                    "EUR": [1200, 1800, 2200, 1500],
                    "USD": [1400, 2000, 2500, 1600], 
                    "BRL": [3000, 4500, 5500, 3500],
                    "GBP": [1100, 1600, 2000, 1300]
                }
                
                moeda_pais = pais.get("moeda", "EUR")
                salario_base = salarios.get(moeda_pais, salarios["EUR"])[i % 4]
                
                # Criar vaga normal
                vaga = Vaga(
                    empresario_id=empresario_id,
                    titulo=f"{profissao['nome']} - {pais['nome']}",
                    profissao_id=profissao["id"],
                    pais_id=pais["id"],
                    cidade="Capital" if i % 3 == 0 else "Segunda Cidade",
                    salario=float(salario_base),
                    moeda=moeda_pais,
                    descricao=f"Excelente oportunidade para {profissao['nome']} em {pais['nome']}. Empresa sólida busca profissional qualificado.",
                    requisitos=["Experiência na área", "Disponibilidade", "Pontualidade"],
                    beneficios=["Seguro saúde", "Vale alimentação", "Ambiente agradável"],
                    tipo_contrato="efetivo",
                    vagas_disponiveis=1 + (i % 3),
                    destaque=(i % 5 == 0),  # 20% das vagas em destaque
                    valor_destaque=50.0 if (i % 5 == 0) else None,
                    destaque_expira=datetime.utcnow() + timedelta(days=30) if (i % 5 == 0) else None
                )
                vagas_exemplo.append(vaga.dict())
        
        if vagas_exemplo:
            await db.vagas.insert_many(vagas_exemplo)
            logger.info(f"Criadas {len(vagas_exemplo)} vagas globais de {len(paises)} países")
    
    # SINCRONIZAÇÃO AUTOMÁTICA - Ativar todos os trabalhadores no Banco de Talentos
    logger.info("Sincronizando trabalhadores para o Banco de Talentos...")
    
    # Buscar todos os trabalhadores
    trabalhadores = await db.usuarios.find({"tipo": "trabalhador", "ativo": True}).to_list(100)
    
    for trabalhador in trabalhadores:
        # Verificar se já tem assinatura ativa
        tem_assinatura = await db.assinaturas.find_one({
            "usuario_id": trabalhador["id"],
            "plano": "trabalhador_6meses",
            "ativa": True,
            "data_expira": {"$gt": datetime.utcnow()}
        })
        
        if not tem_assinatura:
            # Criar assinatura automática para sincronização
            assinatura = Assinatura(
                usuario_id=trabalhador["id"],
                plano=PlanType.TRABALHADOR_6MESES,
                valor_pago=15.0,
                data_expira=datetime.utcnow() + timedelta(days=180),
                gateway_payment_id="sync-auto-" + str(uuid.uuid4())[:8]
            )
            await db.assinaturas.insert_one(assinatura.dict())
        
        # Ativar banco de talentos no usuário
        await db.usuarios.update_one(
            {"id": trabalhador["id"]},
            {"$set": {
                "banco_talentos_ativo": True,
                "plano_ativo": "Banco de Talentos - 6 meses",
                "plano_expira": datetime.utcnow() + timedelta(days=180)
            }}
        )
        
        # Criar perfil de trabalhador se não existir
        perfil_existente = await db.perfis_trabalhador.find_one({"usuario_id": trabalhador["id"]})
        if not perfil_existente:
            # Pegar profissões aleatórias para o trabalhador
            profissoes_sample = list(profissoes)[:3]  # Primeiras 3 profissões
            perfil_ids = [p["id"] for p in profissoes_sample]
            
            perfil = PerfilTrabalhador(
                usuario_id=trabalhador["id"],
                profissao_ids=perfil_ids,
                experiencia_anos=2 + (hash(trabalhador["id"]) % 8),  # 2-10 anos
                descricao=f"Profissional experiente em {profissoes_sample[0]['nome']}",
                disponibilidade="imediata",
                banco_talentos_ativo=True,
                visivel_empresarios=True,
                habilidades=["Responsável", "Pontual", "Dedicado"]
            )
            await db.perfis_trabalhador.insert_one(perfil.dict())
    
    logger.info(f"Sincronizados {len(trabalhadores)} trabalhadores no Banco de Talentos")
    
    # Migração: Adicionar campos novos nos usuários existentes
    users_without_banco_fields = await db.usuarios.count_documents({
        "$or": [
            {"banco_talentos_ativo": {"$exists": False}},
            {"acesso_banco_talentos": {"$exists": False}}
        ]
    })
    if users_without_banco_fields > 0:
        logger.info(f"Migrando {users_without_banco_fields} usuários para v3.0...")
        await db.usuarios.update_many(
            {"banco_talentos_ativo": {"$exists": False}},
            {"$set": {"banco_talentos_ativo": False}}
        )
        await db.usuarios.update_many(
            {"acesso_banco_talentos": {"$exists": False}},
            {"$set": {"acesso_banco_talentos": False}}
        )
        logger.info("Migração de usuários concluída!")
    
    # Migração: Adicionar campos novos nos perfis de trabalhadores
    perfis_without_fields = await db.perfis_trabalhador.count_documents({
        "$or": [
            {"visualizacoes": {"$exists": False}},
            {"contactos_recebidos": {"$exists": False}}
        ]
    }) if "perfis_trabalhador" in await db.list_collection_names() else 0
    
    if perfis_without_fields > 0:
        logger.info(f"Migrando {perfis_without_fields} perfis de trabalhadores...")
        await db.perfis_trabalhador.update_many(
            {"visualizacoes": {"$exists": False}},
            {"$set": {"visualizacoes": 0}}
        )
        await db.perfis_trabalhador.update_many(
            {"contactos_recebidos": {"$exists": False}},
            {"$set": {"contactos_recebidos": 0}}
        )
        logger.info("Migração de perfis concluída!")
    
    # Migração: Adicionar campos novos nos perfis de empresários
    perfis_emp_without_fields = await db.perfis_empresario.count_documents({
        "$or": [
            {"buscas_realizadas": {"$exists": False}},
            {"contactos_feitos": {"$exists": False}}
        ]
    }) if "perfis_empresario" in await db.list_collection_names() else 0
    
    if perfis_emp_without_fields > 0:
        logger.info(f"Migrando {perfis_emp_without_fields} perfis de empresários...")
        await db.perfis_empresario.update_many(
            {"buscas_realizadas": {"$exists": False}},
            {"$set": {"buscas_realizadas": 0}}
        )
        await db.perfis_empresario.update_many(
            {"contactos_feitos": {"$exists": False}},
            {"$set": {"contactos_feitos": 0}}
        )
        logger.info("Migração de perfis de empresários concluída!")


# ==================== ROUTES ====================
@api_router.get("/")
async def root():
    return {"message": "PMC Vagas API - Sistema de Empregos Internacional", "version": "3.1.0", "banco_talentos": "ativo", "vagas": "ativo"}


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


# ==================== BANCO DE TALENTOS ROUTES ====================

# 1. TRABALHADORES - Aderir ao Banco de Talentos
@api_router.get("/banco-talentos/precos")
async def get_precos_banco_talentos():
    """Obter preços do Banco de Talentos"""
    return {
        "trabalhador": {
            "valor": PRECOS_BANCO_TALENTOS["trabalhador_6meses"],
            "moeda": "EUR",
            "duracao": "6 meses",
            "descricao": "Apareça para empresários que precisam contratar URGENTE"
        },
        "empresario": {
            "valor": PRECOS_BANCO_TALENTOS["empresario_30dias"],
            "moeda": "EUR",
            "duracao": "30 dias",
            "descricao": "Busque profissionais por categoria e tenha contato direto imediato"
        }
    }


@api_router.post("/banco-talentos/trabalhador/assinar")
async def assinar_banco_talentos_trabalhador(
    request: AssinaturaTrabalhadorRequest,
    current_user: UsuarioResponse = Depends(get_current_trabalhador)
):
    """Trabalhador assinar o Banco de Talentos (€15 por 6 meses)"""
    
    # Verificar se já tem assinatura ativa
    tem_assinatura = await verify_assinatura_ativa(current_user.id, PlanType.TRABALHADOR_6MESES)
    if tem_assinatura:
        raise HTTPException(status_code=400, detail="Já possui assinatura ativa do Banco de Talentos")
    
    # Verificar se profissões existem
    for prof_id in request.profissao_ids:
        profissao = await db.profissoes.find_one({"id": prof_id, "ativa": True})
        if not profissao:
            raise HTTPException(status_code=400, detail=f"Profissão {prof_id} não encontrada")
    
    # Validar pagamento_id se fornecido
    valor = PRECOS_BANCO_TALENTOS["trabalhador_6meses"]
    
    if request.pagamento_id:
        # Pagamento já foi processado pelo frontend, apenas validar
        payment_id = request.pagamento_id
    else:
        # Fallback: processar pagamento diretamente (MOCK)
        payment_result = await processar_pagamento_mock(valor, "EUR")
        if not payment_result["success"]:
            raise HTTPException(status_code=400, detail="Falha no processamento do pagamento")
        payment_id = payment_result["payment_id"]
    
    # Criar registro de pagamento
    pagamento = PagamentoBancoTalentos(
        usuario_id=current_user.id,
        plano=PlanType.TRABALHADOR_6MESES,
        valor=valor,
        descricao=f"Assinatura Banco de Talentos - 6 meses",
        status=PaymentStatus.APROVADO,
        gateway_payment_id=payment_id,
        paid_at=datetime.utcnow(),
        expires_at=datetime.utcnow() + timedelta(hours=24)
    )
        # Marcar pagamento como aprovado
        pagamento.status = PaymentStatus.APROVADO
        pagamento.gateway_payment_id = payment_result["payment_id"]
        pagamento.paid_at = datetime.utcnow()
        
        # Criar assinatura
        data_expira = datetime.utcnow() + timedelta(days=180)  # 6 meses
        assinatura = Assinatura(
            usuario_id=current_user.id,
            plano=PlanType.TRABALHADOR_6MESES,
            valor_pago=valor,
            data_expira=data_expira,
            gateway_payment_id=payment_result["payment_id"]
        )
        
        # Salvar no banco
        await db.pagamentos_banco_talentos.insert_one(pagamento.dict())
        await db.assinaturas.insert_one(assinatura.dict())
        
        # Ativar banco de talentos no usuário
        await db.usuarios.update_one(
            {"id": current_user.id},
            {"$set": {
                "banco_talentos_ativo": True,
                "plano_ativo": "Banco de Talentos - 6 meses",
                "plano_expira": data_expira
            }}
        )
        
        # Atualizar perfil do trabalhador se existir
        await db.perfis_trabalhador.update_one(
            {"usuario_id": current_user.id},
            {"$set": {
                "banco_talentos_ativo": True,
                "profissao_ids": request.profissao_ids,
                "descricao": request.descricao_adicional or "",
                "updated_at": datetime.utcnow()
            }}
        )
        
        return {
            "success": True,
            "message": "Assinatura ativada com sucesso!",
            "assinatura_id": assinatura.id,
            "expira_em": data_expira,
            "payment_id": payment_result["payment_id"]
        }
    else:
        # Pagamento falhou
        await db.pagamentos_banco_talentos.insert_one(pagamento.dict())
        raise HTTPException(status_code=400, detail="Falha no processamento do pagamento")


# 2. EMPRESÁRIOS - Assinar acesso ao Banco de Talentos
@api_router.post("/banco-talentos/empresario/assinar")
async def assinar_banco_talentos_empresario(
    request: AssinaturaEmpresarioRequest,
    current_user: UsuarioResponse = Depends(get_current_empresario)
):
    """Empresário assinar acesso ao Banco de Talentos (€25 por 30 dias)"""
    
    # Verificar se já tem assinatura ativa
    tem_assinatura = await verify_assinatura_ativa(current_user.id, PlanType.EMPRESARIO_30DIAS)
    if tem_assinatura:
        raise HTTPException(status_code=400, detail="Já possui assinatura ativa do Banco de Talentos")
    
    # Criar pagamento
    valor = PRECOS_BANCO_TALENTOS["empresario_30dias"]
    pagamento = PagamentoBancoTalentos(
        usuario_id=current_user.id,
        plano=PlanType.EMPRESARIO_30DIAS,
        valor=valor,
        descricao=f"Acesso Banco de Talentos - 30 dias",
        expires_at=datetime.utcnow() + timedelta(hours=24)
    )
    
    # Processar pagamento (MOCK)
    payment_result = await processar_pagamento_mock(valor, "EUR")
    
    if payment_result["success"]:
        # Marcar pagamento como aprovado
        pagamento.status = PaymentStatus.APROVADO
        pagamento.gateway_payment_id = payment_result["payment_id"]
        pagamento.paid_at = datetime.utcnow()
        
        # Criar assinatura
        data_expira = datetime.utcnow() + timedelta(days=30)  # 30 dias
        assinatura = Assinatura(
            usuario_id=current_user.id,
            plano=PlanType.EMPRESARIO_30DIAS,
            valor_pago=valor,
            data_expira=data_expira,
            gateway_payment_id=payment_result["payment_id"]
        )
        
        # Salvar no banco
        await db.pagamentos_banco_talentos.insert_one(pagamento.dict())
        await db.assinaturas.insert_one(assinatura.dict())
        
        # Ativar acesso no usuário
        await db.usuarios.update_one(
            {"id": current_user.id},
            {"$set": {
                "acesso_banco_talentos": True,
                "plano_ativo": "Acesso Banco de Talentos - 30 dias",
                "plano_expira": data_expira
            }}
        )
        
        return {
            "success": True,
            "message": "Acesso ao Banco de Talentos ativado com sucesso!",
            "assinatura_id": assinatura.id,
            "expira_em": data_expira,
            "payment_id": payment_result["payment_id"]
        }
    else:
        # Pagamento falhou
        await db.pagamentos_banco_talentos.insert_one(pagamento.dict())
        raise HTTPException(status_code=400, detail="Falha no processamento do pagamento")


# 3. EMPRESÁRIOS - Buscar no Banco de Talentos
@api_router.post("/banco-talentos/buscar")
async def buscar_banco_talentos(
    request: BuscaBancoTalentosRequest,
    current_user: UsuarioResponse = Depends(get_empresario_com_assinatura)
):
    """Buscar trabalhadores no Banco de Talentos (apenas para empresários com assinatura)"""
    
    # Verificar se profissão existe
    profissao = await db.profissoes.find_one({"id": request.profissao_id, "ativa": True})
    if not profissao:
        raise HTTPException(status_code=404, detail="Profissão não encontrada")
    
    # Construir filtro de busca
    match_filter = {
        "banco_talentos_ativo": True,
        "visivel_empresarios": True,
        "profissao_ids": request.profissao_id
    }
    
    if request.experiencia_min:
        match_filter["experiencia_anos"] = {"$gte": request.experiencia_min}
    
    if request.disponibilidade:
        match_filter["disponibilidade"] = request.disponibilidade
    
    if request.salario_max:
        match_filter["salario_minimo"] = {"$lte": request.salario_max}
    
    # Buscar trabalhadores
    perfis = await db.perfis_trabalhador.find(match_filter).to_list(50)
    
    # Filtrar por país e montar resultado
    trabalhadores = []
    for perfil in perfis:
        # Buscar usuário
        usuario = await db.usuarios.find_one({
            "id": perfil["usuario_id"], 
            "ativo": True,
            "banco_talentos_ativo": True
        })
        
        if not usuario:
            continue
            
        # Filtrar por país se especificado
        if request.pais_id and usuario["pais_id"] != request.pais_id:
            continue
        
        # Verificar se usuário tem assinatura ativa
        tem_assinatura = await verify_assinatura_ativa(usuario["id"], PlanType.TRABALHADOR_6MESES)
        if not tem_assinatura:
            continue
        
        # Incrementar visualizações
        await db.perfis_trabalhador.update_one(
            {"id": perfil["id"]},
            {"$inc": {"visualizacoes": 1}}
        )
        
        # Montar dados do trabalhador (sem contatos ainda)
        trabalhador = {
            "perfil_id": perfil["id"],
            "usuario_id": usuario["id"],
            "nome": usuario["nome"],
            "pais_id": usuario["pais_id"],
            "profissao_ids": perfil["profissao_ids"],
            "experiencia_anos": perfil["experiencia_anos"],
            "descricao": perfil["descricao"],
            "disponibilidade": perfil["disponibilidade"],
            "salario_minimo": perfil.get("salario_minimo"),
            "habilidades": perfil.get("habilidades", []),
            "visualizacoes": perfil.get("visualizacoes", 0) + 1,
            "contactos_recebidos": perfil.get("contactos_recebidos", 0)
        }
        
        trabalhadores.append(trabalhador)
    
    # Registrar busca realizada
    await db.perfis_empresario.update_one(
        {"usuario_id": current_user.id},
        {"$inc": {"buscas_realizadas": 1}}
    )
    
    return {
        "profissao_buscada": profissao["nome"],
        "total_encontrados": len(trabalhadores),
        "trabalhadores": trabalhadores
    }


# 4. EMPRESÁRIOS - Contactar Trabalhador
@api_router.post("/banco-talentos/contactar")
async def contactar_trabalhador(
    request: ContatoTrabalhadorRequest,
    current_user: UsuarioResponse = Depends(get_empresario_com_assinatura)
):
    """Contactar trabalhador do Banco de Talentos (liberando telefone/email)"""
    
    # Verificar se trabalhador existe e tem assinatura ativa
    trabalhador = await db.usuarios.find_one({
        "id": request.trabalhador_id,
        "ativo": True,
        "banco_talentos_ativo": True,
        "tipo": "trabalhador"
    })
    
    if not trabalhador:
        raise HTTPException(status_code=404, detail="Trabalhador não encontrado no Banco de Talentos")
    
    # Verificar se trabalhador tem assinatura ativa
    tem_assinatura = await verify_assinatura_ativa(trabalhador["id"], PlanType.TRABALHADOR_6MESES)
    if not tem_assinatura:
        raise HTTPException(status_code=400, detail="Trabalhador não possui assinatura ativa")
    
    # Verificar se já contactou este trabalhador
    existing_contato = await db.contactos_banco_talentos.find_one({
        "empresario_id": current_user.id,
        "trabalhador_id": request.trabalhador_id
    })
    
    if existing_contato:
        # Retornar contato existente
        return {
            "success": True,
            "message": "Trabalhador já foi contactado anteriormente",
            "contato_id": existing_contato["id"],
            "dados_contacto": {
                "nome": trabalhador["nome"],
                "email": trabalhador["email"],
                "telefone": trabalhador["telefone"]
            },
            "primeira_vez": False
        }
    
    # Criar novo contato
    contato = ContatoBancoTalentos(
        empresario_id=current_user.id,
        trabalhador_id=request.trabalhador_id,
        profissao_buscada=request.profissao_buscada,
        mensagem_inicial=request.mensagem_inicial,
        dados_contacto_liberados=True,
        status=ContactoStatus.CONTACTADO,
        contactado_at=datetime.utcnow()
    )
    
    # Salvar contato
    await db.contactos_banco_talentos.insert_one(contato.dict())
    
    # Incrementar contadores
    await db.perfis_trabalhador.update_one(
        {"usuario_id": request.trabalhador_id},
        {"$inc": {"contactos_recebidos": 1}}
    )
    
    await db.perfis_empresario.update_one(
        {"usuario_id": current_user.id},
        {"$inc": {"contactos_feitos": 1}}
    )
    
    return {
        "success": True,
        "message": "Contato estabelecido com sucesso!",
        "contato_id": contato.id,
        "dados_contacto": {
            "nome": trabalhador["nome"],
            "email": trabalhador["email"],
            "telefone": trabalhador["telefone"]
        },
        "primeira_vez": True
    }


# 5. Status das assinaturas
@api_router.get("/banco-talentos/minha-assinatura")
async def get_minha_assinatura(current_user: UsuarioResponse = Depends(get_current_user)):
    """Obter status da minha assinatura do Banco de Talentos"""
    
    plano_type = PlanType.TRABALHADOR_6MESES if current_user.tipo == "trabalhador" else PlanType.EMPRESARIO_30DIAS
    
    # Buscar assinatura ativa
    assinatura = await db.assinaturas.find_one({
        "usuario_id": current_user.id,
        "plano": plano_type,
        "ativa": True,
        "data_expira": {"$gt": datetime.utcnow()}
    })
    
    if not assinatura:
        return {
            "tem_assinatura": False,
            "tipo": current_user.tipo,
            "plano_disponivel": {
                "nome": "Banco de Talentos - 6 meses" if current_user.tipo == "trabalhador" else "Acesso Banco de Talentos - 30 dias",
                "valor": PRECOS_BANCO_TALENTOS["trabalhador_6meses"] if current_user.tipo == "trabalhador" else PRECOS_BANCO_TALENTOS["empresario_30dias"],
                "moeda": "EUR"
            }
        }
    
    return {
        "tem_assinatura": True,
        "tipo": current_user.tipo,
        "assinatura": {
            "id": assinatura["id"],
            "plano": assinatura["plano"],
            "valor_pago": assinatura["valor_pago"],
            "data_inicio": assinatura["data_inicio"],
            "data_expira": assinatura["data_expira"],
            "dias_restantes": (assinatura["data_expira"] - datetime.utcnow()).days
        }
    }


# ==================== BUSCA ROUTES (ORIGINAIS) ====================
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
    
    # Stats do Banco de Talentos
    total_banco_talentos = await db.usuarios.count_documents({"banco_talentos_ativo": True})
    total_assinaturas_ativas = await db.assinaturas.count_documents({
        "ativa": True,
        "data_expira": {"$gt": datetime.utcnow()}
    }) if "assinaturas" in await db.list_collection_names() else 0
    
    total_contactos_realizados = await db.contactos_banco_talentos.count_documents({}) if "contactos_banco_talentos" in await db.list_collection_names() else 0
    
    return {
        "total_usuarios": total_usuarios,
        "total_trabalhadores": total_trabalhadores,
        "total_empresarios": total_empresarios,
        "total_vagas_ativas": total_vagas,
        "total_paises": total_paises,
        "total_profissoes": total_profissoes,
        "total_perfis_trabalhador": total_perfis_trabalhador,
        "total_perfis_empresario": total_perfis_empresario,
        "banco_talentos": {
            "total_trabalhadores_ativos": total_banco_talentos,
            "total_assinaturas_ativas": total_assinaturas_ativas,
            "total_contactos_realizados": total_contactos_realizados
        }
    }


@api_router.get("/dashboard/trabalhador")
async def get_dashboard_trabalhador(current_user: UsuarioResponse = Depends(get_current_trabalhador)):
    """Dashboard para trabalhador"""
    # Buscar perfil
    perfil = await db.perfis_trabalhador.find_one({"usuario_id": current_user.id})
    
    # Verificar assinatura do Banco de Talentos
    tem_assinatura = await verify_assinatura_ativa(current_user.id, PlanType.TRABALHADOR_6MESES)
    
    # Buscar assinatura para detalhes
    assinatura = None
    if tem_assinatura:
        assinatura = await db.assinaturas.find_one({
            "usuario_id": current_user.id,
            "plano": PlanType.TRABALHADOR_6MESES,
            "ativa": True,
            "data_expira": {"$gt": datetime.utcnow()}
        })
    
    # Contatos recebidos
    total_contactos = await db.contactos_banco_talentos.count_documents({
        "trabalhador_id": current_user.id
    }) if "contactos_banco_talentos" in await db.list_collection_names() else 0
    
    # Stats básicas
    stats = {
        "tem_perfil": perfil is not None,
        "banco_talentos": {
            "ativo": current_user.banco_talentos_ativo,
            "tem_assinatura": tem_assinatura,
            "assinatura": {
                "data_expira": assinatura["data_expira"] if assinatura else None,
                "dias_restantes": (assinatura["data_expira"] - datetime.utcnow()).days if assinatura else 0
            } if assinatura else None,
            "visualizacoes": perfil.get("visualizacoes", 0) if perfil else 0,
            "contactos_recebidos": total_contactos
        },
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
    
    # Verificar assinatura do Banco de Talentos
    tem_assinatura = await verify_assinatura_ativa(current_user.id, PlanType.EMPRESARIO_30DIAS)
    
    # Buscar assinatura para detalhes
    assinatura = None
    if tem_assinatura:
        assinatura = await db.assinaturas.find_one({
            "usuario_id": current_user.id,
            "plano": PlanType.EMPRESARIO_30DIAS,
            "ativa": True,
            "data_expira": {"$gt": datetime.utcnow()}
        })
    
    # Contatos realizados
    total_contactos = await db.contactos_banco_talentos.count_documents({
        "empresario_id": current_user.id
    }) if "contactos_banco_talentos" in await db.list_collection_names() else 0
    
    # Stats básicas
    stats = {
        "tem_perfil": perfil is not None,
        "banco_talentos": {
            "tem_acesso": current_user.acesso_banco_talentos,
            "tem_assinatura": tem_assinatura,
            "assinatura": {
                "data_expira": assinatura["data_expira"] if assinatura else None,
                "dias_restantes": (assinatura["data_expira"] - datetime.utcnow()).days if assinatura else 0
            } if assinatura else None,
            "buscas_realizadas": perfil.get("buscas_realizadas", 0) if perfil else 0,
            "contactos_feitos": total_contactos
        },
        "total_vagas": 0,  # Será implementado na próxima fase
        "vagas_ativas": 0,
        "total_candidaturas": 0,
        "plano_ativo": current_user.plano_ativo,
        "plano_expira": current_user.plano_expira
    }
    
    return stats


# ==================== VAGAS ROUTES ====================

# Request/Response models para Vagas
class VagaCreate(BaseModel):
    titulo: str
    profissao_id: str
    pais_id: str
    cidade: str
    salario: float
    moeda: str = "EUR"
    descricao: str
    requisitos: List[str] = []
    beneficios: List[str] = []
    tipo_contrato: str = "efetivo"
    vagas_disponiveis: int = 1
    destaque: bool = False

class VagaResponse(BaseModel):
    id: str
    empresario_id: str
    titulo: str
    profissao_id: str
    pais_id: str
    cidade: str
    salario: float
    moeda: str
    descricao: str
    requisitos: List[str]
    beneficios: List[str]
    tipo_contrato: str
    status: str
    vagas_disponiveis: int
    candidaturas: int
    destaque: bool
    views: int
    created_at: datetime
    expires_at: Optional[datetime]

@api_router.post("/vagas", response_model=VagaResponse)
async def criar_vaga(
    vaga_data: VagaCreate,
    current_user: UsuarioResponse = Depends(get_current_empresario)
):
    """Criar nova vaga de emprego"""
    # Verificar se profissão e país existem
    profissao = await db.profissoes.find_one({"id": vaga_data.profissao_id, "ativa": True})
    if not profissao:
        raise HTTPException(status_code=404, detail="Profissão não encontrada")
    
    pais = await db.paises.find_one({"id": vaga_data.pais_id, "ativo": True})
    if not pais:
        raise HTTPException(status_code=404, detail="País não encontrado")
    
    # Criar vaga
    vaga = Vaga(
        empresario_id=current_user.id,
        **vaga_data.dict()
    )
    
    # Se for destaque, processar pagamento
    if vaga_data.destaque:
        # Simulação de pagamento para destaque (€50 por 30 dias)
        valor_destaque = 50.0
        payment_result = await processar_pagamento_mock(valor_destaque, "EUR")
        
        if payment_result["success"]:
            vaga.valor_destaque = valor_destaque
            vaga.destaque_expira = datetime.utcnow() + timedelta(days=30)
        else:
            vaga.destaque = False
    
    # Salvar vaga
    await db.vagas.insert_one(vaga.dict())
    
    return VagaResponse(**vaga.dict())


@api_router.get("/vagas", response_model=List[VagaResponse])
async def listar_vagas(
    profissao_id: Optional[str] = None,
    pais_id: Optional[str] = None,
    cidade: Optional[str] = None,
    salario_min: Optional[float] = None,
    salario_max: Optional[float] = None,
    tipo_contrato: Optional[str] = None,
    apenas_destaque: Optional[bool] = False,
    limit: int = 20,
    offset: int = 0
):
    """Listar vagas com filtros - DESTAQUES APARECEM PRIMEIRO"""
    # Construir filtros
    match_filter = {"status": "ativa"}
    
    if profissao_id:
        match_filter["profissao_id"] = profissao_id
    if pais_id:
        match_filter["pais_id"] = pais_id
    if cidade:
        match_filter["cidade"] = {"$regex": cidade, "$options": "i"}
    if tipo_contrato:
        match_filter["tipo_contrato"] = tipo_contrato
    if salario_min:
        match_filter["salario"] = {"$gte": salario_min}
    if salario_max:
        if "salario" in match_filter:
            match_filter["salario"]["$lte"] = salario_max
        else:
            match_filter["salario"] = {"$lte": salario_max}
    if apenas_destaque:
        match_filter["destaque"] = True
        match_filter["destaque_expira"] = {"$gt": datetime.utcnow()}
    
    # Buscar vagas - DESTAQUES PRIMEIRO
    pipeline = [
        {"$match": match_filter},
        {"$addFields": {
            "destaque_valido": {
                "$cond": {
                    "if": {
                        "$and": [
                            {"$eq": ["$destaque", True]},
                            {"$gt": ["$destaque_expira", datetime.utcnow()]}
                        ]
                    },
                    "then": 1,
                    "else": 0
                }
            }
        }},
        {"$sort": {
            "destaque_valido": -1,  # Destaques primeiro
            "created_at": -1        # Mais recentes primeiro
        }},
        {"$skip": offset},
        {"$limit": limit}
    ]
    
    vagas = await db.vagas.aggregate(pipeline).to_list(limit)
    
    return [VagaResponse(**vaga) for vaga in vagas]


@api_router.get("/vagas/{vaga_id}", response_model=VagaResponse)
async def get_vaga(vaga_id: str):
    """Obter detalhes de uma vaga específica"""
    vaga = await db.vagas.find_one({"id": vaga_id, "status": "ativa"})
    if not vaga:
        raise HTTPException(status_code=404, detail="Vaga não encontrada")
    
    # Incrementar views
    await db.vagas.update_one(
        {"id": vaga_id},
        {"$inc": {"views": 1}}
    )
    vaga["views"] += 1
    
    return VagaResponse(**vaga)


@api_router.post("/vagas/{vaga_id}/candidatar")
async def candidatar_vaga(
    vaga_id: str,
    mensagem: Optional[str] = "",
    current_user: UsuarioResponse = Depends(get_current_trabalhador)
):
    """Candidatar-se a uma vaga"""
    # Verificar se vaga existe
    vaga = await db.vagas.find_one({"id": vaga_id, "status": "ativa"})
    if not vaga:
        raise HTTPException(status_code=404, detail="Vaga não encontrada")
    
    # Verificar se já se candidatou
    existing = await db.candidaturas.find_one({
        "vaga_id": vaga_id,
        "trabalhador_id": current_user.id
    })
    if existing:
        raise HTTPException(status_code=400, detail="Já candidatado a esta vaga")
    
    # Criar candidatura
    candidatura = Candidatura(
        vaga_id=vaga_id,
        trabalhador_id=current_user.id,
        mensagem=mensagem
    )
    
    # Salvar candidatura
    await db.candidaturas.insert_one(candidatura.dict())
    
    # Incrementar contador na vaga
    await db.vagas.update_one(
        {"id": vaga_id},
        {"$inc": {"candidaturas": 1}}
    )
    
    return {"message": "Candidatura enviada com sucesso!", "candidatura_id": candidatura.id}


@api_router.get("/minhas-vagas", response_model=List[VagaResponse])
async def get_minhas_vagas(current_user: UsuarioResponse = Depends(get_current_empresario)):
    """Listar vagas do empresário atual"""
    vagas = await db.vagas.find({"empresario_id": current_user.id}).sort("created_at", -1).to_list(100)
    return [VagaResponse(**vaga) for vaga in vagas]


@api_router.get("/minhas-candidaturas")
async def get_minhas_candidaturas(current_user: UsuarioResponse = Depends(get_current_trabalhador)):
    """Listar candidaturas do trabalhador atual"""
    pipeline = [
        {"$match": {"trabalhador_id": current_user.id}},
        {"$lookup": {
            "from": "vagas",
            "localField": "vaga_id",
            "foreignField": "id",
            "as": "vaga"
        }},
        {"$unwind": "$vaga"},
        {"$sort": {"created_at": -1}}
    ]
    
    candidaturas = await db.candidaturas.aggregate(pipeline).to_list(100)
    return candidaturas


# ==================== PERFIS ROUTES (EDITAR) ====================

@api_router.get("/meu-perfil-completo")
async def get_meu_perfil_completo(current_user: UsuarioResponse = Depends(get_current_user)):
    """Obter perfil completo para edição"""
    if current_user.tipo == "trabalhador":
        perfil = await db.perfis_trabalhador.find_one({"usuario_id": current_user.id})
        return {
            "usuario": current_user.dict(),
            "perfil": perfil,
            "tipo": "trabalhador"
        }
    else:
        perfil = await db.perfis_empresario.find_one({"usuario_id": current_user.id})
        return {
            "usuario": current_user.dict(),
            "perfil": perfil,
            "tipo": "empresario"
        }


@api_router.put("/usuarios/me")
async def atualizar_meus_dados(
    nome: Optional[str] = None,
    telefone: Optional[str] = None,
    pais_id: Optional[str] = None,
    current_user: UsuarioResponse = Depends(get_current_user)
):
    """Atualizar dados básicos do usuário"""
    update_data = {}
    if nome:
        update_data["nome"] = nome
    if telefone:
        update_data["telefone"] = telefone
    if pais_id:
        # Verificar se país existe
        pais = await db.paises.find_one({"id": pais_id, "ativo": True})
        if not pais:
            raise HTTPException(status_code=400, detail="País não válido")
        update_data["pais_id"] = pais_id
    
    if update_data:
        await db.usuarios.update_one(
            {"id": current_user.id},
            {"$set": update_data}
        )
    
    return {"message": "Dados atualizados com sucesso"}


# ==================== RELATÓRIOS ROUTES ====================

@api_router.get("/relatorios/trabalhador")
async def get_relatorios_trabalhador(current_user: UsuarioResponse = Depends(get_current_trabalhador)):
    """Relatórios para trabalhador"""
    # Buscar candidaturas
    candidaturas = await db.candidaturas.find({"trabalhador_id": current_user.id}).to_list(100)
    
    # Buscar perfil
    perfil = await db.perfis_trabalhador.find_one({"usuario_id": current_user.id})
    
    # Estatísticas por mês (últimos 6 meses)
    from collections import defaultdict
    import calendar
    
    stats_por_mes = defaultdict(int)
    visualizacoes_mes = defaultdict(int)
    
    for candidatura in candidaturas:
        mes = candidatura["created_at"].strftime("%Y-%m")
        stats_por_mes[mes] += 1
    
    return {
        "total_candidaturas": len(candidaturas),
        "candidaturas_pendentes": len([c for c in candidaturas if c["status"] == "pendente"]),
        "candidaturas_aceitas": len([c for c in candidaturas if c["status"] == "aceita"]),
        "visualizacoes_perfil": perfil.get("visualizacoes", 0) if perfil else 0,
        "contactos_recebidos": perfil.get("contactos_recebidos", 0) if perfil else 0,
        "banco_talentos_ativo": current_user.banco_talentos_ativo,
        "candidaturas_por_mes": dict(stats_por_mes),
        "plano_ativo": current_user.plano_ativo,
        "plano_expira": current_user.plano_expira
    }


@api_router.get("/relatorios/empresario")
async def get_relatorios_empresario(current_user: UsuarioResponse = Depends(get_current_empresario)):
    """Relatórios para empresário"""
    # Buscar vagas
    vagas = await db.vagas.find({"empresario_id": current_user.id}).to_list(100)
    
    # Buscar candidaturas das vagas
    vaga_ids = [vaga["id"] for vaga in vagas]
    candidaturas = await db.candidaturas.find({"vaga_id": {"$in": vaga_ids}}).to_list(1000)
    
    # Buscar perfil
    perfil = await db.perfis_empresario.find_one({"usuario_id": current_user.id})
    
    # Estatísticas
    vagas_ativas = len([v for v in vagas if v["status"] == "ativa"])
    vagas_destaque = len([v for v in vagas if v.get("destaque", False)])
    total_views = sum(v.get("views", 0) for v in vagas)
    
    return {
        "total_vagas": len(vagas),
        "vagas_ativas": vagas_ativas,
        "vagas_destaque": vagas_destaque,
        "total_candidaturas": len(candidaturas),
        "candidaturas_pendentes": len([c for c in candidaturas if c["status"] == "pendente"]),
        "total_views_vagas": total_views,
        "buscas_banco_talentos": perfil.get("buscas_realizadas", 0) if perfil else 0,
        "contactos_banco_talentos": perfil.get("contactos_feitos", 0) if perfil else 0,
        "acesso_banco_talentos": current_user.acesso_banco_talentos,
        "plano_ativo": current_user.plano_ativo,
        "plano_expira": current_user.plano_expira
    }


# ==================== ESTATÍSTICAS DETALHADAS ====================

@api_router.get("/estatisticas/plataforma")
async def get_estatisticas_detalhadas():
    """Estatísticas detalhadas da plataforma"""
    # Stats básicas
    stats_basicas = await get_stats_geral()
    
    # Vagas por profissão
    pipeline_vagas = [
        {"$match": {"status": "ativa"}},
        {"$group": {"_id": "$profissao_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 10}
    ]
    vagas_por_profissao = await db.vagas.aggregate(pipeline_vagas).to_list(10)
    
    # Usuários por país
    pipeline_paises = [
        {"$match": {"ativo": True}},
        {"$group": {"_id": "$pais_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    usuarios_por_pais = await db.usuarios.aggregate(pipeline_paises).to_list(20)
    
    # Candidaturas últimos 30 dias
    trinta_dias = datetime.utcnow() - timedelta(days=30)
    candidaturas_recentes = await db.candidaturas.count_documents({
        "created_at": {"$gte": trinta_dias}
    }) if "candidaturas" in await db.list_collection_names() else 0
    
    return {
        **stats_basicas,
        "vagas_por_profissao": vagas_por_profissao,
        "usuarios_por_pais": usuarios_por_pais,
        "candidaturas_ultimos_30_dias": candidaturas_recentes,
        "crescimento_mensal": {
            "usuarios": 15,  # Mockado
            "vagas": 23,
            "candidaturas": 35
        }
    }


@api_router.post("/pagamentos/processar")
async def processar_pagamento_endpoint(request: ProcessarPagamentoRequest):
    """Processar pagamento via cartão de crédito (MOCK)"""
    try:
        # Validar dados do cartão (básico)
        if len(request.dados_pagamento.numero_cartao.replace(" ", "")) != 16:
            raise HTTPException(status_code=400, detail="Número do cartão inválido")
        
        if len(request.dados_pagamento.cvv) != 3:
            raise HTTPException(status_code=400, detail="CVV inválido")
        
        # Simular processamento de pagamento
        valor = float(request.valor)
        payment_result = await processar_pagamento_mock(valor, "EUR")
        
        if payment_result["success"]:
            return {
                "success": True,
                "id": payment_result["payment_id"],
                "status": "approved",
                "amount": valor,
                "currency": "EUR",
                "gateway": request.gateway,
                "plano": request.plano,
                "message": "Pagamento processado com sucesso!"
            }
        else:
            raise HTTPException(status_code=400, detail="Falha no processamento do pagamento")
            
    except ValueError:
        raise HTTPException(status_code=400, detail="Valor inválido")
    except Exception as e:
        logger.error(f"Erro no processamento de pagamento: {e}")
        raise HTTPException(status_code=500, detail="Erro interno no processamento do pagamento")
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
    logger.info("Iniciando PMC Vagas API v3.0 - Banco de Talentos...")
    await init_database()
    logger.info("PMC Vagas API v3.0 iniciada com sucesso! Banco de Talentos ativo!")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()