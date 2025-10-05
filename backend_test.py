#!/usr/bin/env python3
"""
PMC Vagas Backend Testing Suite
Teste completo dos endpoints críticos do sistema PMC Vagas simplificado
"""

import requests
import json
import sys
from datetime import datetime
from typing import Dict, Any, Optional

# Configuração da API
BASE_URL = "https://talent-connect-64.preview.emergentagent.com/api"

# Dados de teste conforme especificado
TEST_TRABALHADOR = {
    "email": "teste.trabalhador@email.com",
    "password": "123456",
    "nome": "João Silva Trabalhador",
    "telefone": "+351912345678",
    "tipo": "trabalhador"
}

TEST_EMPRESARIO = {
    "email": "teste.empresario@email.com", 
    "password": "123456",
    "nome": "Maria Santos Empresária",
    "telefone": "+351987654321",
    "tipo": "empresario"
}

# Países esperados (6 países suportados)
PAISES_ESPERADOS = [
    "Angola", "Portugal", "Espanha", "Alemanha", "França", "Estados Unidos"
]

class PMCVagasTestSuite:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        })
        self.trabalhador_token = None
        self.empresario_token = None
        self.paises = []
        self.profissoes = []
        self.test_results = []
        
    def log_test(self, test_name: str, success: bool, message: str, details: Any = None):
        """Log resultado do teste"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "timestamp": datetime.now().isoformat(),
            "details": details
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {message}")
        if details and not success:
            print(f"   Details: {details}")
    
    def make_request(self, method: str, endpoint: str, data: Dict = None, 
                    token: str = None, params: Dict = None) -> tuple:
        """Fazer requisição HTTP"""
        url = f"{BASE_URL}{endpoint}"
        headers = {}
        
        if token:
            headers['Authorization'] = f'Bearer {token}'
            
        try:
            if method.upper() == 'GET':
                response = self.session.get(url, headers=headers, params=params)
            elif method.upper() == 'POST':
                response = self.session.post(url, headers=headers, json=data)
            elif method.upper() == 'PUT':
                response = self.session.put(url, headers=headers, json=data)
            else:
                return False, f"Método {method} não suportado"
                
            return True, response
        except Exception as e:
            return False, f"Erro na requisição: {str(e)}"
    
    def test_api_status(self):
        """Teste 1: Verificar se API está respondendo"""
        success, response = self.make_request('GET', '/')
        
        if not success:
            self.log_test("API Status", False, f"Falha na conexão: {response}")
            return False
            
        if response.status_code == 200:
            try:
                data = response.json()
                if "PMC Vagas API" in data.get("message", ""):
                    self.log_test("API Status", True, f"API respondendo - Versão: {data.get('version', 'N/A')}")
                    return True
                else:
                    self.log_test("API Status", False, "Resposta inesperada da API", data)
                    return False
            except:
                self.log_test("API Status", False, "Resposta não é JSON válido")
                return False
        else:
            self.log_test("API Status", False, f"Status HTTP {response.status_code}")
            return False
    
    def test_paises_endpoint(self):
        """Teste 2: Verificar endpoint de países (apenas 6 países)"""
        success, response = self.make_request('GET', '/paises')
        
        if not success:
            self.log_test("Países Endpoint", False, f"Falha na requisição: {response}")
            return False
            
        if response.status_code == 200:
            try:
                self.paises = response.json()
                paises_nomes = [p['nome'] for p in self.paises]
                
                # Verificar se são exatamente os 6 países esperados
                if len(self.paises) == 6:
                    paises_corretos = all(nome in PAISES_ESPERADOS for nome in paises_nomes)
                    if paises_corretos:
                        self.log_test("Países Endpoint", True, f"6 países corretos retornados: {', '.join(paises_nomes)}")
                        return True
                    else:
                        self.log_test("Países Endpoint", False, f"Países incorretos. Esperados: {PAISES_ESPERADOS}, Recebidos: {paises_nomes}")
                        return False
                else:
                    self.log_test("Países Endpoint", False, f"Número incorreto de países. Esperados: 6, Recebidos: {len(self.paises)}")
                    return False
            except Exception as e:
                self.log_test("Países Endpoint", False, f"Erro ao processar resposta: {str(e)}")
                return False
        else:
            self.log_test("Países Endpoint", False, f"Status HTTP {response.status_code}")
            return False
    
    def test_profissoes_endpoint(self):
        """Teste 3: Verificar endpoint de profissões"""
        success, response = self.make_request('GET', '/profissoes')
        
        if not success:
            self.log_test("Profissões Endpoint", False, f"Falha na requisição: {response}")
            return False
            
        if response.status_code == 200:
            try:
                self.profissoes = response.json()
                if len(self.profissoes) > 0:
                    profissoes_nomes = [p['nome'] for p in self.profissoes[:5]]  # Primeiras 5
                    self.log_test("Profissões Endpoint", True, f"{len(self.profissoes)} profissões disponíveis. Exemplos: {', '.join(profissoes_nomes)}")
                    return True
                else:
                    self.log_test("Profissões Endpoint", False, "Nenhuma profissão retornada")
                    return False
            except Exception as e:
                self.log_test("Profissões Endpoint", False, f"Erro ao processar resposta: {str(e)}")
                return False
        else:
            self.log_test("Profissões Endpoint", False, f"Status HTTP {response.status_code}")
            return False
    
    def test_register_trabalhador(self):
        """Teste 4: Cadastro de trabalhador"""
        if not self.paises:
            self.log_test("Cadastro Trabalhador", False, "Países não carregados")
            return False
            
        # Usar Portugal como país padrão
        portugal = next((p for p in self.paises if p['nome'] == 'Portugal'), None)
        if not portugal:
            self.log_test("Cadastro Trabalhador", False, "Portugal não encontrado na lista de países")
            return False
            
        register_data = {
            **TEST_TRABALHADOR,
            "pais_id": portugal['id']
        }
        
        success, response = self.make_request('POST', '/usuarios/cadastro', register_data)
        
        if not success:
            self.log_test("Cadastro Trabalhador", False, f"Falha na requisição: {response}")
            return False
            
        if response.status_code == 200:
            try:
                data = response.json()
                if data.get('tipo') == 'trabalhador' and data.get('email') == TEST_TRABALHADOR['email']:
                    self.log_test("Cadastro Trabalhador", True, f"Trabalhador cadastrado: {data.get('nome')}")
                    return True
                else:
                    self.log_test("Cadastro Trabalhador", False, "Dados de resposta incorretos", data)
                    return False
            except Exception as e:
                self.log_test("Cadastro Trabalhador", False, f"Erro ao processar resposta: {str(e)}")
                return False
        elif response.status_code == 400:
            # Usuário já existe - isso é OK para nossos testes
            self.log_test("Cadastro Trabalhador", True, "Trabalhador já cadastrado (OK para teste)")
            return True
        else:
            self.log_test("Cadastro Trabalhador", False, f"Status HTTP {response.status_code}: {response.text}")
            return False
    
    def test_register_empresario(self):
        """Teste 5: Cadastro de empresário"""
        if not self.paises:
            self.log_test("Cadastro Empresário", False, "Países não carregados")
            return False
            
        # Usar Portugal como país padrão
        portugal = next((p for p in self.paises if p['nome'] == 'Portugal'), None)
        if not portugal:
            self.log_test("Cadastro Empresário", False, "Portugal não encontrado na lista de países")
            return False
            
        register_data = {
            **TEST_EMPRESARIO,
            "pais_id": portugal['id']
        }
        
        success, response = self.make_request('POST', '/usuarios/cadastro', register_data)
        
        if not success:
            self.log_test("Cadastro Empresário", False, f"Falha na requisição: {response}")
            return False
            
        if response.status_code == 200:
            try:
                data = response.json()
                if data.get('tipo') == 'empresario' and data.get('email') == TEST_EMPRESARIO['email']:
                    self.log_test("Cadastro Empresário", True, f"Empresário cadastrado: {data.get('nome')}")
                    return True
                else:
                    self.log_test("Cadastro Empresário", False, "Dados de resposta incorretos", data)
                    return False
            except Exception as e:
                self.log_test("Cadastro Empresário", False, f"Erro ao processar resposta: {str(e)}")
                return False
        elif response.status_code == 400:
            # Usuário já existe - isso é OK para nossos testes
            self.log_test("Cadastro Empresário", True, "Empresário já cadastrado (OK para teste)")
            return True
        else:
            self.log_test("Cadastro Empresário", False, f"Status HTTP {response.status_code}: {response.text}")
            return False
    
    def test_login_trabalhador(self):
        """Teste 6: Login de trabalhador"""
        login_data = {
            "email": TEST_TRABALHADOR['email'],
            "password": TEST_TRABALHADOR['password']
        }
        
        success, response = self.make_request('POST', '/usuarios/login', login_data)
        
        if not success:
            self.log_test("Login Trabalhador", False, f"Falha na requisição: {response}")
            return False
            
        if response.status_code == 200:
            try:
                data = response.json()
                if 'access_token' in data and data.get('token_type') == 'bearer':
                    self.trabalhador_token = data['access_token']
                    self.log_test("Login Trabalhador", True, "Login realizado com sucesso")
                    return True
                else:
                    self.log_test("Login Trabalhador", False, "Token não retornado", data)
                    return False
            except Exception as e:
                self.log_test("Login Trabalhador", False, f"Erro ao processar resposta: {str(e)}")
                return False
        else:
            self.log_test("Login Trabalhador", False, f"Status HTTP {response.status_code}: {response.text}")
            return False
    
    def test_login_empresario(self):
        """Teste 7: Login de empresário"""
        login_data = {
            "email": TEST_EMPRESARIO['email'],
            "password": TEST_EMPRESARIO['password']
        }
        
        success, response = self.make_request('POST', '/usuarios/login', login_data)
        
        if not success:
            self.log_test("Login Empresário", False, f"Falha na requisição: {response}")
            return False
            
        if response.status_code == 200:
            try:
                data = response.json()
                if 'access_token' in data and data.get('token_type') == 'bearer':
                    self.empresario_token = data['access_token']
                    self.log_test("Login Empresário", True, "Login realizado com sucesso")
                    return True
                else:
                    self.log_test("Login Empresário", False, "Token não retornado", data)
                    return False
            except Exception as e:
                self.log_test("Login Empresário", False, f"Erro ao processar resposta: {str(e)}")
                return False
        else:
            self.log_test("Login Empresário", False, f"Status HTTP {response.status_code}: {response.text}")
            return False
    
    def test_listar_vagas(self):
        """Teste 8: Listar todas as vagas (para trabalhadores)"""
        if not self.trabalhador_token:
            self.log_test("Listar Vagas", False, "Token de trabalhador não disponível")
            return False
            
        success, response = self.make_request('GET', '/vagas', params={'limit': 50}, token=self.trabalhador_token)
        
        if not success:
            self.log_test("Listar Vagas", False, f"Falha na requisição: {response}")
            return False
            
        if response.status_code == 200:
            try:
                vagas = response.json()
                if isinstance(vagas, list):
                    self.log_test("Listar Vagas", True, f"{len(vagas)} vagas encontradas")
                    return True
                else:
                    self.log_test("Listar Vagas", False, "Resposta não é uma lista", vagas)
                    return False
            except Exception as e:
                self.log_test("Listar Vagas", False, f"Erro ao processar resposta: {str(e)}")
                return False
        else:
            self.log_test("Listar Vagas", False, f"Status HTTP {response.status_code}: {response.text}")
            return False
    
    def test_buscar_trabalhadores(self):
        """Teste 9: Buscar trabalhadores no banco de talentos (para empresários)"""
        if not self.empresario_token:
            self.log_test("Buscar Trabalhadores", False, "Token de empresário não disponível")
            return False
            
        params = {
            'banco_talentos': 'true',
            'limit': 50
        }
        
        success, response = self.make_request('GET', '/busca/trabalhadores', params=params, token=self.empresario_token)
        
        if not success:
            self.log_test("Buscar Trabalhadores", False, f"Falha na requisição: {response}")
            return False
            
        if response.status_code == 200:
            try:
                trabalhadores = response.json()
                if isinstance(trabalhadores, list):
                    self.log_test("Buscar Trabalhadores", True, f"{len(trabalhadores)} trabalhadores encontrados no banco de talentos")
                    return True
                else:
                    self.log_test("Buscar Trabalhadores", False, "Resposta não é uma lista", trabalhadores)
                    return False
            except Exception as e:
                self.log_test("Buscar Trabalhadores", False, f"Erro ao processar resposta: {str(e)}")
                return False
        else:
            self.log_test("Buscar Trabalhadores", False, f"Status HTTP {response.status_code}: {response.text}")
            return False
    
    def test_mock_payment_system(self):
        """Teste 10: Verificar se sistema de pagamento mock funciona"""
        if not self.trabalhador_token:
            self.log_test("Sistema Pagamento Mock", False, "Token de trabalhador não disponível")
            return False
            
        # Testar preços do banco de talentos
        success, response = self.make_request('GET', '/banco-talentos/precos')
        
        if not success:
            self.log_test("Sistema Pagamento Mock", False, f"Falha na requisição: {response}")
            return False
            
        if response.status_code == 200:
            try:
                precos = response.json()
                if 'trabalhador' in precos and 'empresario' in precos:
                    trabalhador_preco = precos['trabalhador']['valor']
                    empresario_preco = precos['empresario']['valor']
                    self.log_test("Sistema Pagamento Mock", True, f"Preços: Trabalhador €{trabalhador_preco}, Empresário €{empresario_preco}")
                    return True
                else:
                    self.log_test("Sistema Pagamento Mock", False, "Estrutura de preços incorreta", precos)
                    return False
            except Exception as e:
                self.log_test("Sistema Pagamento Mock", False, f"Erro ao processar resposta: {str(e)}")
                return False
        else:
            self.log_test("Sistema Pagamento Mock", False, f"Status HTTP {response.status_code}: {response.text}")
            return False
    
    def test_jwt_authentication(self):
        """Teste 11: Verificar se autenticação JWT está funcionando"""
        if not self.trabalhador_token:
            self.log_test("Autenticação JWT", False, "Token de trabalhador não disponível")
            return False
            
        # Testar endpoint protegido
        success, response = self.make_request('GET', '/usuarios/me', token=self.trabalhador_token)
        
        if not success:
            self.log_test("Autenticação JWT", False, f"Falha na requisição: {response}")
            return False
            
        if response.status_code == 200:
            try:
                user_data = response.json()
                if user_data.get('email') == TEST_TRABALHADOR['email']:
                    self.log_test("Autenticação JWT", True, f"JWT funcionando - Usuário: {user_data.get('nome')}")
                    return True
                else:
                    self.log_test("Autenticação JWT", False, "Dados do usuário incorretos", user_data)
                    return False
            except Exception as e:
                self.log_test("Autenticação JWT", False, f"Erro ao processar resposta: {str(e)}")
                return False
        else:
            self.log_test("Autenticação JWT", False, f"Status HTTP {response.status_code}: {response.text}")
            return False

    def test_problema_candidatura(self):
        """TESTE ESPECÍFICO - PROBLEMA 1: Candidatura não funciona"""
        print("\n" + "="*60)
        print("🔍 TESTE ESPECÍFICO - PROBLEMA 1: CANDIDATURA NÃO FUNCIONA")
        print("="*60)
        
        if not self.trabalhador_token or not self.empresario_token:
            self.log_test("PROBLEMA 1 - Candidatura", False, "Tokens não disponíveis")
            return False
        
        # Passo 1: Listar vagas disponíveis
        print("📋 Passo 1: Listando vagas disponíveis...")
        success, response = self.make_request('GET', '/vagas', params={'limit': 10}, token=self.trabalhador_token)
        
        if not success:
            self.log_test("PROBLEMA 1 - Candidatura", False, f"Falha ao listar vagas: {response}")
            return False
            
        if response.status_code != 200:
            self.log_test("PROBLEMA 1 - Candidatura", False, f"Erro ao listar vagas - Status: {response.status_code}")
            return False
        
        try:
            vagas = response.json()
            if not isinstance(vagas, list) or len(vagas) == 0:
                self.log_test("PROBLEMA 1 - Candidatura", False, "Nenhuma vaga disponível para teste")
                return False
            
            print(f"✅ {len(vagas)} vagas encontradas")
            
            # Passo 2: Criar uma nova vaga para testar candidatura
            print("🏗️  Passo 2: Criando nova vaga para teste de candidatura...")
            
            # Buscar profissão e país para criar vaga
            if not self.profissoes or not self.paises:
                # Carregar se não estiver carregado
                success, response = self.make_request('GET', '/profissoes')
                if success and response.status_code == 200:
                    self.profissoes = response.json()
                    
                success, response = self.make_request('GET', '/paises')
                if success and response.status_code == 200:
                    self.paises = response.json()
            
            if not self.profissoes or not self.paises:
                self.log_test("PROBLEMA 1 - Candidatura", False, "Não foi possível carregar profissões/países")
                return False
            
            # Criar nova vaga
            nova_vaga_data = {
                "titulo": f"Vaga Teste Candidatura - {datetime.now().strftime('%H:%M:%S')}",
                "profissao_id": self.profissoes[0]['id'],
                "pais_id": self.paises[0]['id'],
                "cidade": "Lisboa",
                "salario": 1500.0,
                "moeda": "EUR",
                "descricao": "Vaga criada especificamente para testar o sistema de candidaturas",
                "requisitos": ["Teste", "Disponibilidade"],
                "beneficios": ["Teste"],
                "tipo_contrato": "efetivo",
                "vagas_disponiveis": 1
            }
            
            success, response = self.make_request('POST', '/vagas', nova_vaga_data, token=self.empresario_token)
            
            if not success or response.status_code not in [200, 201]:
                print(f"⚠️  Não foi possível criar nova vaga. Testando com vagas existentes...")
                # Tentar com vagas existentes
                vaga_teste = vagas[0]
                vaga_id = vaga_teste.get('id')
                vaga_titulo = vaga_teste.get('titulo', 'Sem título')
            else:
                # Usar nova vaga criada
                nova_vaga = response.json()
                vaga_id = nova_vaga.get('id')
                vaga_titulo = nova_vaga.get('titulo', 'Nova Vaga')
                print(f"✅ Nova vaga criada: {vaga_titulo}")
            
            print(f"🎯 Passo 3: Tentando candidatar-se à vaga: {vaga_titulo}")
            print(f"   ID da vaga: {vaga_id}")
            
            # Passo 3: Tentar se candidatar
            candidatura_data = {
                "mensagem": "Tenho interesse nesta vaga e acredito que meu perfil se adequa aos requisitos."
            }
            
            success, response = self.make_request('POST', f'/vagas/{vaga_id}/candidatar', 
                                                candidatura_data, token=self.trabalhador_token)
            
            if not success:
                self.log_test("PROBLEMA 1 - Candidatura", False, f"Falha na requisição de candidatura: {response}")
                return False
            
            print(f"📤 Status da candidatura: {response.status_code}")
            
            if response.status_code == 200 or response.status_code == 201:
                try:
                    result = response.json()
                    print(f"✅ Resposta da candidatura: {result}")
                    
                    # Verificar se candidatura foi criada
                    if result.get('success') or 'candidatura' in str(result).lower():
                        self.log_test("PROBLEMA 1 - Candidatura", True, 
                                    f"✅ CANDIDATURA FUNCIONANDO! Candidatura realizada com sucesso para vaga: {vaga_titulo}")
                        return True
                    else:
                        self.log_test("PROBLEMA 1 - Candidatura", False, 
                                    f"❌ Candidatura não confirmada. Resposta: {result}")
                        return False
                        
                except Exception as e:
                    self.log_test("PROBLEMA 1 - Candidatura", False, 
                                f"❌ Erro ao processar resposta da candidatura: {str(e)}")
                    return False
            elif response.status_code == 400:
                try:
                    error_detail = response.json() if response.text else {"error": "Sem detalhes"}
                    error_msg = error_detail.get('detail', str(error_detail))
                    
                    if "Já candidatado" in error_msg:
                        # Este é um comportamento esperado - sistema está funcionando corretamente
                        self.log_test("PROBLEMA 1 - Candidatura", True, 
                                    f"✅ CANDIDATURA FUNCIONANDO! Sistema previne candidaturas duplicadas corretamente. Erro: {error_msg}")
                        return True
                    else:
                        self.log_test("PROBLEMA 1 - Candidatura", False, 
                                    f"❌ CANDIDATURA FALHOU! Status: {response.status_code}, Erro: {error_detail}")
                        return False
                except:
                    error_detail = {"error": response.text}
                    self.log_test("PROBLEMA 1 - Candidatura", False, 
                                f"❌ CANDIDATURA FALHOU! Status: {response.status_code}, Erro: {error_detail}")
                    return False
            else:
                try:
                    error_detail = response.json() if response.text else {"error": "Sem detalhes"}
                except:
                    error_detail = {"error": response.text}
                    
                self.log_test("PROBLEMA 1 - Candidatura", False, 
                            f"❌ CANDIDATURA FALHOU! Status: {response.status_code}, Erro: {error_detail}")
                return False
                
        except Exception as e:
            self.log_test("PROBLEMA 1 - Candidatura", False, f"❌ Erro inesperado: {str(e)}")
            return False

    def test_problema_contato(self):
        """TESTE ESPECÍFICO - PROBLEMA 2: Contato não funciona"""
        print("\n" + "="*60)
        print("🔍 TESTE ESPECÍFICO - PROBLEMA 2: CONTATO NÃO FUNCIONA")
        print("="*60)
        
        if not self.empresario_token:
            self.log_test("PROBLEMA 2 - Contato", False, "Token de empresário não disponível")
            return False
        
        # Passo 1: Listar trabalhadores no banco de talentos
        print("👥 Passo 1: Listando trabalhadores no banco de talentos...")
        params = {
            'banco_talentos': 'true',
            'limit': 10
        }
        
        success, response = self.make_request('GET', '/busca/trabalhadores', params=params, token=self.empresario_token)
        
        if not success:
            self.log_test("PROBLEMA 2 - Contato", False, f"Falha ao listar trabalhadores: {response}")
            return False
            
        if response.status_code != 200:
            self.log_test("PROBLEMA 2 - Contato", False, f"Erro ao listar trabalhadores - Status: {response.status_code}")
            return False
        
        try:
            trabalhadores = response.json()
            if not isinstance(trabalhadores, list) or len(trabalhadores) == 0:
                self.log_test("PROBLEMA 2 - Contato", False, "Nenhum trabalhador disponível no banco de talentos")
                return False
            
            print(f"✅ {len(trabalhadores)} trabalhadores encontrados no banco de talentos")
            
            # Passo 2: Selecionar primeiro trabalhador para contato
            trabalhador_teste = trabalhadores[0]
            trabalhador_id = trabalhador_teste.get('usuario_id') or trabalhador_teste.get('usuario', {}).get('id')
            trabalhador_nome = trabalhador_teste.get('usuario', {}).get('nome') or trabalhador_teste.get('nome', 'Sem nome')
            
            if not trabalhador_id:
                self.log_test("PROBLEMA 2 - Contato", False, "ID do trabalhador não encontrado")
                return False
            
            print(f"🎯 Passo 2: Tentando contactar trabalhador: {trabalhador_nome}")
            print(f"   ID do trabalhador: {trabalhador_id}")
            
            # Passo 3: Verificar se empresário tem assinatura ativa
            print("💳 Passo 3: Verificando assinatura do empresário...")
            success, response = self.make_request('GET', '/banco-talentos/minha-assinatura', token=self.empresario_token)
            
            tem_assinatura = False
            if success and response.status_code == 200:
                try:
                    assinatura_info = response.json()
                    tem_assinatura = assinatura_info.get('tem_assinatura', False)
                    print(f"   Assinatura ativa: {tem_assinatura}")
                except:
                    pass
            
            # Se não tem assinatura, criar uma mock
            if not tem_assinatura:
                print("💰 Passo 3.1: Criando assinatura mock para empresário...")
                assinatura_data = {
                    "pagamento_id": f"mock_payment_test_{datetime.now().timestamp()}"
                }
                
                success, response = self.make_request('POST', '/banco-talentos/empresario/assinar', 
                                                    assinatura_data, token=self.empresario_token)
                
                if success and (response.status_code == 200 or response.status_code == 201):
                    print("✅ Assinatura mock criada com sucesso")
                else:
                    print(f"⚠️  Falha ao criar assinatura mock: {response.status_code}")
            
            # Passo 4: Tentar contactar trabalhador
            print(f"📞 Passo 4: Tentando contactar trabalhador...")
            contato_data = {
                "trabalhador_id": trabalhador_id,
                "profissao_buscada": "Profissional Qualificado",
                "mensagem_inicial": "Olá! Tenho uma oportunidade que pode interessar ao seu perfil."
            }
            
            success, response = self.make_request('POST', '/banco-talentos/contactar', 
                                                contato_data, token=self.empresario_token)
            
            if not success:
                self.log_test("PROBLEMA 2 - Contato", False, f"Falha na requisição de contato: {response}")
                return False
            
            print(f"📤 Status do contato: {response.status_code}")
            
            if response.status_code == 200 or response.status_code == 201:
                try:
                    result = response.json()
                    print(f"✅ Resposta do contato: {result}")
                    
                    # Verificar se contato foi liberado
                    if result.get('success') and 'dados_contacto' in result:
                        dados_contacto = result['dados_contacto']
                        self.log_test("PROBLEMA 2 - Contato", True, 
                                    f"✅ CONTATO FUNCIONANDO! Dados liberados - Nome: {dados_contacto.get('nome')}, Email: {dados_contacto.get('email')}, Telefone: {dados_contacto.get('telefone')}")
                        return True
                    elif result.get('success'):
                        self.log_test("PROBLEMA 2 - Contato", True, 
                                    f"✅ CONTATO FUNCIONANDO! Contato estabelecido: {result.get('message', 'Sucesso')}")
                        return True
                    else:
                        self.log_test("PROBLEMA 2 - Contato", False, 
                                    f"❌ Contato não confirmado. Resposta: {result}")
                        return False
                        
                except Exception as e:
                    self.log_test("PROBLEMA 2 - Contato", False, 
                                f"❌ Erro ao processar resposta do contato: {str(e)}")
                    return False
            elif response.status_code == 403:
                try:
                    error_detail = response.json() if response.text else {"error": "Sem detalhes"}
                except:
                    error_detail = {"error": response.text}
                    
                self.log_test("PROBLEMA 2 - Contato", False, 
                            f"❌ CONTATO BLOQUEADO! Assinatura necessária. Status: {response.status_code}, Erro: {error_detail}")
                return False
            else:
                try:
                    error_detail = response.json() if response.text else {"error": "Sem detalhes"}
                except:
                    error_detail = {"error": response.text}
                    
                self.log_test("PROBLEMA 2 - Contato", False, 
                            f"❌ CONTATO FALHOU! Status: {response.status_code}, Erro: {error_detail}")
                return False
                
        except Exception as e:
            self.log_test("PROBLEMA 2 - Contato", False, f"❌ Erro inesperado: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Executar todos os testes"""
        print("=" * 80)
        print("PMC VAGAS - TESTE COMPLETO DO BACKEND")
        print("=" * 80)
        print(f"URL Base: {BASE_URL}")
        print(f"Iniciado em: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("=" * 80)
        
        # Lista de testes na ordem correta
        tests = [
            ("1. API Status", self.test_api_status),
            ("2. Países (6 países)", self.test_paises_endpoint),
            ("3. Profissões", self.test_profissoes_endpoint),
            ("4. Cadastro Trabalhador", self.test_register_trabalhador),
            ("5. Cadastro Empresário", self.test_register_empresario),
            ("6. Login Trabalhador", self.test_login_trabalhador),
            ("7. Login Empresário", self.test_login_empresario),
            ("8. Listar Vagas", self.test_listar_vagas),
            ("9. Buscar Trabalhadores", self.test_buscar_trabalhadores),
            ("10. Sistema Pagamento Mock", self.test_mock_payment_system),
            ("11. Autenticação JWT", self.test_jwt_authentication)
        ]
        
        passed = 0
        failed = 0
        
        for test_name, test_func in tests:
            print(f"\n{test_name}:")
            try:
                if test_func():
                    passed += 1
                else:
                    failed += 1
            except Exception as e:
                self.log_test(test_name, False, f"Erro inesperado: {str(e)}")
                failed += 1
        
        # TESTES ESPECÍFICOS DOS PROBLEMAS REPORTADOS
        print("\n" + "="*80)
        print("🚨 TESTES ESPECÍFICOS DOS PROBLEMAS REPORTADOS PELO USUÁRIO")
        print("="*80)
        
        specific_tests = [
            ("PROBLEMA 1 - Candidatura", self.test_problema_candidatura),
            ("PROBLEMA 2 - Contato", self.test_problema_contato)
        ]
        
        for test_name, test_func in specific_tests:
            try:
                if test_func():
                    passed += 1
                else:
                    failed += 1
            except Exception as e:
                self.log_test(test_name, False, f"Erro inesperado: {str(e)}")
                failed += 1
        
        # Resumo final
        print("\n" + "=" * 80)
        print("RESUMO DOS TESTES")
        print("=" * 80)
        print(f"✅ Testes Aprovados: {passed}")
        print(f"❌ Testes Falharam: {failed}")
        print(f"📊 Total de Testes: {passed + failed}")
        print(f"📈 Taxa de Sucesso: {(passed/(passed+failed)*100):.1f}%")
        
        if failed == 0:
            print("\n🎉 TODOS OS TESTES PASSARAM! Backend PMC Vagas está funcionando corretamente.")
        else:
            print(f"\n⚠️  {failed} teste(s) falharam. Verifique os detalhes acima.")
        
        print("=" * 80)
        
        return passed, failed

    def run_specific_tests_only(self):
        """Executar apenas os testes específicos dos problemas reportados"""
        print("=" * 80)
        print("🚨 PMC VAGAS - TESTE DOS PROBLEMAS ESPECÍFICOS REPORTADOS")
        print("=" * 80)
        print(f"URL Base: {BASE_URL}")
        print(f"Iniciado em: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("=" * 80)
        
        # Testes básicos necessários para os específicos
        basic_tests = [
            ("Setup - API Status", self.test_api_status),
            ("Setup - Países", self.test_paises_endpoint),
            ("Setup - Login Trabalhador", self.test_login_trabalhador),
            ("Setup - Login Empresário", self.test_login_empresario)
        ]
        
        passed = 0
        failed = 0
        
        print("🔧 EXECUTANDO TESTES DE SETUP...")
        for test_name, test_func in basic_tests:
            print(f"\n{test_name}:")
            try:
                if test_func():
                    passed += 1
                else:
                    failed += 1
                    print(f"❌ Setup falhou em: {test_name}")
            except Exception as e:
                self.log_test(test_name, False, f"Erro inesperado: {str(e)}")
                failed += 1
        
        # TESTES ESPECÍFICOS DOS PROBLEMAS
        specific_tests = [
            ("PROBLEMA 1 - Candidatura", self.test_problema_candidatura),
            ("PROBLEMA 2 - Contato", self.test_problema_contato)
        ]
        
        for test_name, test_func in specific_tests:
            try:
                if test_func():
                    passed += 1
                else:
                    failed += 1
            except Exception as e:
                self.log_test(test_name, False, f"Erro inesperado: {str(e)}")
                failed += 1
        
        # Resumo final
        print("\n" + "=" * 80)
        print("RESUMO DOS TESTES ESPECÍFICOS")
        print("=" * 80)
        print(f"✅ Testes Aprovados: {passed}")
        print(f"❌ Testes Falharam: {failed}")
        print(f"📊 Total de Testes: {passed + failed}")
        
        if failed == 0:
            print("\n🎉 PROBLEMAS ESPECÍFICOS RESOLVIDOS! Ambos os fluxos estão funcionando.")
        else:
            print(f"\n⚠️  {failed} problema(s) ainda persistem. Verifique os detalhes acima.")
        
        print("=" * 80)
        
        return passed, failed

def main():
    """Função principal"""
    test_suite = PMCVagasTestSuite()
    
    # Verificar se deve executar apenas testes específicos
    if len(sys.argv) > 1 and sys.argv[1] == "--specific":
        passed, failed = test_suite.run_specific_tests_only()
    else:
        passed, failed = test_suite.run_all_tests()
    
    # Exit code baseado nos resultados
    sys.exit(0 if failed == 0 else 1)

if __name__ == "__main__":
    main()