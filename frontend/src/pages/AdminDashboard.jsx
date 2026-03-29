import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, API } from "@/App";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { 
  Wallet, Users, Car, TrendingUp, LogOut, Settings,
  DollarSign, Percent, RefreshCw, Loader2, ArrowUpRight, ArrowDownLeft,
  Download, UserPlus, CheckCircle, XCircle, Clock, BarChart3
} from "lucide-react";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  
  const [dashboard, setDashboard] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [commissionRate, setCommissionRate] = useState(7);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview"); // overview, transactions, drivers
  
  // Commission dialog
  const [commissionDialogOpen, setCommissionDialogOpen] = useState(false);
  const [newCommission, setNewCommission] = useState("");
  const [savingCommission, setSavingCommission] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [dashboardRes, transactionsRes, commissionRes, usersRes] = await Promise.all([
        axios.get(`${API}/admin/dashboard`, { withCredentials: true }),
        axios.get(`${API}/admin/transactions?limit=100`, { withCredentials: true }),
        axios.get(`${API}/admin/commission`, { withCredentials: true }),
        axios.get(`${API}/admin/users`, { withCredentials: true }).catch(() => ({ data: [] }))
      ]);
      
      setDashboard(dashboardRes.data);
      setTransactions(transactionsRes.data);
      setCommissionRate(commissionRes.data.rate);
      setDrivers(usersRes.data?.filter?.(u => u.role === "driver") || []);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCommission = async () => {
    const rate = parseFloat(newCommission);
    if (isNaN(rate) || rate < 0 || rate > 50) {
      toast.error("Taxa inválida (0-50%)");
      return;
    }

    setSavingCommission(true);
    try {
      await axios.put(`${API}/admin/commission`, {
        commission_rate: rate
      }, { withCredentials: true });
      
      setCommissionRate(rate);
      setCommissionDialogOpen(false);
      toast.success("Taxa de comissão atualizada!");
    } catch (error) {
      toast.error("Erro ao atualizar taxa");
    } finally {
      setSavingCommission(false);
    }
  };

  const handleExportCSV = () => {
    const headers = ["ID", "Tipo", "Descrição", "Valor", "Data"];
    const rows = transactions.map(t => [
      t.transaction_id,
      t.type,
      t.description,
      t.amount,
      new Date(t.created_at).toLocaleDateString('pt-AO')
    ]);
    
    const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pmc_transacoes_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Relatório exportado!");
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const formatCurrency = (value) => {
    return `${(value || 0).toLocaleString('pt-AO')} Kz`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-[#475569]">A carregar dashboard...</p>
        </div>
      </div>
    );
  }

  // Calculate percentages for mini charts
  const completedPercent = dashboard?.trips?.total 
    ? Math.round((dashboard.trips.completed / dashboard.trips.total) * 100) 
    : 0;

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <header className="bg-white border-b border-[#E2E8F0] px-6 py-4 sticky top-0 z-40">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <img 
              src="https://customer-assets.emergentagent.com/job_mobility-hub-ao/artifacts/x84nkfdk_image_2dd54583-bc62-4a77-a5d8-051a845fd64e.png" 
              alt="PMC Logo" 
              className="h-10 w-auto"
            />
            <div>
              <p className="text-sm text-[#475569]">Painel de Gestão</p>
              <p className="font-semibold text-[#0F172A]">PMC Angola</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              size="sm"
              onClick={fetchData}
              className="gap-2"
              data-testid="refresh-btn"
            >
              <RefreshCw className="w-4 h-4" />
              Atualizar
            </Button>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={handleLogout}
              data-testid="logout-btn"
            >
              <LogOut className="w-5 h-5 text-[#475569]" />
            </Button>
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-8">
            <button
              onClick={() => setActiveTab("overview")}
              className={`py-4 border-b-2 font-medium text-sm transition-colors ${
                activeTab === "overview" 
                  ? "border-[#2563EB] text-[#2563EB]" 
                  : "border-transparent text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              Visão Geral
            </button>
            <button
              onClick={() => setActiveTab("transactions")}
              className={`py-4 border-b-2 font-medium text-sm transition-colors ${
                activeTab === "transactions" 
                  ? "border-[#2563EB] text-[#2563EB]" 
                  : "border-transparent text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              Transações
            </button>
            <button
              onClick={() => setActiveTab("drivers")}
              className={`py-4 border-b-2 font-medium text-sm transition-colors ${
                activeTab === "drivers" 
                  ? "border-[#2563EB] text-[#2563EB]" 
                  : "border-transparent text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              Motoristas
            </button>
          </div>
        </div>
      </div>

      <main className="px-6 py-6 max-w-7xl mx-auto">
        {activeTab === "overview" && (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {/* Total Users */}
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-5" data-testid="stat-users">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg bg-[#2563EB]/10 flex items-center justify-center">
                    <Users className="w-5 h-5 text-[#2563EB]" />
                  </div>
                  <span className="text-xs text-[#16A34A] font-medium bg-[#16A34A]/10 px-2 py-1 rounded-full">
                    +{dashboard?.users?.total || 0}
                  </span>
                </div>
                <p className="text-2xl font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
                  {dashboard?.users?.total || 0}
                </p>
                <p className="text-sm text-[#475569]">Utilizadores</p>
                <div className="flex gap-4 mt-2 text-xs">
                  <span className="text-[#475569]">{dashboard?.users?.passengers || 0} passageiros</span>
                  <span className="text-[#F37021]">{dashboard?.users?.drivers || 0} motoristas</span>
                </div>
              </div>

              {/* Wallet Balance */}
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-5" data-testid="stat-wallets">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg bg-[#F37021]/10 flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-[#F37021]" />
                  </div>
                </div>
                <p className="text-2xl font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
                  {formatCurrency(dashboard?.wallets?.total_balance)}
                </p>
                <p className="text-sm text-[#475569]">Em Carteiras</p>
                <p className="text-xs text-[#94A3B8] mt-2">
                  {formatCurrency(dashboard?.wallets?.total_frozen)} congelados
                </p>
              </div>

              {/* Trips */}
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-5" data-testid="stat-trips">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg bg-[#16A34A]/10 flex items-center justify-center">
                    <Car className="w-5 h-5 text-[#16A34A]" />
                  </div>
                  <span className="text-xs text-[#475569] font-medium">
                    {completedPercent}% concluídas
                  </span>
                </div>
                <p className="text-2xl font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
                  {dashboard?.trips?.total || 0}
                </p>
                <p className="text-sm text-[#475569]">Viagens</p>
                {/* Mini progress bar */}
                <div className="mt-3 h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[#16A34A] rounded-full transition-all"
                    style={{ width: `${completedPercent}%` }}
                  ></div>
                </div>
              </div>

              {/* Revenue */}
              <div className="bg-gradient-to-br from-[#2563EB] to-[#1d4ed8] rounded-xl p-5 text-white" data-testid="stat-revenue">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-white" />
                  </div>
                </div>
                <p className="text-2xl font-bold font-['Cabinet_Grotesk']">
                  {formatCurrency(dashboard?.revenue?.total_commission)}
                </p>
                <p className="text-sm text-white/80">Receita (Comissões)</p>
                <p className="text-xs text-white/60 mt-2">
                  GMV: {formatCurrency(dashboard?.revenue?.total_gmv)}
                </p>
              </div>
            </div>

            {/* Commission & Quick Stats */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              {/* Commission Rate */}
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-6" data-testid="commission-card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-[#0F172A] font-['Cabinet_Grotesk']">Taxa de Comissão</h3>
                  <Dialog open={commissionDialogOpen} onOpenChange={setCommissionDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="gap-2" data-testid="edit-commission-btn">
                        <Settings className="w-4 h-4" />
                        Editar
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Definir Taxa de Comissão</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 pt-4">
                        <div>
                          <label className="text-sm font-medium text-[#0F172A] mb-2 block">
                            Nova taxa (%)
                          </label>
                          <Input
                            type="number"
                            placeholder={commissionRate.toString()}
                            value={newCommission}
                            onChange={(e) => setNewCommission(e.target.value)}
                            className="h-12"
                            min="0"
                            max="50"
                            step="0.5"
                            data-testid="commission-input"
                          />
                        </div>
                        <Button
                          onClick={handleUpdateCommission}
                          disabled={savingCommission}
                          className="w-full h-12 bg-[#2563EB] hover:bg-[#1d4ed8]"
                          data-testid="save-commission-btn"
                        >
                          {savingCommission ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                          ) : (
                            "Guardar Alterações"
                          )}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl bg-[#2563EB]/10 flex items-center justify-center">
                    <Percent className="w-8 h-8 text-[#2563EB]" />
                  </div>
                  <div>
                    <p className="text-4xl font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
                      {commissionRate}%
                    </p>
                    <p className="text-sm text-[#475569]">por viagem</p>
                  </div>
                </div>
              </div>

              {/* Trip Status Breakdown */}
              <div className="lg:col-span-2 bg-white rounded-xl border border-[#E2E8F0] p-6">
                <h3 className="font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mb-4">
                  Estado das Viagens
                </h3>
                
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-4 rounded-xl bg-[#16A34A]/5">
                    <CheckCircle className="w-8 h-8 text-[#16A34A] mx-auto mb-2" />
                    <p className="text-2xl font-bold text-[#0F172A]">{dashboard?.trips?.completed || 0}</p>
                    <p className="text-xs text-[#475569]">Concluídas</p>
                  </div>
                  <div className="text-center p-4 rounded-xl bg-[#F37021]/5">
                    <Clock className="w-8 h-8 text-[#F37021] mx-auto mb-2" />
                    <p className="text-2xl font-bold text-[#0F172A]">{dashboard?.trips?.pending || 0}</p>
                    <p className="text-xs text-[#475569]">Pendentes</p>
                  </div>
                  <div className="text-center p-4 rounded-xl bg-[#94A3B8]/5">
                    <XCircle className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
                    <p className="text-2xl font-bold text-[#0F172A]">0</p>
                    <p className="text-xs text-[#475569]">Canceladas</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Transactions Preview */}
            <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
              <div className="p-6 border-b border-[#E2E8F0] flex items-center justify-between">
                <h3 className="font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
                  Transações Recentes
                </h3>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setActiveTab("transactions")}
                  className="text-[#2563EB]"
                >
                  Ver todas
                </Button>
              </div>
              
              <div className="divide-y divide-[#E2E8F0]">
                {transactions.slice(0, 5).map((txn) => (
                  <div key={txn.transaction_id} className="px-6 py-4 flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      txn.amount > 0 ? "bg-[#16A34A]/10" : "bg-[#E11D48]/10"
                    }`}>
                      {txn.amount > 0 ? (
                        <ArrowDownLeft className="w-5 h-5 text-[#16A34A]" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5 text-[#E11D48]" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-[#0F172A] text-sm">{txn.description}</p>
                      <p className="text-xs text-[#94A3B8]">
                        {new Date(txn.created_at).toLocaleDateString('pt-AO')}
                      </p>
                    </div>
                    <p className={`font-semibold ${txn.amount > 0 ? "text-[#16A34A]" : "text-[#E11D48]"}`}>
                      {txn.amount > 0 ? "+" : ""}{formatCurrency(txn.amount)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === "transactions" && (
          <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
            <div className="p-6 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
                Todas as Transações
              </h3>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleExportCSV}
                className="gap-2"
                data-testid="export-csv-btn"
              >
                <Download className="w-4 h-4" />
                Exportar CSV
              </Button>
            </div>
            
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead>Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-[#94A3B8]">
                        Nenhuma transação registada
                      </TableCell>
                    </TableRow>
                  ) : (
                    transactions.map((txn) => (
                      <TableRow key={txn.transaction_id}>
                        <TableCell className="font-mono text-xs text-[#94A3B8]">
                          {txn.transaction_id.slice(-8)}
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                            txn.type === 'topup' ? 'bg-[#16A34A]/10 text-[#16A34A]' :
                            txn.type === 'payment' ? 'bg-[#E11D48]/10 text-[#E11D48]' :
                            txn.type === 'freeze' ? 'bg-blue-100 text-blue-600' :
                            txn.type === 'earnings' ? 'bg-[#16A34A]/10 text-[#16A34A]' :
                            'bg-gray-100 text-gray-600'
                          }`}>
                            {txn.type === 'topup' ? 'Carregamento' :
                             txn.type === 'payment' ? 'Pagamento' :
                             txn.type === 'freeze' ? 'Congelamento' :
                             txn.type === 'earnings' ? 'Ganhos' :
                             txn.type}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate">
                          {txn.description}
                        </TableCell>
                        <TableCell className={`text-right font-semibold ${
                          txn.amount > 0 ? 'text-[#16A34A]' : 'text-[#E11D48]'
                        }`}>
                          {txn.amount > 0 ? '+' : ''}{formatCurrency(txn.amount)}
                        </TableCell>
                        <TableCell className="text-[#94A3B8]">
                          {new Date(txn.created_at).toLocaleDateString('pt-AO')}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {activeTab === "drivers" && (
          <div className="space-y-6">
            {/* Driver Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#F37021]/10 flex items-center justify-center">
                    <Users className="w-5 h-5 text-[#F37021]" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#0F172A]">{dashboard?.users?.drivers || 0}</p>
                    <p className="text-sm text-[#475569]">Motoristas</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#16A34A]/10 flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-[#16A34A]" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#0F172A]">-</p>
                    <p className="text-sm text-[#475569]">Online agora</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#2563EB]/10 flex items-center justify-center">
                    <Car className="w-5 h-5 text-[#2563EB]" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#0F172A]">{dashboard?.trips?.completed || 0}</p>
                    <p className="text-sm text-[#475569]">Viagens realizadas</p>
                  </div>
                </div>
              </div>
            </div>

            {/* How to Add Drivers */}
            <div className="bg-[#2563EB]/5 border border-[#2563EB]/20 rounded-xl p-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-[#2563EB] flex items-center justify-center flex-shrink-0">
                  <UserPlus className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h4 className="font-bold text-[#0F172A] mb-2">Como adicionar motoristas</h4>
                  <ol className="text-sm text-[#475569] space-y-2">
                    <li>1. Partilhe o link de registo: <code className="bg-white px-2 py-1 rounded text-[#2563EB]">/register?role=driver</code></li>
                    <li>2. O motorista cria a conta seleccionando "Motorista"</li>
                    <li>3. Após registo, o motorista pode aceder ao painel em <code className="bg-white px-2 py-1 rounded text-[#2563EB]">/driver</code></li>
                  </ol>
                </div>
              </div>
            </div>

            {/* Drivers List */}
            <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
              <div className="p-6 border-b border-[#E2E8F0]">
                <h3 className="font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
                  Lista de Motoristas
                </h3>
              </div>
              
              {drivers.length === 0 ? (
                <div className="p-12 text-center">
                  <Users className="w-12 h-12 text-[#E2E8F0] mx-auto mb-3" />
                  <p className="text-[#94A3B8]">Nenhum motorista registado</p>
                  <p className="text-sm text-[#CBD5E1]">Use o link acima para adicionar motoristas</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Telemóvel</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Registado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {drivers.map((driver) => (
                      <TableRow key={driver.user_id}>
                        <TableCell className="font-medium">{driver.name}</TableCell>
                        <TableCell>{driver.email}</TableCell>
                        <TableCell>{driver.phone || "-"}</TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            driver.is_online 
                              ? "bg-[#16A34A]/10 text-[#16A34A]" 
                              : "bg-[#94A3B8]/10 text-[#94A3B8]"
                          }`}>
                            {driver.is_online ? "Online" : "Offline"}
                          </span>
                        </TableCell>
                        <TableCell className="text-[#94A3B8]">
                          {new Date(driver.created_at).toLocaleDateString('pt-AO')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
