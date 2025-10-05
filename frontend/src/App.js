import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './App.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Context para autenticação
const AuthContext = createContext();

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
    } catch (error) {
      console.error('Erro ao buscar usuário:', error);
      if (error.response?.status === 401) {
        logout();
      }
    } finally {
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
      
      // Tentar buscar o usuário, mas não falhar o login se der erro
      try {
        await fetchUser();
      } catch (userError) {
        console.error('Erro ao buscar usuário após login:', userError);
        // Mesmo com erro na busca do usuário, consideramos login bem-sucedido
      }
      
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

// Loading Component
const Loading = () => (
  <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-700 flex items-center justify-center">
    <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-white"></div>
  </div>
);

// Página de Login/Cadastro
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { login, register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchCountries();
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = isLogin 
        ? await login(formData.email, formData.password)
        : await register(formData);

      if (result.success) {
        // Login bem-sucedido - redirecionar para dashboard
        window.location.href = '/dashboard';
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
            className="mx-auto mb-4 w-24 h-24 object-contain"
          />
          <p className="text-gray-600 text-sm">Sistema de Empregos - 6 Países</p>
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
              <input
                type="text"
                name="nome"
                value={formData.nome}
                onChange={handleInputChange}
                required
                placeholder="Nome Completo"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <input
                type="tel"
                name="telefone"
                value={formData.telefone}
                onChange={handleInputChange}
                required
                placeholder="Telefone"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <select
                name="tipo"
                value={formData.tipo}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="trabalhador">👷 Sou Trabalhador</option>
                <option value="empresario">🏢 Sou Empresário</option>
              </select>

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
            </>
          )}

          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            required
            placeholder="Email"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleInputChange}
            required
            placeholder="Senha"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {loading ? 'Processando...' : (isLogin ? 'Entrar' : 'Cadastrar')}
          </button>
        </form>
      </div>
    </div>
  );
};

// Dashboard Principal Simplificado
const Dashboard = () => {
  const { user, logout } = useAuth();
  const [vagas, setVagas] = useState([]);
  const [trabalhadores, setTrabalhadores] = useState([]);
  const [professions, setProfessions] = useState([]);
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCandidaturaModal, setShowCandidaturaModal] = useState(false);
  const [selectedVaga, setSelectedVaga] = useState(null);
  const [candidaturaMessage, setCandidaturaMessage] = useState('');

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    try {
      const [profissoesRes, paisesRes] = await Promise.all([
        axios.get(`${API}/profissoes`),
        axios.get(`${API}/paises`)
      ]);
      
      setProfessions(profissoesRes.data);
      setCountries(paisesRes.data);

      if (user?.tipo === 'trabalhador') {
        // Trabalhador vê TODAS as vagas
        const vagasRes = await axios.get(`${API}/vagas?limit=50`);
        setVagas(vagasRes.data);
      } else {
        // Empresário vê TODOS os trabalhadores no Banco de Talentos
        const trabalhadoresRes = await axios.get(`${API}/busca/trabalhadores?banco_talentos=true&limit=50`);
        setTrabalhadores(trabalhadoresRes.data);
      }
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCandidatar = (vagaId) => {
    const vaga = vagas.find(v => v.id === vagaId);
    setSelectedVaga(vaga);
    setCandidaturaMessage('');
    setShowCandidaturaModal(true);
  };

  const submitCandidatura = async () => {
    try {
      await axios.post(`${API}/vagas/${selectedVaga.id}/candidatar`, {
        mensagem: candidaturaMessage || "Tenho interesse nesta vaga"
      });
      alert('Candidatura enviada com sucesso!');
      setShowCandidaturaModal(false);
      fetchData(); // Atualizar dados
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Erro ao enviar candidatura';
      alert(errorMsg);
    }
  };

  const handleContactar = async (trabalhadorId) => {
    try {
      const response = await axios.post(`${API}/banco-talentos/contactar`, {
        trabalhador_id: trabalhadorId,
        profissao_buscada: "Geral",
        mensagem_inicial: "Interesse em contratação"
      });

      if (response.data.success) {
        const contato = response.data.dados_contacto;
        alert(`Contato liberado!\n\nNome: ${contato.nome}\nEmail: ${contato.email}\nTelefone: ${contato.telefone}`);
      }
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Erro ao contactar trabalhador';
      alert(errorMsg);
    }
  };

  if (loading) return <Loading />;

  return (
    <>
      {/* Modal de Candidatura */}
      {showCandidaturaModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              📝 Candidatar-se à Vaga
            </h3>
            
            {selectedVaga && (
              <div className="mb-4 p-3 bg-gray-50 rounded">
                <p className="font-medium text-gray-900">{selectedVaga.titulo}</p>
                <p className="text-sm text-gray-600">{selectedVaga.cidade}</p>
                <p className="text-sm text-green-600">💰 {selectedVaga.salario} {selectedVaga.moeda}</p>
              </div>
            )}
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mensagem (opcional):
              </label>
              <textarea
                value={candidaturaMessage}
                onChange={(e) => setCandidaturaMessage(e.target.value)}
                placeholder="Conte por que você é o candidato ideal para esta vaga..."
                className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={4}
              />
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={() => setShowCandidaturaModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={submitCandidatura}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
              >
                📤 Enviar Candidatura
              </button>
            </div>
          </div>
        </div>
      )}
      
    <div className="min-h-screen bg-gray-50">
    <div className="min-h-screen bg-gray-50">
      {/* Header Simples */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <img 
                src="/logo-pmc-vagas.png" 
                alt="PMC Vagas" 
                className="w-8 h-8 object-contain"
              />
              <h1 className="text-xl font-bold text-gray-900">PMC VAGAS</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                {user?.tipo === 'trabalhador' ? '👷' : '🏢'} {user?.nome}
              </span>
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {user?.tipo === 'trabalhador' ? (
          <TrabalhadorMainPage 
            vagas={vagas} 
            countries={countries} 
            professions={professions}
            onCandidatar={handleCandidatar}
          />
        ) : (
          <EmpresarioMainPage 
            trabalhadores={trabalhadores} 
            countries={countries} 
            professions={professions}
            onContactar={handleContactar}
          />
        )}
      </div>
    </div>
    </>
  );
};

// Página Principal do Trabalhador - VÊ TODAS AS VAGAS
const TrabalhadorMainPage = ({ vagas, countries, professions, onCandidatar }) => {
  return (
    <div className="space-y-6">
      {/* Bem-vindo */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          👷 Vagas de Emprego Disponíveis
        </h2>
        <p className="text-gray-600">
          Todas as oportunidades dos 6 países: Angola, Portugal, Espanha, Alemanha, França e EUA
        </p>
      </div>

      {/* Lista de Vagas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {vagas.map(vaga => {
          const pais = countries.find(c => c.id === vaga.pais_id);
          const profissao = professions.find(p => p.id === vaga.profissao_id);
          
          return (
            <div key={vaga.id} className={`bg-white rounded-lg shadow hover:shadow-lg transition-all p-6 ${
              vaga.destaque ? 'border-2 border-yellow-400 bg-yellow-50' : 'border border-gray-200'
            }`}>
              <div className="flex justify-between items-start mb-4">
                <div>
                  {vaga.destaque && (
                    <span className="bg-yellow-400 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium mb-2 inline-block">
                      ⭐ DESTAQUE
                    </span>
                  )}
                  <h3 className="text-lg font-semibold text-gray-900">{vaga.titulo}</h3>
                  <div className="text-sm text-gray-600 space-y-1 mt-2">
                    <div>🏢 {profissao?.nome}</div>
                    <div>{pais?.bandeira} {pais?.nome} • 📍 {vaga.cidade}</div>
                    <div>💰 {vaga.salario} {vaga.moeda}</div>
                    <div>📄 {vaga.tipo_contrato}</div>
                  </div>
                </div>
                <div className="text-right text-xs text-gray-500">
                  <div>👁️ {vaga.views}</div>
                  <div>📝 {vaga.candidaturas}</div>
                </div>
              </div>

              <p className="text-gray-700 text-sm mb-4 line-clamp-3">{vaga.descricao}</p>

              {vaga.requisitos?.length > 0 && (
                <div className="mb-3">
                  <span className="text-xs font-medium text-gray-700">Requisitos: </span>
                  <span className="text-xs text-gray-600">{vaga.requisitos.join(', ')}</span>
                </div>
              )}

              <button
                onClick={() => onCandidatar(vaga.id)}
                className={`w-full py-2 px-4 rounded-md font-medium text-sm ${
                  vaga.destaque 
                    ? 'bg-yellow-500 text-yellow-900 hover:bg-yellow-600'
                    : 'bg-green-600 text-white hover:bg-green-700'
                }`}
              >
                📝 Candidatar-me
              </button>
            </div>
          );
        })}
      </div>

      {vagas.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <span className="text-4xl">💼</span>
          <p className="mt-4 text-gray-600">Nenhuma vaga disponível no momento</p>
          <p className="text-sm text-gray-500">Novas oportunidades são adicionadas diariamente</p>
        </div>
      )}
    </div>
  );
};

// Página Principal do Empresário - VÊ TODOS OS TRABALHADORES
const EmpresarioMainPage = ({ trabalhadores, countries, professions, onContactar }) => {
  return (
    <div className="space-y-6">
      {/* Bem-vindo */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          🏢 Banco de Talentos Disponível
        </h2>
        <p className="text-gray-600">
          Todos os profissionais qualificados dos 6 países: Angola, Portugal, Espanha, Alemanha, França e EUA
        </p>
      </div>

      {/* Lista de Trabalhadores */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {trabalhadores.map(trabalhador => {
          const pais = countries.find(c => c.id === trabalhador.usuario.pais_id);
          const profissoesList = professions.filter(p => 
            trabalhador.profissao_ids?.includes(p.id)
          );
          
          return (
            <div key={trabalhador.perfil_id} className="bg-white rounded-lg shadow hover:shadow-lg transition-all p-6 border border-gray-200">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{trabalhador.usuario.nome}</h3>
                  <div className="text-sm text-gray-600 space-y-1 mt-2">
                    <div>{pais?.bandeira} {pais?.nome}</div>
                    <div>📞 {trabalhador.usuario.telefone}</div>
                    <div>⏱️ {trabalhador.disponibilidade}</div>
                    <div>📅 {trabalhador.experiencia_anos} anos exp.</div>
                  </div>
                </div>
                <div className="text-right text-xs text-gray-500">
                  <div>👁️ {trabalhador.visualizacoes || 0}</div>
                  <div>📞 {trabalhador.contactos_recebidos || 0}</div>
                </div>
              </div>

              {/* Profissões */}
              <div className="mb-4">
                <span className="text-sm font-medium text-gray-700">Profissões: </span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {profissoesList.map(prof => (
                    <span key={prof.id} className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs">
                      {prof.especial_africa && '🛒'} {prof.nome}
                    </span>
                  ))}
                </div>
              </div>

              {trabalhador.descricao && (
                <p className="text-gray-700 text-sm mb-4 line-clamp-2">{trabalhador.descricao}</p>
              )}

              {trabalhador.salario_minimo && (
                <div className="text-sm text-green-600 mb-4">
                  💰 Salário mínimo: €{trabalhador.salario_minimo}
                </div>
              )}

              <button
                onClick={() => onContactar(trabalhador.usuario.id)}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 font-medium text-sm"
              >
                📞 Contactar Agora
              </button>
            </div>
          );
        })}
      </div>

      {trabalhadores.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <span className="text-4xl">👷</span>
          <p className="mt-4 text-gray-600">Nenhum profissional disponível no momento</p>
          <p className="text-sm text-gray-500">Novos talentos se cadastram diariamente</p>
        </div>
      )}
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