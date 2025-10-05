#!/usr/bin/env python3
"""
Script para limpar o banco de dados e manter apenas os 6 países desejados
"""

import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
from pathlib import Path
from dotenv import load_dotenv

# Carregar variáveis de ambiente
ROOT_DIR = Path(__file__).parent / 'backend'
load_dotenv(ROOT_DIR / '.env')

# Conectar ao MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Os 6 países que devem ser mantidos
PAISES_PERMITIDOS = [
    {"nome": "Angola", "codigo": "AO", "bandeira": "🇦🇴", "moeda": "AOA"},
    {"nome": "Portugal", "codigo": "PT", "bandeira": "🇵🇹", "moeda": "EUR"},
    {"nome": "Espanha", "codigo": "ES", "bandeira": "🇪🇸", "moeda": "EUR"},
    {"nome": "Alemanha", "codigo": "DE", "bandeira": "🇩🇪", "moeda": "EUR"},
    {"nome": "França", "codigo": "FR", "bandeira": "🇫🇷", "moeda": "EUR"},
    {"nome": "Estados Unidos", "codigo": "US", "bandeira": "🇺🇸", "moeda": "USD"}
]

async def cleanup_database():
    """Limpar banco e manter apenas os 6 países"""
    print("🧹 Iniciando limpeza do banco de dados...")
    
    try:
        # 1. Buscar países atuais
        paises_atuais = await db.paises.find({}).to_list(100)
        print(f"📊 Países atuais no banco: {len(paises_atuais)}")
        
        # 2. Identificar países a manter e a remover
        codigos_permitidos = {p["codigo"] for p in PAISES_PERMITIDOS}
        paises_manter = []
        paises_remover = []
        
        for pais in paises_atuais:
            if pais["codigo"] in codigos_permitidos:
                paises_manter.append(pais)
            else:
                paises_remover.append(pais)
        
        print(f"✅ Países a manter: {len(paises_manter)}")
        print(f"❌ Países a remover: {len(paises_remover)}")
        
        # 3. Listar países que serão removidos
        if paises_remover:
            print("\n🗑️ Países que serão removidos:")
            for pais in paises_remover:
                print(f"   - {pais['nome']} ({pais['codigo']})")
        
        # 4. Remover países não desejados
        if paises_remover:
            ids_remover = [p["id"] for p in paises_remover]
            result = await db.paises.delete_many({"id": {"$in": ids_remover}})
            print(f"\n🗑️ Removidos {result.deleted_count} países do banco")
        
        # 5. Verificar se todos os países permitidos existem
        paises_finais = await db.paises.find({}).to_list(100)
        codigos_existentes = {p["codigo"] for p in paises_finais}
        
        for pais_permitido in PAISES_PERMITIDOS:
            if pais_permitido["codigo"] not in codigos_existentes:
                print(f"➕ Adicionando país faltante: {pais_permitido['nome']}")
                # Adicionar ID único
                import uuid
                pais_doc = {
                    "id": str(uuid.uuid4()),
                    "nome": pais_permitido["nome"],
                    "codigo": pais_permitido["codigo"],
                    "bandeira": pais_permitido["bandeira"],
                    "moeda": pais_permitido["moeda"],
                    "ativo": True,
                    "created_at": datetime.utcnow()
                }
                await db.paises.insert_one(pais_doc)
        
        # 6. Verificação final
        paises_finais = await db.paises.find({"ativo": True}).to_list(100)
        print(f"\n✅ Limpeza concluída!")
        print(f"📊 Total de países ativos no banco: {len(paises_finais)}")
        print("\n🌍 Países finais:")
        for pais in paises_finais:
            print(f"   - {pais['nome']} {pais['bandeira']} ({pais['codigo']} - {pais['moeda']})")
        
        # 7. Limpar dados relacionados (vagas e usuários de países removidos)
        if paises_remover:
            print("\n🧹 Limpando dados relacionados...")
            ids_paises_removidos = [p["id"] for p in paises_remover]
            
            # Remover vagas de países não permitidos
            vagas_result = await db.vagas.delete_many({"pais_id": {"$in": ids_paises_removidos}})
            print(f"   - Vagas removidas: {vagas_result.deleted_count}")
            
            # Marcar usuários de países removidos como inativos (em vez de deletar)
            usuarios_result = await db.usuarios.update_many(
                {"pais_id": {"$in": ids_paises_removidos}},
                {"$set": {"ativo": False}}
            )
            print(f"   - Usuários desativados: {usuarios_result.modified_count}")
            
    except Exception as e:
        print(f"❌ Erro durante limpeza: {e}")
        return False
    
    return True

async def main():
    """Função principal"""
    from datetime import datetime
    
    print("=" * 60)
    print("🚀 PMC VAGAS - LIMPEZA DE BANCO DE DADOS")
    print("=" * 60)
    print(f"⏰ Iniciado em: {datetime.now()}")
    
    success = await cleanup_database()
    
    if success:
        print(f"\n✅ Limpeza concluída com sucesso!")
        print(f"⏰ Finalizado em: {datetime.now()}")
    else:
        print(f"\n❌ Limpeza falhou!")
    
    # Fechar conexão
    client.close()

if __name__ == "__main__":
    asyncio.run(main())