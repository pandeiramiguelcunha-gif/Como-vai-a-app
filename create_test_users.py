#!/usr/bin/env python3
"""
Script para criar usuários de teste com assinaturas ativas
"""

import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
from pathlib import Path
from dotenv import load_dotenv
from datetime import datetime, timedelta
import uuid
import bcrypt

# Carregar variáveis de ambiente
ROOT_DIR = Path(__file__).parent / 'backend'
load_dotenv(ROOT_DIR / '.env')

# Conectar ao MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

def hash_password(password: str) -> str:
    """Hash password usando bcrypt"""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

async def create_test_users():
    """Criar usuários de teste com assinaturas ativas"""
    print("🧪 Criando usuários de teste com assinaturas...")
    
    try:
        # Buscar um país (Portugal)
        portugal = await db.paises.find_one({"codigo": "PT"})
        if not portugal:
            print("❌ País Portugal não encontrado")
            return False
            
        pais_id = portugal["id"]
        
        # Buscar uma profissão
        profissao = await db.profissoes.find_one({"nome": {"$regex": "Pedreiro"}})
        if not profissao:
            profissao = await db.profissoes.find_one({})
        
        profissao_id = profissao["id"] if profissao else str(uuid.uuid4())
        
        # 1. Criar/Atualizar Trabalhador de Teste
        trabalhador_email = "teste.trabalhador@email.com"
        existing_trabalhador = await db.usuarios.find_one({"email": trabalhador_email})
        
        if existing_trabalhador:
            trabalhador_id = existing_trabalhador["id"]
            print(f"✅ Trabalhador existente encontrado: {trabalhador_email}")
        else:
            trabalhador_id = str(uuid.uuid4())
            trabalhador_doc = {
                "id": trabalhador_id,
                "nome": "João Teste Trabalhador",
                "email": trabalhador_email,
                "telefone": "+351987654321",
                "tipo": "trabalhador",
                "pais_id": pais_id,
                "password_hash": hash_password("123456"),
                "ativo": True,
                "banco_talentos_ativo": True,
                "created_at": datetime.utcnow()
            }
            await db.usuarios.insert_one(trabalhador_doc)
            print(f"✅ Trabalhador criado: {trabalhador_email}")
        
        # Criar/atualizar perfil do trabalhador
        perfil_trabalhador = await db.perfis_trabalhador.find_one({"usuario_id": trabalhador_id})
        if not perfil_trabalhador:
            perfil_doc = {
                "id": str(uuid.uuid4()),
                "usuario_id": trabalhador_id,
                "profissao_ids": [profissao_id],
                "experiencia_anos": 5,
                "descricao": "Trabalhador experiente para testes",
                "disponibilidade": "imediata",
                "banco_talentos_ativo": True,
                "visivel_empresarios": True,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            }
            await db.perfis_trabalhador.insert_one(perfil_doc)
            print("✅ Perfil de trabalhador criado")
        
        # Criar assinatura ativa para o trabalhador
        assinatura_trabalhador = await db.assinaturas.find_one({"usuario_id": trabalhador_id, "ativa": True})
        if not assinatura_trabalhador:
            assinatura_doc = {
                "id": str(uuid.uuid4()),
                "usuario_id": trabalhador_id,
                "plano": "trabalhador_6meses",
                "valor_pago": 15.0,
                "moeda": "EUR",
                "data_inicio": datetime.utcnow(),
                "data_expira": datetime.utcnow() + timedelta(days=180),
                "ativa": True,
                "renovacao_automatica": False,
                "gateway_payment_id": "mock_payment_trabalhador",
                "created_at": datetime.utcnow()
            }
            await db.assinaturas.insert_one(assinatura_doc)
            print("✅ Assinatura de trabalhador criada (6 meses)")
        
        # 2. Criar/Atualizar Empresário de Teste
        empresario_email = "teste.empresario@email.com"
        existing_empresario = await db.usuarios.find_one({"email": empresario_email})
        
        if existing_empresario:
            empresario_id = existing_empresario["id"]
            print(f"✅ Empresário existente encontrado: {empresario_email}")
        else:
            empresario_id = str(uuid.uuid4())
            empresario_doc = {
                "id": empresario_id,
                "nome": "Maria Teste Empresário",
                "email": empresario_email,
                "telefone": "+351123456789",
                "tipo": "empresario",
                "pais_id": pais_id,
                "password_hash": hash_password("123456"),
                "ativo": True,
                "acesso_banco_talentos": True,
                "created_at": datetime.utcnow()
            }
            await db.usuarios.insert_one(empresario_doc)
            print(f"✅ Empresário criado: {empresario_email}")
        
        # Criar/atualizar perfil do empresário
        perfil_empresario = await db.perfis_empresario.find_one({"usuario_id": empresario_id})
        if not perfil_empresario:
            perfil_doc = {
                "id": str(uuid.uuid4()),
                "usuario_id": empresario_id,
                "nome_empresa": "Empresa Teste Ltda",
                "setor": "Construção",
                "descricao_empresa": "Empresa para testes do PMC Vagas",
                "tamanho_empresa": "pequena",
                "ano_fundacao": 2020,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            }
            await db.perfis_empresario.insert_one(perfil_doc)
            print("✅ Perfil de empresário criado")
        
        # Criar assinatura ativa para o empresário
        assinatura_empresario = await db.assinaturas.find_one({"usuario_id": empresario_id, "ativa": True})
        if not assinatura_empresario:
            assinatura_doc = {
                "id": str(uuid.uuid4()),
                "usuario_id": empresario_id,
                "plano": "empresario_30dias",
                "valor_pago": 25.0,
                "moeda": "EUR",
                "data_inicio": datetime.utcnow(),
                "data_expira": datetime.utcnow() + timedelta(days=30),
                "ativa": True,
                "renovacao_automatica": False,
                "gateway_payment_id": "mock_payment_empresario",
                "created_at": datetime.utcnow()
            }
            await db.assinaturas.insert_one(assinatura_doc)
            print("✅ Assinatura de empresário criada (30 dias)")
        
        print("\n✅ Usuários de teste configurados com sucesso!")
        print("📝 Dados para teste:")
        print(f"   Trabalhador: {trabalhador_email} / 123456")
        print(f"   Empresário: {empresario_email} / 123456")
        print("   Ambos com assinaturas ativas")
        
        return True
        
    except Exception as e:
        print(f"❌ Erro ao criar usuários de teste: {e}")
        return False

async def main():
    """Função principal"""
    print("=" * 60)
    print("🚀 PMC VAGAS - CRIAÇÃO DE USUÁRIOS DE TESTE")
    print("=" * 60)
    
    success = await create_test_users()
    
    if success:
        print(f"\n✅ Usuários de teste criados com sucesso!")
    else:
        print(f"\n❌ Falha na criação dos usuários de teste!")
    
    # Fechar conexão
    client.close()

if __name__ == "__main__":
    asyncio.run(main())