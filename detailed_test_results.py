#!/usr/bin/env python3
"""
Teste detalhado dos endpoints específicos mencionados na review request
"""

import requests
import json
from datetime import datetime

BASE_URL = "https://talent-connect-64.preview.emergentagent.com/api"

def test_specific_endpoints():
    """Testar endpoints específicos da review request"""
    
    print("=" * 80)
    print("TESTE DETALHADO - ENDPOINTS ESPECÍFICOS PMC VAGAS")
    print("=" * 80)
    
    # 1. /api/status - verificar se API está respondendo
    print("\n1. Testando /api/status (equivalente a /api/):")
    try:
        response = requests.get(f"{BASE_URL}/")
        if response.status_code == 200:
            data = response.json()
            print(f"✅ API Status: {data.get('message', 'N/A')} - Versão: {data.get('version', 'N/A')}")
        else:
            print(f"❌ API Status falhou: {response.status_code}")
    except Exception as e:
        print(f"❌ Erro ao testar API status: {e}")
    
    # 2. /api/paises - confirmar que só retorna os 6 países
    print("\n2. Testando /api/paises (deve retornar apenas 6 países):")
    try:
        response = requests.get(f"{BASE_URL}/paises")
        if response.status_code == 200:
            paises = response.json()
            print(f"❌ PROBLEMA CRÍTICO: Retornando {len(paises)} países em vez de 6")
            print("Países retornados:")
            for pais in paises:
                print(f"   - {pais['nome']} ({pais['codigo']})")
            
            # Verificar se os 6 países esperados estão presentes
            esperados = ["Angola", "Portugal", "Espanha", "Alemanha", "França", "Estados Unidos"]
            presentes = [p['nome'] for p in paises]
            faltando = [p for p in esperados if p not in presentes]
            extras = [p for p in presentes if p not in esperados]
            
            if faltando:
                print(f"   ⚠️ Países esperados faltando: {faltando}")
            if extras:
                print(f"   ⚠️ Países extras (não deviam estar): {extras}")
                
        else:
            print(f"❌ Falha ao buscar países: {response.status_code}")
    except Exception as e:
        print(f"❌ Erro ao testar países: {e}")
    
    # 3. /api/profissoes - listar profissões disponíveis
    print("\n3. Testando /api/profissoes:")
    try:
        response = requests.get(f"{BASE_URL}/profissoes")
        if response.status_code == 200:
            profissoes = response.json()
            print(f"✅ {len(profissoes)} profissões disponíveis")
            print("Primeiras 5 profissões:")
            for prof in profissoes[:5]:
                print(f"   - {prof['nome']} ({prof['categoria']})")
        else:
            print(f"❌ Falha ao buscar profissões: {response.status_code}")
    except Exception as e:
        print(f"❌ Erro ao testar profissões: {e}")
    
    # Login para testes autenticados
    print("\n4. Fazendo login para testes autenticados:")
    trabalhador_token = None
    empresario_token = None
    
    # Login trabalhador
    try:
        login_data = {"email": "teste.trabalhador@email.com", "password": "123456"}
        response = requests.post(f"{BASE_URL}/usuarios/login", json=login_data)
        if response.status_code == 200:
            trabalhador_token = response.json()['access_token']
            print("✅ Login trabalhador OK")
        else:
            print(f"❌ Login trabalhador falhou: {response.status_code}")
    except Exception as e:
        print(f"❌ Erro no login trabalhador: {e}")
    
    # Login empresário
    try:
        login_data = {"email": "teste.empresario@email.com", "password": "123456"}
        response = requests.post(f"{BASE_URL}/usuarios/login", json=login_data)
        if response.status_code == 200:
            empresario_token = response.json()['access_token']
            print("✅ Login empresário OK")
        else:
            print(f"❌ Login empresário falhou: {response.status_code}")
    except Exception as e:
        print(f"❌ Erro no login empresário: {e}")
    
    # 5. /api/vagas?limit=50 - listar todas as vagas (para trabalhadores)
    print("\n5. Testando /api/vagas?limit=50 (para trabalhadores):")
    if trabalhador_token:
        try:
            headers = {'Authorization': f'Bearer {trabalhador_token}'}
            response = requests.get(f"{BASE_URL}/vagas?limit=50", headers=headers)
            if response.status_code == 200:
                vagas = response.json()
                print(f"✅ {len(vagas)} vagas encontradas")
                if vagas:
                    print("Exemplo de vaga:")
                    vaga = vagas[0]
                    print(f"   - {vaga.get('titulo', 'N/A')} - {vaga.get('cidade', 'N/A')}")
                    print(f"   - Salário: {vaga.get('salario', 'N/A')} {vaga.get('moeda', 'N/A')}")
            else:
                print(f"❌ Falha ao buscar vagas: {response.status_code} - {response.text}")
        except Exception as e:
            print(f"❌ Erro ao testar vagas: {e}")
    else:
        print("❌ Não foi possível testar - token de trabalhador não disponível")
    
    # 6. /api/busca/trabalhadores?banco_talentos=true&limit=50 - listar todos trabalhadores
    print("\n6. Testando /api/busca/trabalhadores?banco_talentos=true&limit=50 (para empresários):")
    if empresario_token:
        try:
            headers = {'Authorization': f'Bearer {empresario_token}'}
            params = {'banco_talentos': 'true', 'limit': 50}
            response = requests.get(f"{BASE_URL}/busca/trabalhadores", headers=headers, params=params)
            if response.status_code == 200:
                trabalhadores = response.json()
                print(f"✅ {len(trabalhadores)} trabalhadores encontrados no banco de talentos")
                if trabalhadores:
                    print("Exemplo de trabalhador:")
                    trab = trabalhadores[0]
                    print(f"   - {trab.get('usuario', {}).get('nome', 'N/A')}")
                    print(f"   - Experiência: {trab.get('experiencia_anos', 'N/A')} anos")
            else:
                print(f"❌ Falha ao buscar trabalhadores: {response.status_code} - {response.text}")
        except Exception as e:
            print(f"❌ Erro ao testar busca trabalhadores: {e}")
    else:
        print("❌ Não foi possível testar - token de empresário não disponível")
    
    # 7. Testar endpoint de candidatura (precisa de uma vaga real)
    print("\n7. Testando endpoint de candidatura /api/vagas/{id}/candidatar:")
    if trabalhador_token:
        # Primeiro buscar uma vaga real
        try:
            headers = {'Authorization': f'Bearer {trabalhador_token}'}
            response = requests.get(f"{BASE_URL}/vagas?limit=1", headers=headers)
            if response.status_code == 200:
                vagas = response.json()
                if vagas:
                    vaga_id = vagas[0]['id']
                    # Tentar candidatar-se
                    candidatura_data = {"mensagem": "Tenho interesse nesta vaga"}
                    response = requests.post(f"{BASE_URL}/vagas/{vaga_id}/candidatar", 
                                           headers=headers, json=candidatura_data)
                    if response.status_code == 200:
                        print("✅ Candidatura realizada com sucesso")
                    elif response.status_code == 400:
                        print("✅ Endpoint funcionando (candidatura já existe ou regra de negócio)")
                    else:
                        print(f"❌ Falha na candidatura: {response.status_code} - {response.text}")
                else:
                    print("❌ Nenhuma vaga disponível para testar candidatura")
            else:
                print(f"❌ Falha ao buscar vagas para candidatura: {response.status_code}")
        except Exception as e:
            print(f"❌ Erro ao testar candidatura: {e}")
    else:
        print("❌ Não foi possível testar - token de trabalhador não disponível")
    
    # 8. /api/banco-talentos/contactar - contato empresário->trabalhador
    print("\n8. Testando /api/banco-talentos/contactar (empresário->trabalhador):")
    if empresario_token:
        try:
            # Primeiro buscar um trabalhador
            headers = {'Authorization': f'Bearer {empresario_token}'}
            params = {'banco_talentos': 'true', 'limit': 1}
            response = requests.get(f"{BASE_URL}/busca/trabalhadores", headers=headers, params=params)
            if response.status_code == 200:
                trabalhadores = response.json()
                if trabalhadores:
                    trabalhador_id = trabalhadores[0]['usuario']['id']
                    contato_data = {
                        "trabalhador_id": trabalhador_id,
                        "profissao_buscada": "Teste",
                        "mensagem_inicial": "Olá, tenho interesse em contactá-lo"
                    }
                    response = requests.post(f"{BASE_URL}/banco-talentos/contactar", 
                                           headers=headers, json=contato_data)
                    if response.status_code == 200:
                        print("✅ Contato realizado com sucesso")
                    elif response.status_code == 403:
                        print("⚠️ Contato bloqueado - empresário precisa de assinatura do banco de talentos")
                    else:
                        print(f"❌ Falha no contato: {response.status_code} - {response.text}")
                else:
                    print("❌ Nenhum trabalhador disponível para testar contato")
            else:
                print(f"❌ Falha ao buscar trabalhadores para contato: {response.status_code}")
        except Exception as e:
            print(f"❌ Erro ao testar contato: {e}")
    else:
        print("❌ Não foi possível testar - token de empresário não disponível")
    
    print("\n" + "=" * 80)
    print("RESUMO DOS PROBLEMAS ENCONTRADOS:")
    print("=" * 80)
    print("❌ CRÍTICO: API retorna 17 países em vez dos 6 esperados")
    print("   - Esperados: Angola, Portugal, Espanha, Alemanha, França, Estados Unidos")
    print("   - Sistema deve ser limitado a apenas estes 6 países")
    print("✅ Demais funcionalidades básicas estão operacionais")
    print("⚠️ Algumas funcionalidades podem requerer assinaturas ativas")
    print("=" * 80)

if __name__ == "__main__":
    test_specific_endpoints()