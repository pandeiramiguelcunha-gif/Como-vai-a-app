import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, API } from "@/App";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { 
  Wallet, MapPin, Navigation, Clock, Plus, History, 
  LogOut, Car, ChevronRight, Loader2, RefreshCw, CheckCircle2, ArrowUpRight, ArrowDownLeft
} from "lucide-react";

const OPERATOR_COLORS = {
  yango: { bg: "#FF5C00", name: "Yango" },
  heetch: { bg: "#7B2CBF", name: "Heetch" },
  tleva: { bg: "#00A86B", name: "T'leva" },
  ugo: { bg: "#1E40AF", name: "UGO" },
  pmc_frota: { bg: "#00603A", name: "PMC Frota" }
};

const ClientDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  
  // States
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [taxiOptions, setTaxiOptions] = useState([]);
  const [activeTrip, setActiveTrip] = useState(null);
  const [tripHistory, setTripHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [booking, setBooking] = useState(false);
  
  // Form states
  const [origin, setOrigin] = useState({ address: "", lat: -8.8383, lng: 13.2344 }); // Luanda default
  const [destination, setDestination] = useState({ address: "", lat: 0, lng: 0 });
  const [selectedOperator, setSelectedOperator] = useState(null);
  
  // Top-up dialog
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState("");
  const [topUpMethod, setTopUpMethod] = useState("unitel_money");
  const [topUpLoading, setTopUpLoading] = useState(false);

  // Fetch initial data
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [walletRes, transactionsRes, activeRes, historyRes] = await Promise.all([
        axios.get(`${API}/wallet/balance`, { withCredentials: true }),
        axios.get(`${API}/wallet/transactions`, { withCredentials: true }),
        axios.get(`${API}/trips/active`, { withCredentials: true }),
        axios.get(`${API}/trips/history`, { withCredentials: true })
      ]);
      
      setWallet(walletRes.data);
      setTransactions(transactionsRes.data);
      setActiveTrip(activeRes.data);
      setTripHistory(historyRes.data);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  };

  const handleTopUp = async () => {
    const amount = parseFloat(topUpAmount);
    if (!amount || amount <= 0) {
      toast.error("Insira um valor válido");
      return;
    }

    setTopUpLoading(true);
    try {
      await axios.post(`${API}/wallet/topup`, {
        amount,
        payment_method: topUpMethod
      }, { withCredentials: true });
      
      toast.success(`${amount.toLocaleString()} Kz carregados com sucesso!`);
      setTopUpOpen(false);
      setTopUpAmount("");
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao carregar saldo");
    } finally {
      setTopUpLoading(false);
    }
  };

  const handleCompare = async () => {
    if (!destination.address) {
      toast.error("Insira o destino");
      return;
    }

    // Generate random destination coordinates near Luanda for MOCK
    const destLat = origin.lat + (Math.random() - 0.5) * 0.1;
    const destLng = origin.lng + (Math.random() - 0.5) * 0.1;
    setDestination({ ...destination, lat: destLat, lng: destLng });

    setComparing(true);
    try {
      const response = await axios.post(`${API}/trips/compare`, {
        origin_lat: origin.lat,
        origin_lng: origin.lng,
        destination_lat: destLat,
        destination_lng: destLng,
        origin_address: origin.address || "Localização Atual",
        destination_address: destination.address
      }, { withCredentials: true });
      
      setTaxiOptions(response.data);
      setSelectedOperator(null);
    } catch (error) {
      toast.error("Erro ao comparar preços");
    } finally {
      setComparing(false);
    }
  };

  const handleBook = async () => {
    if (!selectedOperator) {
      toast.error("Selecione uma operadora");
      return;
    }

    const option = taxiOptions.find(o => o.operator === selectedOperator);
    if (!option) return;

    const availableBalance = (wallet?.balance || 0) - (wallet?.frozen_balance || 0);
    if (availableBalance < option.price) {
      toast.error("Saldo insuficiente. Carregue a sua carteira.");
      setTopUpOpen(true);
      return;
    }

    setBooking(true);
    try {
      await axios.post(`${API}/trips/book`, {
        origin_lat: origin.lat,
        origin_lng: origin.lng,
        destination_lat: destination.lat,
        destination_lng: destination.lng,
        origin_address: origin.address || "Localização Atual",
        destination_address: destination.address,
        operator: selectedOperator,
        estimated_price: option.price
      }, { withCredentials: true });
      
      toast.success("Viagem reservada! Saldo congelado.");
      setTaxiOptions([]);
      setSelectedOperator(null);
      setDestination({ address: "", lat: 0, lng: 0 });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao reservar viagem");
    } finally {
      setBooking(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const formatCurrency = (value) => {
    return `${value?.toLocaleString('pt-AO') || 0} Kz`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#00603A] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-[#475569]">A carregar...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-24">
      {/* Header */}
      <header className="bg-white border-b border-[#E2E8F0] px-6 py-4 sticky top-0 z-40">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <img 
              src="https://customer-assets.emergentagent.com/job_mobility-hub-ao/artifacts/x84nkfdk_image_2dd54583-bc62-4a77-a5d8-051a845fd64e.png" 
              alt="PMC Logo" 
              className="h-10 w-auto"
            />
            <div>
              <p className="text-sm text-[#475569]">Olá,</p>
              <p className="font-semibold text-[#0F172A]">{user?.name?.split(' ')[0] || 'Utilizador'}</p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="icon"
            onClick={handleLogout}
            data-testid="logout-btn"
          >
            <LogOut className="w-5 h-5 text-[#475569]" />
          </Button>
        </div>
      </header>

      <main className="px-6 py-6 max-w-2xl mx-auto">
        {/* Wallet Card */}
        <div className="wallet-card mb-6" data-testid="wallet-card">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="overline text-white/70 mb-1">CARTEIRA PMC</p>
              <p className="wallet-balance balance-display" data-testid="wallet-balance">
                {formatCurrency(wallet?.balance || 0)}
              </p>
              {(wallet?.frozen_balance || 0) > 0 && (
                <p className="wallet-frozen mt-1" data-testid="frozen-balance">
                  {formatCurrency(wallet?.frozen_balance)} congelados
                </p>
              )}
            </div>
            <Wallet className="w-8 h-8 text-white/50" />
          </div>
          
          <div className="flex gap-3">
            <Dialog open={topUpOpen} onOpenChange={setTopUpOpen}>
              <DialogTrigger asChild>
                <Button 
                  className="flex-1 bg-white/20 hover:bg-white/30 text-white border-0"
                  data-testid="topup-btn"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Carregar
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="font-['Cabinet_Grotesk']">Carregar Carteira</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div>
                    <label className="text-sm font-medium text-[#0F172A] mb-2 block">Valor (Kz)</label>
                    <Input
                      type="number"
                      placeholder="Ex: 5000"
                      value={topUpAmount}
                      onChange={(e) => setTopUpAmount(e.target.value)}
                      className="h-12"
                      data-testid="topup-amount-input"
                    />
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-[#0F172A] mb-2 block">Método de Pagamento</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setTopUpMethod("unitel_money")}
                        className={`p-4 rounded-xl border-2 transition-all text-center ${
                          topUpMethod === "unitel_money"
                            ? "border-[#F37021] bg-[#F37021]/5"
                            : "border-[#E2E8F0] hover:border-[#F37021]/50"
                        }`}
                        data-testid="payment-unitel"
                      >
                        <p className={`font-medium ${topUpMethod === "unitel_money" ? "text-[#F37021]" : "text-[#475569]"}`}>
                          Unitel Money
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTopUpMethod("multicaixa_express")}
                        className={`p-4 rounded-xl border-2 transition-all text-center ${
                          topUpMethod === "multicaixa_express"
                            ? "border-[#00603A] bg-[#00603A]/5"
                            : "border-[#E2E8F0] hover:border-[#00603A]/50"
                        }`}
                        data-testid="payment-mcx"
                      >
                        <p className={`font-medium ${topUpMethod === "multicaixa_express" ? "text-[#00603A]" : "text-[#475569]"}`}>
                          Multicaixa Express
                        </p>
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    {[1000, 2500, 5000, 10000].map((amount) => (
                      <button
                        key={amount}
                        onClick={() => setTopUpAmount(amount.toString())}
                        className="flex-1 py-2 px-3 rounded-lg border border-[#E2E8F0] text-sm font-medium text-[#475569] hover:border-[#00603A] hover:text-[#00603A] transition-colors"
                      >
                        {amount.toLocaleString()}
                      </button>
                    ))}
                  </div>

                  <Button
                    onClick={handleTopUp}
                    disabled={topUpLoading}
                    className="w-full h-12 bg-[#00603A] hover:bg-[#004d2e]"
                    data-testid="confirm-topup-btn"
                  >
                    {topUpLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      "Confirmar Carregamento"
                    )}
                  </Button>
                  
                  <p className="text-xs text-center text-[#94A3B8]">
                    MOCK: Pagamento simulado para demonstração
                  </p>
                </div>
              </DialogContent>
            </Dialog>
            
            <Button 
              variant="outline"
              className="flex-1 bg-white/10 hover:bg-white/20 text-white border-white/20"
              onClick={fetchData}
              data-testid="refresh-btn"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Atualizar
            </Button>
          </div>
        </div>

        {/* Active Trip Banner */}
        {activeTrip && (
          <div className="bg-[#F37021]/10 border border-[#F37021]/30 rounded-xl p-4 mb-6" data-testid="active-trip-banner">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#F37021] flex items-center justify-center">
                <Car className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-[#0F172A]">Viagem em curso</p>
                <p className="text-sm text-[#475569]">{activeTrip.destination_address}</p>
              </div>
              <span className="px-3 py-1 bg-[#F37021] text-white text-xs font-medium rounded-full">
                {activeTrip.status === "frozen" ? "Aguardando" : "Em progresso"}
              </span>
            </div>
          </div>
        )}

        {/* Trip Booking Section */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 mb-6">
          <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mb-4">
            Para onde vai?
          </h2>
          
          <div className="space-y-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#00603A]/10 flex items-center justify-center flex-shrink-0">
                <Navigation className="w-5 h-5 text-[#00603A]" />
              </div>
              <Input
                placeholder="Localização actual (Luanda)"
                value={origin.address}
                onChange={(e) => setOrigin({ ...origin, address: e.target.value })}
                className="h-12 border-[#E2E8F0]"
                data-testid="origin-input"
              />
            </div>
            
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#F37021]/10 flex items-center justify-center flex-shrink-0">
                <MapPin className="w-5 h-5 text-[#F37021]" />
              </div>
              <Input
                placeholder="Destino (ex: Talatona, Viana...)"
                value={destination.address}
                onChange={(e) => setDestination({ ...destination, address: e.target.value })}
                className="h-12 border-[#E2E8F0]"
                data-testid="destination-input"
              />
            </div>
          </div>

          <Button
            onClick={handleCompare}
            disabled={comparing || !destination.address}
            className="w-full h-12 bg-[#00603A] hover:bg-[#004d2e]"
            data-testid="compare-btn"
          >
            {comparing ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                A comparar preços...
              </>
            ) : (
              <>
                <Car className="w-5 h-5 mr-2" />
                Comparar Preços
              </>
            )}
          </Button>
        </div>

        {/* Taxi Options */}
        {taxiOptions.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mb-4">
              Opções disponíveis
            </h3>
            
            <div className="space-y-3">
              {taxiOptions.map((option, index) => (
                <button
                  key={option.operator}
                  onClick={() => option.available && setSelectedOperator(option.operator)}
                  disabled={!option.available}
                  className={`taxi-option w-full text-left relative ${
                    selectedOperator === option.operator ? "selected" : ""
                  } ${index === 0 ? "best-price" : ""} ${!option.available ? "opacity-50 cursor-not-allowed" : ""}`}
                  data-testid={`taxi-option-${option.operator}`}
                >
                  <div className="flex items-center gap-4">
                    <div 
                      className="operator-badge"
                      style={{ backgroundColor: OPERATOR_COLORS[option.operator]?.bg }}
                    >
                      {OPERATOR_COLORS[option.operator]?.name?.substring(0, 2).toUpperCase()}
                    </div>
                    
                    <div className="flex-1">
                      <p className="font-semibold text-[#0F172A]">
                        {OPERATOR_COLORS[option.operator]?.name || option.operator}
                      </p>
                      <div className="flex items-center gap-2 text-sm text-[#475569]">
                        <Clock className="w-4 h-4" />
                        <span>{option.estimated_time} min</span>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <p className="text-xl font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
                        {formatCurrency(option.price)}
                      </p>
                      {!option.available && (
                        <p className="text-xs text-[#E11D48]">Indisponível</p>
                      )}
                    </div>
                    
                    {selectedOperator === option.operator && (
                      <CheckCircle2 className="w-6 h-6 text-[#00603A]" />
                    )}
                  </div>
                </button>
              ))}
            </div>

            <Button
              onClick={handleBook}
              disabled={!selectedOperator || booking}
              className="w-full h-12 mt-4 bg-[#F37021] hover:bg-[#d45a0a]"
              data-testid="book-btn"
            >
              {booking ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  A reservar...
                </>
              ) : (
                <>
                  Reservar Viagem
                  <ChevronRight className="w-5 h-5 ml-2" />
                </>
              )}
            </Button>
          </div>
        )}

        {/* Recent Transactions */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
              Movimentos Recentes
            </h3>
            <History className="w-5 h-5 text-[#94A3B8]" />
          </div>

          {transactions.length === 0 ? (
            <p className="text-center text-[#94A3B8] py-8">
              Nenhum movimento ainda
            </p>
          ) : (
            <div className="space-y-1">
              {transactions.slice(0, 5).map((txn) => (
                <div key={txn.transaction_id} className="transaction-item" data-testid={`txn-${txn.transaction_id}`}>
                  <div className={`transaction-icon ${txn.type}`}>
                    {txn.amount > 0 ? (
                      <ArrowDownLeft className="w-5 h-5" />
                    ) : (
                      <ArrowUpRight className="w-5 h-5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[#0F172A] text-sm truncate">{txn.description}</p>
                    <p className="text-xs text-[#94A3B8]">
                      {new Date(txn.created_at).toLocaleDateString('pt-AO')}
                    </p>
                  </div>
                  <p className={`font-semibold text-sm ${txn.amount > 0 ? "text-[#16A34A]" : "text-[#E11D48]"}`}>
                    {txn.amount > 0 ? "+" : ""}{formatCurrency(txn.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Bottom Navigation */}
      <nav className="bottom-nav">
        <div className="flex justify-around max-w-md mx-auto">
          <button className="flex flex-col items-center gap-1 text-[#00603A]" data-testid="nav-home">
            <Car className="w-6 h-6" />
            <span className="text-xs font-medium">Viajar</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-[#94A3B8]" data-testid="nav-wallet">
            <Wallet className="w-6 h-6" />
            <span className="text-xs">Carteira</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-[#94A3B8]" data-testid="nav-history">
            <History className="w-6 h-6" />
            <span className="text-xs">Histórico</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default ClientDashboard;
