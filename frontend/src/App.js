import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import { EditarPerfilModal, BuscarVagasModal, CriarVagaModal, RelatoriosModal, PagamentoModal } from './modals';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Context para autenticação
const AuthContext = createContext();

// Hook para usar contexto de autenticação
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

// Provider de autenticação
const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      // Verificar se token é válido
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API}/usuarios/me`);
      setUser(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Erro ao buscar usuário:', error);
      // Só faz logout se for erro de autenticação
      if (error.response?.status === 401 || error.response?.status === 403) {
        logout();
      }
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const response = await axios.post(`${API}/usuarios/login`, { email, password });
      const { access_token } = response.data;
      
      localStorage.setItem('token', access_token);
      setToken(access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      
      await fetchUser();
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.detail || 'Erro no login' };
    }
  };

  const register = async (userData) => {
    try {
      await axios.post(`${API}/usuarios/cadastro`, userData);
      return await login(userData.email, userData.password);
    } catch (error) {
      return { success: false, error: error.response?.data?.detail || 'Erro no cadastro' };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common['Authorization'];
  };

  const value = {
    user,
    token,
    login,
    register,
    logout,
    loading
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Componente de Loading
const Loading = () => (
  <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-700 flex items-center justify-center">
    <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-white"></div>
  </div>
);

// Componente de Login/Registro
const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    telefone: '',
    tipo: 'trabalhador',
    pais_id: '',
    password: ''
  });
  const [countries, setCountries] = useState([]);
  const [professions, setProfessions] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showEstatisticas, setShowEstatisticas] = useState(false);
  
  const { login, register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchCountries();
    fetchProfessions();
    fetchStats();
  }, []);

  const fetchCountries = async () => {
    try {
      const response = await axios.get(`${API}/paises`);
      setCountries(response.data);
      if (response.data.length > 0) {
        setFormData(prev => ({ ...prev, pais_id: response.data[1].id })); // Portugal como padrão
      }
    } catch (error) {
      console.error('Erro ao buscar países:', error);
    }
  };

  const fetchProfessions = async () => {
    try {
      const response = await axios.get(`${API}/profissoes`);
      setProfessions(response.data.slice(0, 8)); // Top 8 profissões
    } catch (error) {
      console.error('Erro ao buscar profissões:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/stats/geral`);
      setStats(response.data);
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      let result;
      if (isLogin) {
        result = await login(formData.email, formData.password);
      } else {
        result = await register(formData);
      }

      if (result.success) {
        navigate('/dashboard');
      } else {
        setError(result.error);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <img 
            src="/logo-pmc-vagas.png" 
            alt="PMC Vagas - Escolha aqui o seu emprego" 
            className="mx-auto mb-4 w-32 h-32 object-contain"
          />
          <p className="text-gray-600 text-sm">Sistema de Empregos Internacional</p>
        </div>

        {/* Toggle Login/Register */}
        <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
          <button
            type="button"
            onClick={() => setIsLogin(true)}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition ${
              isLogin ? 'bg-white text-blue-600 shadow' : 'text-gray-600'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => setIsLogin(false)}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition ${
              !isLogin ? 'bg-white text-blue-600 shadow' : 'text-gray-600'
            }`}
          >
            Cadastrar
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nome Completo
                </label>
                <input
                  type="text"
                  name="nome"
                  value={formData.nome}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Telefone
                </label>
                <input
                  type="tel"
                  name="telefone"
                  value={formData.telefone}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo de Usuário
                </label>
                <select
                  name="tipo"
                  value={formData.tipo}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="trabalhador">👷 Sou Trabalhador</option>
                  <option value="empresario">🏢 Sou Empresário</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  País
                </label>
                <select
                  name="pais_id"
                  value={formData.pais_id}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecione um país</option>
                  {countries.map(country => (
                    <option key={country.id} value={country.id}>
                      {country.bandeira} {country.nome}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Senha
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {loading ? 'Processando...' : (isLogin ? 'Entrar' : 'Cadastrar')}
          </button>
        </form>

        {/* Modal de Estatísticas */}
        {showEstatisticas && (
          <EstatisticasModal onClose={() => setShowEstatisticas(false)} />
        )}

        {/* Destaques da Plataforma */}
        <div className="mt-6 space-y-4">
          {/* Banco de Talentos Info */}
          <div className="p-4 bg-gradient-to-r from-green-500 to-blue-600 text-white rounded-lg">
            <h3 className="font-bold text-lg mb-2">🚀 Banco de Talentos Urgente</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="bg-white/20 rounded-lg p-3">
                <div className="font-semibold">👷 Trabalhadores</div>
                <div className="text-green-100">€15 por 6 meses</div>
                <div className="text-xs text-green-100">Apareça para empresários</div>
              </div>
              <div className="bg-white/20 rounded-lg p-3">
                <div className="font-semibold">🏢 Empresários</div>
                <div className="text-blue-100">€25 por 30 dias</div>
                <div className="text-xs text-blue-100">Contato direto imediato</div>
              </div>
            </div>
          </div>

          {/* Estatísticas em Tempo Real */}
          <div 
            className="p-4 bg-gray-50 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
            onClick={() => setShowEstatisticas(true)}
            title="Clique para ver estatísticas detalhadas"
          >
            <h4 className="font-semibold text-gray-800 mb-3">📊 Plataforma em Números</h4>
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div className="hover:bg-white rounded p-2 transition-colors">
                <div className="font-bold text-blue-600">{stats.total_usuarios || 0}</div>
                <div className="text-gray-600">Usuários</div>
              </div>
              <div className="hover:bg-white rounded p-2 transition-colors">
                <div className="font-bold text-green-600">{stats.total_paises || 0}</div>
                <div className="text-gray-600">Países</div>
              </div>
              <div className="hover:bg-white rounded p-2 transition-colors">
                <div className="font-bold text-purple-600">{stats.total_profissoes || 0}</div>
                <div className="text-gray-600">Profissões</div>
              </div>
              <div className="hover:bg-white rounded p-2 transition-colors">
                <div className="font-bold text-orange-600">{stats.banco_talentos?.total_contactos_realizados || 0}</div>
                <div className="text-gray-600">Contatos</div>
              </div>
            </div>
            <div className="mt-2 text-center">
              <span className="text-xs text-blue-600 hover:text-blue-800">👆 Clique para ver mais detalhes</span>
            </div>
          </div>

          {/* Top Profissões */}
          {professions.length > 0 && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-semibold text-blue-800 mb-3">⭐ Profissões em Destaque</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {professions.map(prof => (
                  <div key={prof.id} className="flex justify-between items-center">
                    <span className="text-blue-700">
                      {prof.especial_africa && '🛒'} {prof.nome}
                    </span>
                    <span className="text-blue-600 font-medium">{prof.contador_profissionais}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Países Disponíveis */}
          <PaisesDisponiveis countries={countries} />
        </div>
      </div>
    </div>
  );
};

// Dashboard Principal
const Dashboard = () => {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({});
  const [vagasDestaque, setVagasDestaque] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
    fetchVagasDestaque();
  }, [user]);

  const fetchDashboard = async () => {
    try {
      const endpoint = user?.tipo === 'trabalhador' 
        ? `${API}/dashboard/trabalhador`
        : `${API}/dashboard/empresario`;
      
      const response = await axios.get(endpoint);
      setStats(response.data);
    } catch (error) {
      console.error('Erro ao buscar dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchVagasDestaque = async () => {
    try {
      // Buscar vagas em destaque
      const response = await axios.get(`${API}/vagas?apenas_destaque=true&limit=6`);
      setVagasDestaque(response.data);
    } catch (error) {
      console.error('Erro ao buscar vagas em destaque:', error);
    }
  };

  if (loading) return <Loading />;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <div className="flex items-center space-x-3">
                <img 
                  src="/logo-pmc-vagas.png" 
                  alt="PMC Vagas" 
                  className="w-10 h-10 object-contain"
                />
                <h1 className="text-2xl font-bold text-gray-900">
                  PMC VAGAS
                </h1>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                {user?.tipo === 'trabalhador' ? '👷' : '🏢'} {user?.nome}
              </span>
              
              {/* Ações rápidas no header */}
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => window.dashboardActions?.showEditarPerfil?.(true)}
                  className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
                  title="Editar Perfil"
                >
                  👤
                </button>
                <button
                  onClick={() => window.dashboardActions?.showBuscarVagas?.(true)}
                  className="p-2 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-full transition-colors"
                  title="Buscar Vagas"
                >
                  🔍
                </button>
                <button
                  onClick={() => window.dashboardActions?.showRelatorios?.(true)}
                  className="p-2 text-gray-600 hover:text-purple-600 hover:bg-purple-50 rounded-full transition-colors"
                  title="Relatórios"
                >
                  📊
                </button>
                <button
                  onClick={() => window.dashboardActions?.showEstatisticas?.(true)}
                  className="p-2 text-gray-600 hover:text-orange-600 hover:bg-orange-50 rounded-full transition-colors"
                  title="Estatísticas"
                >
                  📈
                </button>
              </div>
              
              <button
                onClick={logout}
                className="text-sm text-red-600 hover:text-red-800"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {user?.tipo === 'trabalhador' ? (
          <TrabalhadorDashboard stats={stats} vagasDestaque={vagasDestaque} />
        ) : (
          <EmpresarioDashboard stats={stats} />
        )}
      </div>
    </div>
  );
};

// Dashboard do Trabalhador
const TrabalhadorDashboard = ({ stats, vagasDestaque }) => {
  const { user } = useAuth();
  const [showBancoTalentos, setShowBancoTalentos] = useState(false);
  const [showEditarPerfil, setShowEditarPerfil] = useState(false);
  const [showBuscarVagas, setShowBuscarVagas] = useState(false);
  const [showRelatorios, setShowRelatorios] = useState(false);
  const [showEstatisticas, setShowEstatisticas] = useState(false);
  
  // Expor ações globalmente para acesso pelo header
  useEffect(() => {
    window.dashboardActions = {
      showEditarPerfil: setShowEditarPerfil,
      showBuscarVagas: setShowBuscarVagas,
      showRelatorios: setShowRelatorios,
      showEstatisticas: setShowEstatisticas
    };
    
    return () => {
      window.dashboardActions = null;
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Bem-vindo */}
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            👋 Bem-vindo, {user?.nome}!
          </h2>
          <p className="text-gray-600">
            Gerencie seu perfil profissional e encontre oportunidades de emprego.
          </p>
        </div>
      </div>

      {/* Status do Banco de Talentos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-r from-green-500 to-blue-600 overflow-hidden shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6 text-white">
            <h3 className="text-lg font-medium mb-2">🚀 Banco de Talentos</h3>
            {stats.banco_talentos?.tem_assinatura ? (
              <div>
                <p className="text-green-100">✅ Ativo</p>
                <p className="text-sm text-green-100">
                  {stats.banco_talentos?.assinatura?.dias_restantes} dias restantes
                </p>
                <p className="text-sm text-green-100 mt-2">
                  👁️ {stats.banco_talentos?.visualizacoes || 0} visualizações
                </p>
                <p className="text-sm text-green-100">
                  📞 {stats.banco_talentos?.contactos_recebidos || 0} contatos recebidos
                </p>
              </div>
            ) : (
              <div>
                <p className="text-yellow-100">⏳ Inativo</p>
                <p className="text-sm text-yellow-100 mb-3">
                  Apareça para empresários que precisam contratar URGENTE!
                </p>
                <button
                  onClick={() => setShowBancoTalentos(true)}
                  className="bg-white text-green-600 px-4 py-2 rounded font-medium text-sm hover:bg-green-50"
                >
                  Ativar por €15
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-2">📊 Estatísticas</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Perfil completo:</span>
                <span className={stats.tem_perfil ? 'text-green-600' : 'text-red-600'}>
                  {stats.tem_perfil ? '✅ Sim' : '❌ Não'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Candidaturas:</span>
                <span className="text-blue-600">{stats.total_candidaturas || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Status plano:</span>
                <span className="text-gray-800">
                  {stats.plano_ativo || 'Nenhum plano ativo'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Dica sobre ações no header */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center space-x-3">
          <span className="text-blue-600 text-lg">💡</span>
          <div>
            <h4 className="font-medium text-blue-800">Acesso Rápido</h4>
            <p className="text-sm text-blue-700">
              Use os ícones no canto superior direito para: Editar Perfil 👤, Buscar Vagas 🔍, Relatórios 📊 e Estatísticas 📈
            </p>
          </div>
        </div>
      </div>

      {/* Vagas em Destaque */}
      {vagasDestaque.length > 0 && (
        <VagasDestaqueSection vagas={vagasDestaque} />
      )}

      {/* Modals */}
      {showBancoTalentos && (
        <BancoTalentosModal 
          tipo="trabalhador" 
          onClose={() => setShowBancoTalentos(false)} 
        />
      )}

      {showEditarPerfil && (
        <EditarPerfilModal 
          tipo="trabalhador" 
          onClose={() => setShowEditarPerfil(false)} 
        />
      )}

      {showBuscarVagas && (
        <BuscarVagasModal 
          onClose={() => setShowBuscarVagas(false)} 
        />
      )}

      {showRelatorios && (
        <RelatoriosModal 
          tipo="trabalhador" 
          onClose={() => setShowRelatorios(false)} 
        />
      )}

      {showEstatisticas && (
        <EstatisticasModal 
          onClose={() => setShowEstatisticas(false)} 
        />
      )}
    </div>
  );
};

// Dashboard do Empresário
const EmpresarioDashboard = ({ stats }) => {
  const { user } = useAuth();
  const [showBancoTalentos, setShowBancoTalentos] = useState(false);
  const [showBusca, setShowBusca] = useState(false);
  const [showEditarPerfil, setShowEditarPerfil] = useState(false);
  const [showCriarVaga, setShowCriarVaga] = useState(false);
  const [showRelatorios, setShowRelatorios] = useState(false);
  const [showEstatisticas, setShowEstatisticas] = useState(false);
  
  // Expor ações globalmente para acesso pelo header
  useEffect(() => {
    window.dashboardActions = {
      showEditarPerfil: setShowEditarPerfil,
      showBuscarVagas: setShowCriarVaga, // Para empresários será "criar vaga"
      showRelatorios: setShowRelatorios,
      showEstatisticas: setShowEstatisticas
    };
    
    return () => {
      window.dashboardActions = null;
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Bem-vindo */}
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            🏢 Bem-vindo, {user?.nome}!
          </h2>
          <p className="text-gray-600">
            Encontre os melhores profissionais e gerencie suas vagas.
          </p>
        </div>
      </div>

      {/* Status do Banco de Talentos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-r from-purple-500 to-indigo-600 overflow-hidden shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6 text-white">
            <h3 className="text-lg font-medium mb-2">🎯 Banco de Talentos</h3>
            {stats.banco_talentos?.tem_assinatura ? (
              <div>
                <p className="text-green-100">✅ Acesso Ativo</p>
                <p className="text-sm text-green-100">
                  {stats.banco_talentos?.assinatura?.dias_restantes} dias restantes
                </p>
                <p className="text-sm text-green-100 mt-2">
                  🔍 {stats.banco_talentos?.buscas_realizadas || 0} buscas realizadas
                </p>
                <p className="text-sm text-green-100">
                  📞 {stats.banco_talentos?.contactos_feitos || 0} contatos feitos
                </p>
                <button
                  onClick={() => setShowBusca(true)}
                  className="mt-3 bg-white text-purple-600 px-4 py-2 rounded font-medium text-sm hover:bg-purple-50"
                >
                  Buscar Profissionais
                </button>
              </div>
            ) : (
              <div>
                <p className="text-yellow-100">⏳ Sem Acesso</p>
                <p className="text-sm text-yellow-100 mb-3">
                  Busque profissionais por categoria com contato direto!
                </p>
                <button
                  onClick={() => setShowBancoTalentos(true)}
                  className="bg-white text-purple-600 px-4 py-2 rounded font-medium text-sm hover:bg-purple-50"
                >
                  Ativar por €25
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-2">📊 Estatísticas</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Perfil empresa:</span>
                <span className={stats.tem_perfil ? 'text-green-600' : 'text-red-600'}>
                  {stats.tem_perfil ? '✅ Completo' : '❌ Incompleto'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Vagas ativas:</span>
                <span className="text-blue-600">{stats.total_vagas || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Candidaturas:</span>
                <span className="text-green-600">{stats.total_candidaturas || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Dica sobre ações no header + Banco de Talentos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <span className="text-blue-600 text-lg">💡</span>
            <div>
              <h4 className="font-medium text-blue-800">Acesso Rápido</h4>
              <p className="text-sm text-blue-700">
                Use os ícones no header: Editar Perfil 👤, Criar Vaga 📝, Relatórios 📊 e Estatísticas 📈
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="text-purple-600 text-lg">🚀</span>
              <div>
                <h4 className="font-medium text-purple-800">Banco de Talentos</h4>
                <p className="text-sm text-purple-700">Encontre profissionais por categoria</p>
              </div>
            </div>
            <button
              onClick={() => setShowBusca(true)}
              className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 text-sm font-medium"
            >
              Buscar Agora
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showBancoTalentos && (
        <BancoTalentosModal 
          tipo="empresario" 
          onClose={() => setShowBancoTalentos(false)} 
        />
      )}

      {showBusca && (
        <BuscaBancoTalentosModal 
          onClose={() => setShowBusca(false)} 
        />
      )}

      {showEditarPerfil && (
        <EditarPerfilModal 
          tipo="empresario" 
          onClose={() => setShowEditarPerfil(false)} 
        />
      )}

      {showCriarVaga && (
        <CriarVagaModal 
          onClose={() => setShowCriarVaga(false)} 
        />
      )}

      {showRelatorios && (
        <RelatoriosModal 
          tipo="empresario" 
          onClose={() => setShowRelatorios(false)} 
        />
      )}

      {showEstatisticas && (
        <EstatisticasModal 
          onClose={() => setShowEstatisticas(false)} 
        />
      )}
    </div>
  );
};

// Modal do Banco de Talentos
const BancoTalentosModal = ({ tipo, onClose }) => {
  const [profissoes, setProfissoes] = useState([]);
  const [selectedProfissoes, setSelectedProfissoes] = useState([]);
  const [descricao, setDescricao] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [showPagamento, setShowPagamento] = useState(false);
  const [showPagamento, setShowPagamento] = useState(false);

  useEffect(() => {
    fetchProfissoes();
  }, []);

  const fetchProfissoes = async () => {
    try {
      const response = await axios.get(`${API}/profissoes`);
      setProfissoes(response.data);
    } catch (error) {
      console.error('Erro ao buscar profissões:', error);
    }
  };

  const handleAssinar = () => {
    // Validar se trabalhador selecionou profissões
    if (tipo === 'trabalhador' && selectedProfissoes.length === 0) {
      setError('Selecione pelo menos uma profissão');
      return;
    }
    
    setError('');
    setShowPagamento(true);
  };

  const handlePagamentoSuccess = async (dadosPagamento) => {
    setLoading(true);
    setError('');
    
    try {
      const endpoint = tipo === 'trabalhador' 
        ? `${API}/banco-talentos/trabalhador/assinar`
        : `${API}/banco-talentos/empresario/assinar`;

      const data = tipo === 'trabalhador' 
        ? { 
            profissao_ids: selectedProfissoes, 
            descricao_adicional: descricao,
            pagamento_id: dadosPagamento.id
          }
        : { 
            pagamento_id: dadosPagamento.id 
          };

      const response = await axios.post(endpoint, data);
      
      if (response.data.success) {
        setSuccess(true);
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      }
    } catch (error) {
      console.error('Erro ao assinar:', error);
      const errorMsg = error.response?.data?.detail || error.message || 'Erro ao processar assinatura';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-xl p-8 max-w-md w-full text-center">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-2xl font-bold text-green-600 mb-4">Assinatura Ativada!</h2>
          <p className="text-gray-600">
            {tipo === 'trabalhador' 
              ? 'Você agora está visível para empresários no Banco de Talentos!'
              : 'Você agora pode buscar e contactar profissionais!'
            }
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {tipo === 'trabalhador' ? '👷 Banco de Talentos' : '🏢 Acesso ao Banco de Talentos'}
            </h2>
            <p className="text-gray-600 mt-1">
              {tipo === 'trabalhador' 
                ? 'Apareça para empresários que precisam contratar URGENTE'
                : 'Busque profissionais por categoria com contato direto'
              }
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="text-2xl">&times;</span>
          </button>
        </div>

        {/* Preço */}
        <div className="bg-gradient-to-r from-green-500 to-blue-600 text-white p-6 rounded-lg mb-6">
          <div className="text-center">
            <div className="text-3xl font-bold">
              €{tipo === 'trabalhador' ? '15' : '25'}
            </div>
            <div className="text-green-100">
              {tipo === 'trabalhador' ? '6 meses de acesso' : '30 dias de acesso'}
            </div>
          </div>
        </div>

        {/* Formulário para trabalhadores */}
        {tipo === 'trabalhador' && (
          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Selecione suas profissões:
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto border rounded p-3">
                {profissoes.map(prof => (
                  <label key={prof.id} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={selectedProfissoes.includes(prof.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedProfissoes([...selectedProfissoes, prof.id]);
                        } else {
                          setSelectedProfissoes(selectedProfissoes.filter(id => id !== prof.id));
                        }
                      }}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-700">
                      {prof.especial_africa && '🛒'} {prof.nome}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Descrição adicional (opcional):
              </label>
              <textarea
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Descreva sua experiência e disponibilidade..."
              />
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        {/* Benefícios */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-800 mb-3">
            {tipo === 'trabalhador' ? '✅ O que você ganha:' : '✅ O que está incluído:'}
          </h3>
          <ul className="space-y-2 text-sm text-gray-600">
            {tipo === 'trabalhador' ? (
              <>
                <li>• Perfil visível para empresários pagantes</li>
                <li>• Contato direto de empresas interessadas</li>
                <li>• Prioridade nas buscas por profissão</li>
                <li>• Relatórios de visualizações e contatos</li>
                <li>• Válido por 6 meses</li>
              </>
            ) : (
              <>
                <li>• Busca ilimitada de profissionais por categoria</li>
                <li>• Contato direto (telefone + email)</li>
                <li>• Filtros avançados por experiência e disponibilidade</li>
                <li>• Acesso a todos os países disponíveis</li>
                <li>• Válido por 30 dias</li>
              </>
            )}
          </ul>
        </div>

        {/* Botões */}
        <div className="flex space-x-4">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleAssinar}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Processando...' : `💳 Pagar €${tipo === 'trabalhador' ? '15' : '25'}`}
          </button>
        </div>
      </div>
      
      {/* Modal de Pagamento */}
      {showPagamento && (
        <PagamentoModal
          plano={tipo === 'trabalhador' ? 'Banco de Talentos - Trabalhador' : 'Banco de Talentos - Empresário'}
          valor={tipo === 'trabalhador' ? '15' : '25'}
          onClose={() => setShowPagamento(false)}
          onSuccess={handlePagamentoSuccess}
        />
      )}
    </div>
  );
};

// Modal de Busca no Banco de Talentos
const BuscaBancoTalentosModal = ({ onClose }) => {
  const [profissoes, setProfissoes] = useState([]);
  const [countries, setCountries] = useState([]);
  const [filters, setFilters] = useState({
    profissao_id: '',
    experiencia_min: '',
    disponibilidade: '',
    pais_id: ''
  });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [profissoesRes, paisesRes] = await Promise.all([
        axios.get(`${API}/profissoes`),
        axios.get(`${API}/paises`)
      ]);
      setProfissoes(profissoesRes.data);
      setCountries(paisesRes.data);
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    }
  };

  const handleBuscar = async () => {
    if (!filters.profissao_id) {
      alert('Selecione uma profissão');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/banco-talentos/buscar`, filters);
      setResults(response.data);
    } catch (error) {
      console.error('Erro na busca:', error);
      if (error.response?.status === 403) {
        alert('Você precisa de uma assinatura ativa para buscar no Banco de Talentos');
      } else {
        alert('Erro na busca: ' + (error.response?.data?.detail || error.message));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleContactar = async (trabalhadorId, profissaoNome) => {
    try {
      const response = await axios.post(`${API}/banco-talentos/contactar`, {
        trabalhador_id: trabalhadorId,
        profissao_buscada: profissaoNome,
        mensagem_inicial: `Interesse na profissão de ${profissaoNome}`
      });

      if (response.data.success) {
        const contato = response.data.dados_contacto;
        alert(`Contato liberado!\n\nNome: ${contato.nome}\nEmail: ${contato.email}\nTelefone: ${contato.telefone}`);
      }
    } catch (error) {
      console.error('Erro ao contactar:', error);
      alert('Erro ao contactar: ' + (error.response?.data?.detail || error.message));
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">🚀 Banco de Talentos Urgente</h2>
            <p className="text-gray-600 mt-1">Encontre profissionais com contato direto</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="text-2xl">&times;</span>
          </button>
        </div>

        {/* Filtros */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Profissão *
            </label>
            <select
              value={filters.profissao_id}
              onChange={(e) => setFilters({...filters, profissao_id: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Selecione uma profissão</option>
              {profissoes.map(prof => (
                <option key={prof.id} value={prof.id}>
                  {prof.especial_africa && '🛒'} {prof.nome} ({prof.contador_profissionais})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Experiência Mínima
            </label>
            <select
              value={filters.experiencia_min}
              onChange={(e) => setFilters({...filters, experiencia_min: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Qualquer</option>
              <option value="1">1+ anos</option>
              <option value="3">3+ anos</option>
              <option value="5">5+ anos</option>
              <option value="10">10+ anos</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Disponibilidade
            </label>
            <select
              value={filters.disponibilidade}
              onChange={(e) => setFilters({...filters, disponibilidade: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Qualquer</option>
              <option value="imediata">Imediata</option>
              <option value="15_dias">15 dias</option>
              <option value="30_dias">30 dias</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              País
            </label>
            <select
              value={filters.pais_id}
              onChange={(e) => setFilters({...filters, pais_id: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Todos os países</option>
              {countries.map(country => (
                <option key={country.id} value={country.id}>
                  {country.bandeira} {country.nome}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={handleBuscar}
          disabled={loading || !filters.profissao_id}
          className="w-full md:w-auto px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 mb-6"
        >
          {loading ? 'Buscando...' : '🔍 Buscar Profissionais'}
        </button>

        {/* Resultados */}
        {results && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              🎯 {results.total_encontrados} profissionais encontrados para "{results.profissao_buscada}"
            </h3>

            {results.total_encontrados === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <span className="text-4xl">😔</span>
                <p className="mt-2">Nenhum profissional encontrado com esses filtros.</p>
                <p className="text-sm">Tente ajustar os critérios de busca.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {results.trabalhadores.map(trabalhador => (
                  <div key={trabalhador.perfil_id} className="border rounded-lg p-4 hover:shadow-md">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-semibold text-gray-900">{trabalhador.nome}</h4>
                        <p className="text-sm text-gray-600">
                          {countries.find(c => c.id === trabalhador.pais_id)?.bandeira} 
                          {countries.find(c => c.id === trabalhador.pais_id)?.nome}
                        </p>
                      </div>
                      <div className="text-right text-sm text-gray-500">
                        <div>👁️ {trabalhador.visualizacoes} views</div>
                        <div>📞 {trabalhador.contactos_recebidos} contatos</div>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div>
                        <strong>Experiência:</strong> {trabalhador.experiencia_anos} anos
                      </div>
                      <div>
                        <strong>Disponibilidade:</strong> {trabalhador.disponibilidade}
                      </div>
                      {trabalhador.salario_minimo && (
                        <div>
                          <strong>Salário mínimo:</strong> €{trabalhador.salario_minimo}
                        </div>
                      )}
                      {trabalhador.descricao && (
                        <div>
                          <strong>Descrição:</strong> {trabalhador.descricao}
                        </div>
                      )}
                      {trabalhador.habilidades.length > 0 && (
                        <div>
                          <strong>Habilidades:</strong> {trabalhador.habilidades.join(', ')}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => handleContactar(trabalhador.usuario_id, results.profissao_buscada)}
                      className="mt-4 w-full bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 text-sm font-medium"
                    >
                      📞 Obter Contato Direto
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Componente de Países Disponíveis
const PaisesDisponiveis = ({ countries }) => {
  const [showAll, setShowAll] = useState(false);
  
  return (
    <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
      <h4 className="font-semibold text-purple-800 mb-3">🌍 Países Disponíveis</h4>
      <div className="flex flex-wrap gap-1 text-sm">
        {countries.slice(0, showAll ? countries.length : 10).map(country => (
          <span key={country.id} className="bg-purple-100 text-purple-700 px-2 py-1 rounded-full text-xs">
            {country.bandeira} {country.nome}
          </span>
        ))}
      </div>
      {countries.length > 10 && (
        <div className="mt-3 text-center">
          <button
            onClick={() => setShowAll(!showAll)}
            className="text-purple-600 hover:text-purple-800 text-sm font-medium underline"
          >
            {showAll ? 'Ver menos' : `Ver mais (+${countries.length - 10} países)`}
          </button>
        </div>
      )}
    </div>
  );
};

// Modal de Estatísticas Detalhadas
const EstatisticasModal = ({ onClose }) => {
  const [estatisticas, setEstatisticas] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEstatisticas();
  }, []);

  const fetchEstatisticas = async () => {
    try {
      const response = await axios.get(`${API}/estatisticas/plataforma`);
      setEstatisticas(response.data);
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-xl p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando estatísticas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">📊 Estatísticas da Plataforma</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="text-2xl">&times;</span>
          </button>
        </div>

        {estatisticas && (
          <div className="space-y-6">
            {/* Resumo Geral */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-blue-600">{estatisticas.total_usuarios}</div>
                <div className="text-sm text-blue-700">Total Usuários</div>
              </div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-green-600">{estatisticas.total_paises}</div>
                <div className="text-sm text-green-700">Países</div>
              </div>
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-purple-600">{estatisticas.total_profissoes}</div>
                <div className="text-sm text-purple-700">Profissões</div>
              </div>
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-orange-600">{estatisticas.banco_talentos?.total_contactos_realizados || 0}</div>
                <div className="text-sm text-orange-700">Contatos Banco</div>
              </div>
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-yellow-600">{estatisticas.candidaturas_ultimos_30_dias}</div>
                <div className="text-sm text-yellow-700">Candidaturas (30d)</div>
              </div>
            </div>

            {/* Crescimento */}
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-6 rounded-lg">
              <h3 className="text-lg font-semibold mb-4">📈 Crescimento Mensal</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">+{estatisticas.crescimento_mensal?.usuarios || 0}%</div>
                  <div className="text-blue-100">Novos Usuários</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">+{estatisticas.crescimento_mensal?.vagas || 0}%</div>
                  <div className="text-purple-100">Novas Vagas</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">+{estatisticas.crescimento_mensal?.candidaturas || 0}%</div>
                  <div className="text-indigo-100">Candidaturas</div>
                </div>
              </div>
            </div>

            {/* Detalhes por categoria */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Vagas por Profissão */}
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">💼 Vagas por Profissão</h3>
                <div className="space-y-2">
                  {(estatisticas.vagas_por_profissao || []).slice(0, 5).map((item, index) => (
                    <div key={index} className="flex justify-between items-center">
                      <span className="text-gray-700">Profissão {index + 1}</span>
                      <span className="font-semibold text-blue-600">{item.count} vagas</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Usuários por País */}
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">🌍 Usuários por País</h3>
                <div className="space-y-2">
                  {(estatisticas.usuarios_por_pais || []).slice(0, 5).map((item, index) => (
                    <div key={index} className="flex justify-between items-center">
                      <span className="text-gray-700">País {index + 1}</span>
                      <span className="font-semibold text-green-600">{item.count} usuários</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 text-center">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
          >
            Fechar Estatísticas
          </button>
        </div>
      </div>
    </div>
  );
};

// Seção de Vagas em Destaque
const VagasDestaqueSection = ({ vagas }) => {
  const [countries, setCountries] = useState([]);
  const [professions, setProfessions] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [paisesRes, profissoesRes] = await Promise.all([
        axios.get(`${API}/paises`),
        axios.get(`${API}/profissoes`)
      ]);
      setCountries(paisesRes.data);
      setProfessions(profissoesRes.data);
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    }
  };

  const handleCandidatar = async (vagaId) => {
    try {
      await axios.post(`${API}/vagas/${vagaId}/candidatar`);
      alert('Candidatura enviada com sucesso!');
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Erro ao enviar candidatura';
      alert(errorMsg);
    }
  };

  return (
    <div className="bg-white overflow-hidden shadow rounded-lg mb-6">
      <div className="px-4 py-5 sm:p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">⭐ Vagas em Destaque</h3>
        <p className="text-sm text-gray-600 mb-6">
          Empresas que pagaram para destacar suas vagas aparecem primeiro. Candidate-se agora!
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vagas.map(vaga => {
            const pais = countries.find(c => c.id === vaga.pais_id);
            const profissao = professions.find(p => p.id === vaga.profissao_id);
            
            return (
              <div key={vaga.id} className="border-2 border-yellow-400 bg-yellow-50 rounded-lg p-4 hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-3">
                  <span className="bg-yellow-400 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium">
                    ⭐ DESTAQUE
                  </span>
                  <div className="text-right text-xs text-gray-500">
                    <div>👁️ {vaga.views}</div>
                    <div>📝 {vaga.candidaturas}</div>
                  </div>
                </div>
                
                <h4 className="font-semibold text-gray-900 mb-2 line-clamp-2">{vaga.titulo}</h4>
                
                <div className="space-y-1 text-sm text-gray-600 mb-3">
                  <div>🏢 {profissao?.nome}</div>
                  <div>{pais?.bandeira} {pais?.nome} • 📍 {vaga.cidade}</div>
                  <div>💰 €{vaga.salario} {vaga.moeda}</div>
                </div>
                
                <p className="text-sm text-gray-700 mb-4 line-clamp-2">{vaga.descricao}</p>
                
                <button
                  onClick={() => handleCandidatar(vaga.id)}
                  className="w-full bg-yellow-500 text-yellow-900 py-2 px-4 rounded-md hover:bg-yellow-600 font-medium text-sm"
                >
                  📝 Candidatar-me Agora
                </button>
              </div>
            );
          })}
        </div>
        
        {vagas.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <span className="text-4xl">💼</span>
            <p className="mt-2">Nenhuma vaga em destaque no momento</p>
            <p className="text-sm">Verifique todas as vagas na seção "Buscar Vagas"</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Componente de rota protegida
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) return <Loading />;
  
  return user ? children : <Navigate to="/auth" />;
};

// App principal
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="App">
          <Routes>
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/" element={<Navigate to="/dashboard" />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;