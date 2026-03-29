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
  DollarSign, Percent, RefreshCw, Loader2, ArrowUpRight, ArrowDownLeft
} from "lucide-react";

const OPERATOR_NAMES = {
  yango: "Yango",
  heetch: "Heetch",
  tleva: "T'leva",
  ugo: "UGO",
  pmc_frota: "PMC Frota"
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  
  const [dashboard, setDashboard] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [commissionRate, setCommissionRate] = useState(7);
  const [loading, setLoading] = useState(true);
  const [commissionDialogOpen, setCommissionDialogOpen] = useState(false);
  const [newCommission, setNewCommission] = useState("");
  const [savingCommission, setSavingCommission] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [dashboardRes, transactionsRes, commissionRes] = await Promise.all([
        axios.get(`${API}/admin/dashboard`, { withCredentials: true }),
        axios.get(`${API}/admin/transactions?limit=50`, { withCredentials: true }),
        axios.get(`${API}/admin/commission`, { withCredentials: true })
      ]);
      
      setDashboard(dashboardRes.data);
      setTransactions(transactionsRes.data);
      setCommissionRate(commissionRes.data.rate);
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
          <div className="w-12 h-12 border-4 border-[#00603A] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-[#475569]">A carregar dashboard...</p>
        </div>
      </div>
    );
  }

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

      <main className="px-6 py-6 max-w-7xl mx-auto">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Total Users */}
          <div className="stat-card" data-testid="stat-users">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-[#00603A]/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-[#00603A]" />
              </div>
              <span className="text-xs text-[#94A3B8] uppercase">Utilizadores</span>
            </div>
            <p className="stat-value">{dashboard?.users?.total || 0}</p>
            <div className="flex gap-4 mt-2 text-sm">
              <span className="text-[#475569]">{dashboard?.users?.passengers || 0} passageiros</span>
              <span className="text-[#F37021]">{dashboard?.users?.drivers || 0} motoristas</span>
            </div>
          </div>

          {/* Total Wallet Balance */}
          <div className="stat-card" data-testid="stat-wallets">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-[#F37021]/10 flex items-center justify-center">
                <Wallet className="w-5 h-5 text-[#F37021]" />
              </div>
              <span className="text-xs text-[#94A3B8] uppercase">Em Carteiras</span>
            </div>
            <p className="stat-value">{formatCurrency(dashboard?.wallets?.total_balance)}</p>
            <p className="text-sm text-[#475569] mt-2">
              {formatCurrency(dashboard?.wallets?.total_frozen)} congelados
            </p>
          </div>

          {/* Total Trips */}
          <div className="stat-card" data-testid="stat-trips">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <Car className="w-5 h-5 text-blue-600" />
              </div>
              <span className="text-xs text-[#94A3B8] uppercase">Viagens</span>
            </div>
            <p className="stat-value">{dashboard?.trips?.total || 0}</p>
            <div className="flex gap-4 mt-2 text-sm">
              <span className="text-[#16A34A]">{dashboard?.trips?.completed || 0} concluídas</span>
              <span className="text-[#F37021]">{dashboard?.trips?.pending || 0} pendentes</span>
            </div>
          </div>

          {/* Revenue */}
          <div className="stat-card" data-testid="stat-revenue">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-[#16A34A]/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-[#16A34A]" />
              </div>
              <span className="text-xs text-[#94A3B8] uppercase">Receita (Comissões)</span>
            </div>
            <p className="stat-value text-[#16A34A]">{formatCurrency(dashboard?.revenue?.total_commission)}</p>
            <p className="text-sm text-[#475569] mt-2">
              GMV: {formatCurrency(dashboard?.revenue?.total_gmv)}
            </p>
          </div>
        </div>

        {/* Commission Control & Operator Stats */}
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
                      <p className="text-xs text-[#94A3B8] mt-2">
                        Esta taxa será aplicada a todas as viagens futuras
                      </p>
                    </div>
                    <Button
                      onClick={handleUpdateCommission}
                      disabled={savingCommission}
                      className="w-full h-12 bg-[#00603A] hover:bg-[#004d2e]"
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
              <div className="w-16 h-16 rounded-xl bg-[#00603A]/10 flex items-center justify-center">
                <Percent className="w-8 h-8 text-[#00603A]" />
              </div>
              <div>
                <p className="text-4xl font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
                  {commissionRate}%
                </p>
                <p className="text-sm text-[#475569]">por viagem</p>
              </div>
            </div>
          </div>

          {/* Operator Stats */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-[#E2E8F0] p-6" data-testid="operator-stats">
            <h3 className="font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mb-4">
              Viagens por Operadora
            </h3>
            
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {Object.entries(dashboard?.operator_stats || {}).map(([operator, stats]) => (
                <div 
                  key={operator}
                  className="text-center p-4 rounded-xl bg-[#F8FAFC]"
                >
                  <div 
                    className="w-10 h-10 rounded-lg mx-auto mb-2 flex items-center justify-center text-white text-xs font-bold"
                    style={{ 
                      backgroundColor: operator === 'yango' ? '#FF5C00' :
                        operator === 'heetch' ? '#7B2CBF' :
                        operator === 'tleva' ? '#00A86B' :
                        operator === 'ugo' ? '#1E40AF' : '#00603A'
                    }}
                  >
                    {OPERATOR_NAMES[operator]?.substring(0, 2).toUpperCase()}
                  </div>
                  <p className="font-semibold text-[#0F172A]">{stats.total}</p>
                  <p className="text-xs text-[#475569]">{OPERATOR_NAMES[operator]}</p>
                </div>
              ))}
              
              {Object.keys(dashboard?.operator_stats || {}).length === 0 && (
                <div className="col-span-5 text-center py-8 text-[#94A3B8]">
                  Sem dados de operadoras ainda
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden" data-testid="transactions-table">
          <div className="p-6 border-b border-[#E2E8F0]">
            <h3 className="font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
              Transações Recentes
            </h3>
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
                          {txn.amount > 0 ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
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
      </main>
    </div>
  );
};

export default AdminDashboard;
