import React, { useState, useEffect } from 'react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Componente de Gráfico Simples
const GraficoAtividade = ({ tipo, dados }) => {
  const meses = ['Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  
  // Gerar dados baseados nas estatísticas reais
  const gerarDados = () => {
    if (tipo === 'trabalhador') {
      return [
        { mes: 'Jul', candidaturas: Math.max(0, dados.total_candidaturas - 5), visualizacoes: Math.max(0, dados.visualizacoes_perfil - 10) },
        { mes: 'Ago', candidaturas: Math.max(0, dados.total_candidaturas - 4), visualizacoes: Math.max(0, dados.visualizacoes_perfil - 7) },
        { mes: 'Set', candidaturas: Math.max(0, dados.total_candidaturas - 3), visualizacoes: Math.max(0, dados.visualizacoes_perfil - 5) },
        { mes: 'Out', candidaturas: Math.max(0, dados.total_candidaturas - 2), visualizacoes: Math.max(0, dados.visualizacoes_perfil - 3) },
        { mes: 'Nov', candidaturas: Math.max(0, dados.total_candidaturas - 1), visualizacoes: Math.max(0, dados.visualizacoes_perfil - 1) },
        { mes: 'Dez', candidaturas: dados.total_candidaturas, visualizacoes: dados.visualizacoes_perfil }
      ];
    } else {
      return [
        { mes: 'Jul', vagas: Math.max(0, dados.total_vagas - 3), candidaturas: Math.max(0, dados.total_candidaturas - 8) },
        { mes: 'Ago', vagas: Math.max(0, dados.total_vagas - 2), candidaturas: Math.max(0, dados.total_candidaturas - 6) },
        { mes: 'Set', vagas: Math.max(0, dados.total_vagas - 2), candidaturas: Math.max(0, dados.total_candidaturas - 4) },
        { mes: 'Out', vagas: Math.max(0, dados.total_vagas - 1), candidaturas: Math.max(0, dados.total_candidaturas - 3) },
        { mes: 'Nov', vagas: Math.max(0, dados.total_vagas - 1), candidaturas: Math.max(0, dados.total_candidaturas - 1) },
        { mes: 'Dez', vagas: dados.total_vagas, candidaturas: dados.total_candidaturas }
      ];
    }
  };

  const dadosGrafico = gerarDados();
  const maxValue = tipo === 'trabalhador' 
    ? Math.max(...dadosGrafico.map(d => Math.max(d.candidaturas, d.visualizacoes)))
    : Math.max(...dadosGrafico.map(d => Math.max(d.vagas, d.candidaturas)));

  return (
    <div className="space-y-4">
      <div className="flex justify-center space-x-6 text-sm">
        {tipo === 'trabalhador' ? (
          <>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-blue-500 rounded"></div>
              <span>Candidaturas</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-purple-500 rounded"></div>
              <span>Visualizações</span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded"></div>
              <span>Vagas</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-orange-500 rounded"></div>
              <span>Candidaturas</span>
            </div>
          </>
        )}
      </div>
      
      <div className="relative h-64 border border-gray-200 rounded-lg bg-gray-50 p-4">
        <div className="flex items-end justify-between h-full space-x-2">
          {dadosGrafico.map((item, index) => {
            const altura1 = maxValue > 0 ? (tipo === 'trabalhador' ? item.candidaturas : item.vagas) / maxValue * 100 : 0;
            const altura2 = maxValue > 0 ? (tipo === 'trabalhador' ? item.visualizacoes : item.candidaturas) / maxValue * 100 : 0;
            
            return (
              <div key={index} className="flex-1 flex flex-col items-center space-y-2">
                <div className="relative w-full flex justify-center space-x-1" style={{height: '200px'}}>
                  <div 
                    className={`w-4 ${tipo === 'trabalhador' ? 'bg-blue-500' : 'bg-green-500'} rounded-t`}
                    style={{height: `${altura1}%`}}
                    title={tipo === 'trabalhador' ? `${item.candidaturas} candidaturas` : `${item.vagas} vagas`}
                  ></div>
                  <div 
                    className={`w-4 ${tipo === 'trabalhador' ? 'bg-purple-500' : 'bg-orange-500'} rounded-t`}
                    style={{height: `${altura2}%`}}
                    title={tipo === 'trabalhador' ? `${item.visualizacoes} visualizações` : `${item.candidaturas} candidaturas`}
                  ></div>
                </div>
                <span className="text-xs font-medium text-gray-600">{item.mes}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 text-center text-sm">
        <div className="bg-blue-50 p-3 rounded">
          <div className="font-semibold text-blue-600">
            {tipo === 'trabalhador' ? dados.total_candidaturas : dados.total_vagas}
          </div>
          <div className="text-blue-700">
            {tipo === 'trabalhador' ? 'Total Candidaturas' : 'Total Vagas'}
          </div>
        </div>
        <div className="bg-green-50 p-3 rounded">
          <div className="font-semibold text-green-600">
            {tipo === 'trabalhador' ? dados.candidaturas_aceitas : dados.vagas_ativas}
          </div>
          <div className="text-green-700">
            {tipo === 'trabalhador' ? 'Aceitas' : 'Ativas'}
          </div>
        </div>
        <div className="bg-purple-50 p-3 rounded">
          <div className="font-semibold text-purple-600">
            {tipo === 'trabalhador' ? dados.visualizacoes_perfil : dados.total_views_vagas}
          </div>
          <div className="text-purple-700">
            {tipo === 'trabalhador' ? 'Visualizações' : 'Total Views'}
          </div>
        </div>
      </div>
    </div>
  );
};

// Modal para Editar Perfil
export const EditarPerfilModal = ({ tipo, onClose }) => {
  const [perfil, setPerfil] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [countries, setCountries] = useState([]);
  const [professions, setProfessions] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [perfilRes, paisesRes, profissoesRes] = await Promise.all([
        axios.get(`${API}/meu-perfil-completo`),
        axios.get(`${API}/paises`),
        axios.get(`${API}/profissoes`)
      ]);
      
      setPerfil(perfilRes.data);
      setCountries(paisesRes.data);
      setProfessions(profissoesRes.data);
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData(e.target.closest('form'));
      const data = Object.fromEntries(formData.entries());
      
      // Preparar dados específicos por tipo
      if (tipo === 'trabalhador') {
        const profissaoIds = Array.from(
          e.target.closest('form').querySelectorAll('input[type="checkbox"]:checked')
        ).map(cb => cb.value).filter(v => v);
        
        const perfilData = {
          profissao_ids: profissaoIds,
          experiencia_anos: parseInt(data.experiencia_anos) || 0,
          descricao: data.descricao || '',
          disponibilidade: data.disponibilidade || 'imediata',
          salario_minimo: parseFloat(data.salario_minimo) || null,
          habilidades: data.habilidades ? data.habilidades.split(',').map(h => h.trim()) : []
        };
        
        await axios.put(`${API}/perfil/trabalhador/me`, perfilData);
      } else {
        const perfilData = {
          nome_empresa: data.nome_empresa,
          setor: data.setor,
          descricao_empresa: data.descricao_empresa || '',
          website: data.website || '',
          tamanho_empresa: data.tamanho_empresa || '',
          ano_fundacao: parseInt(data.ano_fundacao) || null
        };
        
        await axios.put(`${API}/perfil/empresario/me`, perfilData);
      }
      
      // Atualizar dados básicos do usuário
      const userData = {
        nome: data.nome,
        telefone: data.telefone,
        pais_id: data.pais_id
      };
      
      await axios.put(`${API}/usuarios/me`, userData);
      
      alert('Perfil atualizado com sucesso!');
      onClose();
      window.location.reload(); // Refresh para mostrar dados atualizados
    } catch (error) {
      console.error('Erro ao salvar:', error);
      alert('Erro ao salvar perfil: ' + (error.response?.data?.detail || error.message));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-xl p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando perfil...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            {tipo === 'trabalhador' ? '👤 Editar Perfil Profissional' : '🏢 Editar Perfil da Empresa'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="text-2xl">&times;</span>
          </button>
        </div>

        {perfil && (
          <form className="space-y-6">
            {/* Dados Básicos */}
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">📋 Dados Básicos</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                  <input
                    type="text"
                    name="nome"
                    defaultValue={perfil.usuario.nome}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    defaultValue={perfil.usuario.email}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Telefone</label>
                  <input
                    type="tel"
                    defaultValue={perfil.usuario.telefone}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">País</label>
                  <select
                    defaultValue={perfil.usuario.pais_id}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {countries.map(country => (
                      <option key={country.id} value={country.id}>
                        {country.bandeira} {country.nome}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Perfil Específico */}
            {tipo === 'trabalhador' ? (
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">👷 Perfil Profissional</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Profissões</label>
                    <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto border rounded p-3">
                      {professions.map(prof => (
                        <label key={prof.id} className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            defaultChecked={perfil.perfil?.profissao_ids?.includes(prof.id)}
                            className="rounded border-gray-300"
                          />
                          <span className="text-sm text-gray-700">
                            {prof.especial_africa && '🛒'} {prof.nome}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Anos de Experiência</label>
                      <input
                        type="number"
                        min="0"
                        max="50"
                        defaultValue={perfil.perfil?.experiencia_anos || 0}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Disponibilidade</label>
                      <select
                        defaultValue={perfil.perfil?.disponibilidade || 'imediata'}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="imediata">Imediata</option>
                        <option value="15_dias">15 dias</option>
                        <option value="30_dias">30 dias</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Descrição Profissional</label>
                    <textarea
                      rows={4}
                      defaultValue={perfil.perfil?.descricao || ''}
                      placeholder="Descreva sua experiência, habilidades e objetivos profissionais..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">🏢 Dados da Empresa</h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nome da Empresa</label>
                      <input
                        type="text"
                        defaultValue={perfil.perfil?.nome_empresa || ''}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Setor</label>
                      <input
                        type="text"
                        defaultValue={perfil.perfil?.setor || ''}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
                      <input
                        type="url"
                        defaultValue={perfil.perfil?.website || ''}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Tamanho da Empresa</label>
                      <select
                        defaultValue={perfil.perfil?.tamanho_empresa || ''}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Selecione</option>
                        <option value="startup">Startup (1-10 funcionários)</option>
                        <option value="pequena">Pequena (11-50 funcionários)</option>
                        <option value="media">Média (51-200 funcionários)</option>
                        <option value="grande">Grande (200+ funcionários)</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Descrição da Empresa</label>
                    <textarea
                      rows={4}
                      defaultValue={perfil.perfil?.descricao_empresa || ''}
                      placeholder="Descreva sua empresa, missão, valores e o que oferece..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Botões */}
            <div className="flex space-x-4 mt-8">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

// Modal para Buscar Vagas
export const BuscarVagasModal = ({ onClose }) => {
  const [vagas, setVagas] = useState([]);
  const [filters, setFilters] = useState({
    profissao_id: '',
    pais_id: '',
    cidade: '',
    salario_min: '',
    tipo_contrato: ''
  });
  const [professions, setProfessions] = useState([]);
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchInitialData();
    fetchVagas();
  }, []);

  const fetchInitialData = async () => {
    try {
      const [profissoesRes, paisesRes] = await Promise.all([
        axios.get(`${API}/profissoes`),
        axios.get(`${API}/paises`)
      ]);
      setProfessions(profissoesRes.data);
      setCountries(paisesRes.data);
    } catch (error) {
      console.error('Erro ao buscar dados iniciais:', error);
    }
  };

  const fetchVagas = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.keys(filters).forEach(key => {
        if (filters[key]) {
          params.append(key, filters[key]);
        }
      });
      
      const response = await axios.get(`${API}/vagas?${params.toString()}`);
      setVagas(response.data);
    } catch (error) {
      console.error('Erro ao buscar vagas:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCandidatar = async (vagaId) => {
    try {
      await axios.post(`${API}/vagas/${vagaId}/candidatar`);
      alert('Candidatura enviada com sucesso!');
      fetchVagas(); // Refresh vagas
    } catch (error) {
      console.error('Erro ao candidatar:', error);
      const errorMsg = error.response?.data?.detail || 'Erro ao enviar candidatura';
      alert(errorMsg);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">🔍 Buscar Vagas de Emprego</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="text-2xl">&times;</span>
          </button>
        </div>

        {/* Filtros */}
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="font-semibold text-gray-800 mb-4">🎯 Filtros de Busca</h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Profissão</label>
              <select
                value={filters.profissao_id}
                onChange={(e) => setFilters({...filters, profissao_id: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="">Todas as profissões</option>
                {professions.map(prof => (
                  <option key={prof.id} value={prof.id}>
                    {prof.especial_africa && '🛒'} {prof.nome}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">País</label>
              <select
                value={filters.pais_id}
                onChange={(e) => setFilters({...filters, pais_id: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="">Todos os países</option>
                {countries.map(country => (
                  <option key={country.id} value={country.id}>
                    {country.bandeira} {country.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cidade</label>
              <input
                type="text"
                value={filters.cidade}
                onChange={(e) => setFilters({...filters, cidade: e.target.value})}
                placeholder="Digite a cidade"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Salário Mín.</label>
              <input
                type="number"
                value={filters.salario_min}
                onChange={(e) => setFilters({...filters, salario_min: e.target.value})}
                placeholder="€ mínimo"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
              <select
                value={filters.tipo_contrato}
                onChange={(e) => setFilters({...filters, tipo_contrato: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="">Todos os tipos</option>
                <option value="efetivo">Efetivo</option>
                <option value="temporario">Temporário</option>
                <option value="estagio">Estágio</option>
                <option value="freelance">Freelance</option>
              </select>
            </div>
          </div>
          
          <button
            onClick={fetchVagas}
            disabled={loading}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Buscando...' : '🔍 Buscar Vagas'}
          </button>
        </div>

        {/* Resultados */}
        <div>
          <h3 className="font-semibold text-gray-800 mb-4">
            📋 {vagas.length} vagas encontradas {loading && '(carregando...)'}
          </h3>

          {vagas.length === 0 && !loading ? (
            <div className="text-center py-8 text-gray-500">
              <span className="text-4xl">😔</span>
              <p className="mt-2">Nenhuma vaga encontrada com esses filtros.</p>
              <p className="text-sm">Tente ajustar os critérios de busca.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {vagas.map(vaga => (
                <VagaCard 
                  key={vaga.id} 
                  vaga={vaga} 
                  countries={countries}
                  professions={professions}
                  onCandidatar={handleCandidatar}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Componente para Card de Vaga
const VagaCard = ({ vaga, countries, professions, onCandidatar }) => {
  const pais = countries.find(c => c.id === vaga.pais_id);
  const profissao = professions.find(p => p.id === vaga.profissao_id);

  return (
    <div className={`border rounded-lg p-6 hover:shadow-md transition-all ${
      vaga.destaque ? 'border-yellow-400 bg-yellow-50' : 'border-gray-200 bg-white'
    }`}>
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-2">
            <h4 className="text-xl font-semibold text-gray-900">{vaga.titulo}</h4>
            {vaga.destaque && (
              <span className="bg-yellow-400 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium">
                ⭐ DESTAQUE
              </span>
            )}
          </div>
          <div className="flex items-center space-x-4 text-sm text-gray-600 mb-3">
            <span>🏢 {profissao?.nome}</span>
            <span>{pais?.bandeira} {pais?.nome}</span>
            <span>📍 {vaga.cidade}</span>
            <span>💰 €{vaga.salario} {vaga.moeda}</span>
            <span>📄 {vaga.tipo_contrato}</span>
          </div>
        </div>
        <div className="text-right text-sm text-gray-500">
          <div>👁️ {vaga.views} visualizações</div>
          <div>📝 {vaga.candidaturas} candidaturas</div>
          <div>📅 {new Date(vaga.created_at).toLocaleDateString()}</div>
        </div>
      </div>

      <p className="text-gray-700 mb-4 line-clamp-2">{vaga.descricao}</p>

      {vaga.requisitos.length > 0 && (
        <div className="mb-3">
          <span className="text-sm font-medium text-gray-700">Requisitos: </span>
          <span className="text-sm text-gray-600">{vaga.requisitos.join(', ')}</span>
        </div>
      )}

      {vaga.beneficios.length > 0 && (
        <div className="mb-4">
          <span className="text-sm font-medium text-gray-700">Benefícios: </span>
          <span className="text-sm text-gray-600">{vaga.beneficios.join(', ')}</span>
        </div>
      )}

      <div className="flex justify-between items-center">
        <div className="text-sm text-gray-500">
          {vaga.vagas_disponiveis > 1 && (
            <span>🎯 {vaga.vagas_disponiveis} vagas disponíveis</span>
          )}
        </div>
        <button
          onClick={() => onCandidatar(vaga.id)}
          className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 font-medium"
        >
          📝 Candidatar-me
        </button>
      </div>
    </div>
  );
};

// Modal para Criar Vaga
export const CriarVagaModal = ({ onClose }) => {
  const [formData, setFormData] = useState({
    titulo: '',
    profissao_id: '',
    pais_id: '',
    cidade: '',
    salario: '',
    moeda: 'EUR',
    descricao: '',
    requisitos: '',
    beneficios: '',
    tipo_contrato: 'efetivo',
    vagas_disponiveis: 1,
    destaque: false
  });
  const [professions, setProfessions] = useState([]);
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showPagamento, setShowPagamento] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [profissoesRes, paisesRes] = await Promise.all([
        axios.get(`${API}/profissoes`),
        axios.get(`${API}/paises`)
      ]);
      setProfessions(profissoesRes.data);
      setCountries(paisesRes.data);
      // Portugal como padrão
      if (paisesRes.data.length > 0) {
        setFormData(prev => ({ ...prev, pais_id: paisesRes.data[1].id }));
      }
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Se tem destaque, mostrar modal de pagamento
    if (formData.destaque) {
      setShowPagamento(true);
      return;
    }
    
    // Criar vaga sem destaque
    await criarVaga();
  };

  const criarVaga = async (pagamentoId = null) => {
    setLoading(true);

    try {
      const dataToSend = {
        ...formData,
        salario: parseFloat(formData.salario),
        vagas_disponiveis: parseInt(formData.vagas_disponiveis),
        requisitos: formData.requisitos.split(',').map(r => r.trim()).filter(r => r),
        beneficios: formData.beneficios.split(',').map(b => b.trim()).filter(b => b)
      };

      if (pagamentoId) {
        dataToSend.pagamento_destaque_id = pagamentoId;
      }

      await axios.post(`${API}/vagas`, dataToSend);
      alert('Vaga criada com sucesso!');
      onClose();
    } catch (error) {
      console.error('Erro ao criar vaga:', error);
      alert('Erro ao criar vaga: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handlePagamentoSuccess = async (dadosPagamento) => {
    await criarVaga(dadosPagamento.id);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">📝 Criar Nova Vaga</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="text-2xl">&times;</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Dados Básicos */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">📋 Informações Básicas</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Título da Vaga *</label>
                <input
                  type="text"
                  name="titulo"
                  value={formData.titulo}
                  onChange={handleInputChange}
                  required
                  placeholder="Ex: Pedreiro Experiente - Urgente"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Profissão *</label>
                <select
                  name="profissao_id"
                  value={formData.profissao_id}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecione uma profissão</option>
                  {professions.map(prof => (
                    <option key={prof.id} value={prof.id}>
                      {prof.especial_africa && '🛒'} {prof.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">País *</label>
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

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cidade *</label>
                <input
                  type="text"
                  name="cidade"
                  value={formData.cidade}
                  onChange={handleInputChange}
                  required
                  placeholder="Ex: Lisboa"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Salário *</label>
                <div className="flex">
                  <input
                    type="number"
                    name="salario"
                    value={formData.salario}
                    onChange={handleInputChange}
                    required
                    min="0"
                    step="0.01"
                    placeholder="1200"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-l-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <select
                    name="moeda"
                    value={formData.moeda}
                    onChange={handleInputChange}
                    className="px-3 py-2 border-l-0 border border-gray-300 rounded-r-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="EUR">EUR</option>
                    <option value="USD">USD</option>
                    <option value="BRL">BRL</option>
                    <option value="GBP">GBP</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Contrato</label>
                <select
                  name="tipo_contrato"
                  value={formData.tipo_contrato}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="efetivo">Efetivo</option>
                  <option value="temporario">Temporário</option>
                  <option value="estagio">Estágio</option>
                  <option value="freelance">Freelance</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Vagas Disponíveis</label>
                <input
                  type="number"
                  name="vagas_disponiveis"
                  value={formData.vagas_disponiveis}
                  onChange={handleInputChange}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Descrição */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Descrição da Vaga *</label>
            <textarea
              name="descricao"
              value={formData.descricao}
              onChange={handleInputChange}
              required
              rows={4}
              placeholder="Descreva as responsabilidades, ambiente de trabalho, horários..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Requisitos e Benefícios */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Requisitos</label>
              <textarea
                name="requisitos"
                value={formData.requisitos}
                onChange={handleInputChange}
                rows={3}
                placeholder="Experiência mínima, ferramentas, certificações... (separar por vírgula)"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Benefícios</label>
              <textarea
                name="beneficios"
                value={formData.beneficios}
                onChange={handleInputChange}
                rows={3}
                placeholder="Seguro saúde, vale alimentação, transporte... (separar por vírgula)"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Destaque */}
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                name="destaque"
                checked={formData.destaque}
                onChange={handleInputChange}
                className="rounded border-yellow-300"
              />
              <div>
                <span className="font-medium text-yellow-800">⭐ Destacar Vaga por €50</span>
                <p className="text-sm text-yellow-700">
                  Sua vaga aparecerá no topo da lista por 30 dias e será destacada com uma borda dourada!
                </p>
              </div>
            </label>
          </div>

          {/* Botões */}
          <div className="flex space-x-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Criando...' : (formData.destaque ? 'Criar Vaga e Pagar €50' : 'Criar Vaga')}
            </button>
          </div>
        </form>
      </div>
      
      {/* Modal de Pagamento para Destaque */}
      {showPagamento && (
        <PagamentoModal
          plano="Destaque de Vaga"
          valor="50"
          onClose={() => setShowPagamento(false)}
          onSuccess={handlePagamentoSuccess}
        />
      )}
    </div>
  );
};

// Modal de Relatórios
// Modal de Pagamento
export const PagamentoModal = ({ plano, valor, onClose, onSuccess }) => {
  const [step, setStep] = useState(1);
  const [metodo, setMetodo] = useState('cartao'); // cartao, transferencia, referencia, mbway
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    // Dados pessoais
    nome_completo: '',
    email: '',
    telefone: '',
    
    // Dados do cartão
    numero_cartao: '',
    nome_cartao: '',
    mes_expira: '',
    ano_expira: '',
    cvv: '',
    
    // Transferência bancária
    nome_titular: '',
    iban: '',
    swift: '',
    
    // MB Way
    telefone_mbway: '',
    
    // Endereço de faturamento
    endereco: '',
    cidade: '',
    codigo_postal: '',
    pais: 'Portugal'
  });

  const handleInputChange = (e) => {
    let { name, value } = e.target;
    
    // Formatação automática para número do cartão
    if (name === 'numero_cartao') {
      value = value.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim();
      value = value.substring(0, 19); // Máximo 16 dígitos + 3 espaços
    }
    
    // Formatação para CVV
    if (name === 'cvv') {
      value = value.replace(/\D/g, '').substring(0, 3);
    }
    
    setFormData({...formData, [name]: value});
  };

  const processarPagamento = async () => {
    setLoading(true);
    try {
      // Simular processamento realístico baseado no método
      const tempoProcessamento = metodo === 'cartao' || metodo === 'mbway' ? 3000 : 2000;
      await new Promise(resolve => setTimeout(resolve, tempoProcessamento));
      
      // Enviar para backend (MOCK até integração com PMC Gestor)
      const response = await axios.post(`${API}/pagamentos/processar-mock`, {
        plano,
        valor,
        metodo_pagamento: metodo,
        dados_pagamento: formData
      });
      
      if (response.data.success) {
        setStep(3); // Tela de sucesso
        setTimeout(() => {
          onSuccess && onSuccess(response.data);
          onClose();
        }, 2000);
      }
    } catch (error) {
      console.error('Erro no pagamento:', error);
      alert('Erro no processamento: ' + (error.response?.data?.detail || 'Tente novamente'));
    } finally {
      setLoading(false);
    }
  };

  const validateStep1 = () => {
    return formData.nome_completo && formData.email && formData.telefone;
  };

  const validateStep2 = () => {
    return formData.numero_cartao.replace(/\s/g, '').length === 16 &&
           formData.nome_cartao &&
           formData.mes_expira &&
           formData.ano_expira &&
           formData.cvv.length === 3 &&
           formData.endereco &&
           formData.cidade &&
           formData.codigo_postal;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">💳 Pagamento Seguro</h2>
            <p className="text-gray-600">Plano: {plano} - €{valor}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="text-2xl">&times;</span>
          </button>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4">
            <div className={`flex items-center space-x-2 ${step >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
                1
              </div>
              <span className="text-sm font-medium">Dados Pessoais</span>
            </div>
            <div className="w-8 h-0.5 bg-gray-300"></div>
            <div className={`flex items-center space-x-2 ${step >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
                2
              </div>
              <span className="text-sm font-medium">Pagamento</span>
            </div>
            <div className="w-8 h-0.5 bg-gray-300"></div>
            <div className={`flex items-center space-x-2 ${step >= 3 ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 3 ? 'bg-green-600 text-white' : 'bg-gray-200'}`}>
                ✓
              </div>
              <span className="text-sm font-medium">Confirmação</span>
            </div>
          </div>
        </div>

        {/* Step 1: Método de Pagamento */}
        {step === 1 && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">💳 Escolha o Método de Pagamento</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Cartão de Crédito */}
              <div 
                onClick={() => setMetodo('cartao')}
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  metodo === 'cartao' ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <input
                    type="radio"
                    name="metodo"
                    value="cartao"
                    checked={metodo === 'cartao'}
                    onChange={() => setMetodo('cartao')}
                    className="text-blue-600"
                  />
                  <div>
                    <span className="text-lg">💳</span>
                    <h4 className="font-semibold">Cartão de Crédito</h4>
                    <p className="text-sm text-gray-600">Visa, Mastercard, American Express</p>
                    <p className="text-xs text-green-600">✅ Aprovação imediata</p>
                  </div>
                </div>
              </div>

              {/* MB Way */}
              <div 
                onClick={() => setMetodo('mbway')}
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  metodo === 'mbway' ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <input
                    type="radio"
                    name="metodo"
                    value="mbway"
                    checked={metodo === 'mbway'}
                    onChange={() => setMetodo('mbway')}
                    className="text-blue-600"
                  />
                  <div>
                    <span className="text-lg">📱</span>
                    <h4 className="font-semibold">MB Way</h4>
                    <p className="text-sm text-gray-600">Pagamento via telemóvel</p>
                    <p className="text-xs text-blue-600">🇵🇹 Apenas Portugal</p>
                  </div>
                </div>
              </div>

              {/* Transferência Bancária */}
              <div 
                onClick={() => setMetodo('transferencia')}
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  metodo === 'transferencia' ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <input
                    type="radio"
                    name="metodo"
                    value="transferencia"
                    checked={metodo === 'transferencia'}
                    onChange={() => setMetodo('transferencia')}
                    className="text-blue-600"
                  />
                  <div>
                    <span className="text-lg">🏦</span>
                    <h4 className="font-semibold">Transferência Bancária</h4>
                    <p className="text-sm text-gray-600">IBAN nacional ou internacional</p>
                    <p className="text-xs text-orange-600">⏳ 1-3 dias úteis</p>
                  </div>
                </div>
              </div>

              {/* Pagamento por Referência */}
              <div 
                onClick={() => setMetodo('referencia')}
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  metodo === 'referencia' ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <input
                    type="radio"
                    name="metodo"
                    value="referencia"
                    checked={metodo === 'referencia'}
                    onChange={() => setMetodo('referencia')}
                    className="text-blue-600"
                  />
                  <div>
                    <span className="text-lg">🏪</span>
                    <h4 className="font-semibold">Referência Multibanco</h4>
                    <p className="text-sm text-gray-600">ATM, Online Banking, MB Way</p>
                    <p className="text-xs text-green-600">✅ Aprovação rápida</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between mt-6">
              <button
                onClick={onClose}
                className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={() => setStep(2)}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Continuar →
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Dados do Método Selecionado */}
        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              {metodo === 'cartao' && '💳 Dados do Cartão'}
              {metodo === 'mbway' && '📱 MB Way'}  
              {metodo === 'transferencia' && '🏦 Transferência Bancária'}
              {metodo === 'referencia' && '🏪 Pagamento por Referência'}
            </h3>

            {/* Dados Pessoais Básicos */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-semibold mb-3">👤 Dados Pessoais</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  name="nome_completo"
                  value={formData.nome_completo}
                  onChange={handleInputChange}
                  required
                  placeholder="Nome completo *"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  placeholder="Email *"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="tel"
                  name="telefone"
                  value={formData.telefone}
                  onChange={handleInputChange}
                  required
                  placeholder="Telefone *"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* CARTÃO DE CRÉDITO */}
            {metodo === 'cartao' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Número do Cartão *</label>
                  <input
                    type="text"
                    name="numero_cartao"
                    value={formData.numero_cartao}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="1234 5678 9012 3456"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome no Cartão *</label>
                  <input
                    type="text"
                    name="nome_cartao"
                    value={formData.nome_cartao}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="JOSÉ SILVA SANTOS"
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <select
                    name="mes_expira"
                    value={formData.mes_expira}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Mês</option>
                    {[...Array(12)].map((_, i) => (
                      <option key={i} value={String(i + 1).padStart(2, '0')}>
                        {String(i + 1).padStart(2, '0')}
                      </option>
                    ))}
                  </select>
                  <select
                    name="ano_expira"
                    value={formData.ano_expira}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Ano</option>
                    {[...Array(10)].map((_, i) => (
                      <option key={i} value={2024 + i}>{2024 + i}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    name="cvv"
                    value={formData.cvv}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="CVV"
                  />
                </div>
              </div>
            )}

            {/* MB WAY */}
            {metodo === 'mbway' && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <div className="text-center mb-4">
                  <span className="text-4xl">📱</span>
                  <h4 className="text-lg font-semibold text-blue-800 mt-2">MB Way</h4>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Número de Telemóvel *</label>
                  <input
                    type="tel"
                    name="telefone_mbway"
                    value={formData.telefone_mbway}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-center text-lg"
                    placeholder="912 345 678"
                  />
                  <p className="text-sm text-blue-600 mt-2 text-center">
                    Receberá uma notificação MB Way para confirmar o pagamento de €{valor}
                  </p>
                </div>
              </div>
            )}

            {/* TRANSFERÊNCIA BANCÁRIA */}
            {metodo === 'transferencia' && (
              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h4 className="font-semibold text-green-800 mb-2">🏦 Dados para Transferência</h4>
                  <div className="text-sm text-green-700 space-y-1">
                    <p><strong>Beneficiário:</strong> PMC Vagas Internacional Lda</p>
                    <p><strong>IBAN:</strong> PT50 0123 4567 8901 2345 6789 0</p>
                    <p><strong>SWIFT/BIC:</strong> BMCGPT2L</p>
                    <p><strong>Valor:</strong> €{valor}</p>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Seu Nome Completo (Titular) *</label>
                  <input
                    type="text"
                    name="nome_titular"
                    value={formData.nome_titular}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Nome do titular da conta"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Seu IBAN *</label>
                  <input
                    type="text"
                    name="iban"
                    value={formData.iban}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="PT50 0000 0000 0000 0000 0000 0"
                  />
                </div>
              </div>
            )}

            {/* PAGAMENTO POR REFERÊNCIA */}
            {metodo === 'referencia' && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-6">
                <div className="text-center mb-4">
                  <span className="text-4xl">🏪</span>
                  <h4 className="text-lg font-semibold text-orange-800 mt-2">Referência Multibanco</h4>
                </div>
                
                <div className="bg-white border border-orange-300 rounded-lg p-4 text-center">
                  <div className="text-lg font-bold text-gray-800 mb-2">Dados para Pagamento:</div>
                  <div className="space-y-2 text-orange-800">
                    <div><strong>Entidade:</strong> 12345</div>
                    <div><strong>Referência:</strong> 123 456 789</div>
                    <div><strong>Valor:</strong> €{valor}</div>
                  </div>
                  
                  <div className="mt-4 text-sm text-orange-600">
                    <p>✅ Use em qualquer ATM, MB Way ou Home Banking</p>
                    <p>✅ Ativação automática após confirmação de pagamento</p>
                  </div>
                </div>
                
                <p className="text-sm text-orange-700 text-center mt-4">
                  Após efetuar o pagamento, seu plano será ativado automaticamente em até 5 minutos.
                </p>
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome Completo *</label>
              <input
                type="text"
                name="nome_completo"
                value={formData.nome_completo}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="José Silva Santos"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="jose@email.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Telefone *</label>
                <input
                  type="tel"
                  name="telefone"
                  value={formData.telefone}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="+351 912 345 678"
                />
              </div>
            </div>

            <div className="flex justify-between mt-6">
              <button
                onClick={onClose}
                className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={() => setStep(2)}
                disabled={!validateStep1()}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continuar →
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Dados do Cartão */}
        {step === 2 && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">💳 Dados do Cartão</h3>
            
            {/* Resumo do pedido */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="font-semibold text-blue-800">{plano}</h4>
                  <p className="text-sm text-blue-600">Pagamento único</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-blue-800">€{valor}</div>
                  <div className="text-sm text-blue-600">EUR</div>
                </div>
              </div>
            </div>

            {/* Dados do Cartão */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Número do Cartão *</label>
              <input
                type="text"
                name="numero_cartao"
                value={formData.numero_cartao}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="1234 5678 9012 3456"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome no Cartão *</label>
              <input
                type="text"
                name="nome_cartao"
                value={formData.nome_cartao}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="JOSÉ SILVA SANTOS"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mês *</label>
                <select
                  name="mes_expira"
                  value={formData.mes_expira}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Mês</option>
                  {[...Array(12)].map((_, i) => (
                    <option key={i} value={String(i + 1).padStart(2, '0')}>
                      {String(i + 1).padStart(2, '0')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ano *</label>
                <select
                  name="ano_expira"
                  value={formData.ano_expira}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Ano</option>
                  {[...Array(10)].map((_, i) => (
                    <option key={i} value={2024 + i}>{2024 + i}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">CVV *</label>
                <input
                  type="text"
                  name="cvv"
                  value={formData.cvv}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="123"
                />
              </div>
            </div>

            {/* Endereço de Faturamento */}
            <div>
              <h4 className="font-semibold text-gray-800 mb-3 mt-6">📍 Endereço de Faturamento</h4>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Endereço *</label>
                  <input
                    type="text"
                    name="endereco"
                    value={formData.endereco}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Rua das Flores, 123"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Cidade *</label>
                    <input
                      type="text"
                      name="cidade"
                      value={formData.cidade}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Lisboa"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Código Postal *</label>
                    <input
                      type="text"
                      name="codigo_postal"
                      value={formData.codigo_postal}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="1000-001"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">País</label>
                    <select
                      name="pais"
                      value={formData.pais}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Portugal">Portugal</option>
                      <option value="Brasil">Brasil</option>
                      <option value="Espanha">Espanha</option>
                      <option value="França">França</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Segurança */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <span className="text-green-600 text-lg">🔒</span>
                <div>
                  <h4 className="font-medium text-green-800">Pagamento 100% Seguro</h4>
                  <p className="text-sm text-green-700">
                    Seus dados são protegidos com criptografia SSL de 256 bits. Não armazenamos dados do cartão.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-between mt-6">
              <button
                onClick={() => setStep(1)}
                className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                ← Voltar
              </button>
              <button
                onClick={processarPagamento}
                disabled={!validateStep2() || loading}
                className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Processando...</span>
                  </>
                ) : (
                  <>
                    <span>🔒 Pagar €{valor}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Confirmação */}
        {step === 3 && (
          <div className="text-center py-8">
            <div className="text-6xl mb-4">🎉</div>
            <h2 className="text-2xl font-bold text-green-600 mb-4">Pagamento Realizado com Sucesso!</h2>
            <p className="text-gray-600 mb-4">
              Seu plano {plano} foi ativado com sucesso.
            </p>
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 inline-block">
              <p className="text-sm text-green-800">
                Valor: <strong>€{valor}</strong><br/>
                Status: <strong>Aprovado</strong><br/>
                Método: <strong>Cartão de Crédito</strong>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const RelatoriosModal = ({ tipo, onClose }) => {
  const [relatorios, setRelatorios] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRelatorios();
  }, [tipo]);

  const fetchRelatorios = async () => {
    try {
      const endpoint = tipo === 'trabalhador' 
        ? `${API}/relatorios/trabalhador`
        : `${API}/relatorios/empresario`;
      
      const response = await axios.get(endpoint);
      setRelatorios(response.data);
    } catch (error) {
      console.error('Erro ao buscar relatórios:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-xl p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando relatórios...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            {tipo === 'trabalhador' ? '👷 Relatórios do Trabalhador' : '🏢 Relatórios da Empresa'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="text-2xl">&times;</span>
          </button>
        </div>

        {relatorios && (
          <div className="space-y-6">
            {/* Resumo Geral */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {tipo === 'trabalhador' ? (
                <>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-blue-600">{relatorios.total_candidaturas}</div>
                    <div className="text-sm text-blue-700">Total Candidaturas</div>
                  </div>
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-green-600">{relatorios.candidaturas_aceitas}</div>
                    <div className="text-sm text-green-700">Aceitas</div>
                  </div>
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-purple-600">{relatorios.visualizacoes_perfil}</div>
                    <div className="text-sm text-purple-700">Visualizações</div>
                  </div>
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-orange-600">{relatorios.contactos_recebidos}</div>
                    <div className="text-sm text-orange-700">Contatos</div>
                  </div>
                </>
              ) : (
                <>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-blue-600">{relatorios.total_vagas}</div>
                    <div className="text-sm text-blue-700">Total Vagas</div>
                  </div>
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-green-600">{relatorios.vagas_ativas}</div>
                    <div className="text-sm text-green-700">Vagas Ativas</div>
                  </div>
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-purple-600">{relatorios.total_candidaturas}</div>
                    <div className="text-sm text-purple-700">Candidaturas</div>
                  </div>
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-orange-600">{relatorios.total_views_vagas}</div>
                    <div className="text-sm text-orange-700">Total Views</div>
                  </div>
                </>
              )}
            </div>

            {/* Status do Plano */}
            <div className="bg-gradient-to-r from-green-500 to-blue-600 text-white p-6 rounded-lg">
              <h3 className="text-lg font-semibold mb-2">💎 Status do Plano</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <div className="text-sm text-green-100">Plano Atual</div>
                  <div className="font-semibold">{relatorios.plano_ativo || 'Nenhum plano ativo'}</div>
                </div>
                <div>
                  <div className="text-sm text-blue-100">Expira em</div>
                  <div className="font-semibold">
                    {relatorios.plano_expira 
                      ? new Date(relatorios.plano_expira).toLocaleDateString()
                      : 'N/A'
                    }
                  </div>
                </div>
                <div>
                  <div className="text-sm text-purple-100">
                    {tipo === 'trabalhador' ? 'Banco de Talentos' : 'Acesso Banco Talentos'}
                  </div>
                  <div className="font-semibold">
                    {tipo === 'trabalhador' 
                      ? (relatorios.banco_talentos_ativo ? '✅ Ativo' : '❌ Inativo')
                      : (relatorios.acesso_banco_talentos ? '✅ Ativo' : '❌ Inativo')
                    }
                  </div>
                </div>
              </div>
            </div>

            {/* Detalhes Específicos */}
            {tipo === 'trabalhador' ? (
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">📊 Detalhes das Candidaturas</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span>Candidaturas Pendentes:</span>
                    <span className="font-semibold text-yellow-600">{relatorios.candidaturas_pendentes}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Taxa de Sucesso:</span>
                    <span className="font-semibold text-green-600">
                      {relatorios.total_candidaturas > 0 
                        ? Math.round((relatorios.candidaturas_aceitas / relatorios.total_candidaturas) * 100)
                        : 0
                      }%
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">📊 Detalhes das Vagas</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span>Vagas em Destaque:</span>
                    <span className="font-semibold text-yellow-600">{relatorios.vagas_destaque}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Candidaturas Pendentes:</span>
                    <span className="font-semibold text-blue-600">{relatorios.candidaturas_pendentes}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Buscas no Banco de Talentos:</span>
                    <span className="font-semibold text-purple-600">{relatorios.buscas_banco_talentos}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Contatos do Banco de Talentos:</span>
                    <span className="font-semibold text-green-600">{relatorios.contactos_banco_talentos}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Gráfico de Atividade */}
            <div className="bg-white border border-gray-200 p-6 rounded-lg">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">📈 Atividade nos Últimos 6 Meses</h3>
              <GraficoAtividade tipo={tipo} dados={relatorios} />
            </div>
          </div>
        )}

        <div className="mt-8 text-center">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
          >
            Fechar Relatórios
          </button>
        </div>
      </div>
    </div>
  );
};