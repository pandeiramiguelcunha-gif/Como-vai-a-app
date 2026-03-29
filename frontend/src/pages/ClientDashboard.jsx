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
  LogOut, Car, ChevronRight, Loader2, RefreshCw, CheckCircle2, 
  ArrowUpRight, ArrowDownLeft, User, Bell, Star, Gift
} from "lucide-react";
import ProfileModal from "@/components/ProfileModal";
import RatingModal from "@/components/RatingModal";
import NotificationsSheet from "@/components/NotificationsSheet";
import PromoReferralModal from "@/components/PromoReferralModal";

const OPERATOR_COLORS = {
  pmc_frota: { bg: "#2563EB", name: "PMC Frota" }
};

// Future operators (coming soon)
// yango: { bg: "#FF5C00", name: "Yango" },
// heetch: { bg: "#7B2CBF", name: "Heetch" },
// tleva: { bg: "#00A86B", name: "T'leva" },
// ugo: { bg: "#1E40AF", name: "UGO" },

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

  // Profile & Rating modals
  const [profileOpen, setProfileOpen] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [tripToRate, setTripToRate] = useState(null);
  const [promoOpen, setPromoOpen] = useState(false);

  // Active tab
  const [activeTab, setActiveTab] = useState("travel"); // travel, wallet, history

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

      // Check for unrated completed trips
      const completedUnrated = historyRes.data.find(
        t => t.status === "completed" && !t.rating
      );
      if (completedUnrated) {
        setTripToRate(completedUnrated);
        setRatingOpen(true);
      }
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

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pt-AO', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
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
            <button onClick={() => setProfileOpen(true)} data-testid="profile-btn">
              <img 
                src="https://customer-assets.emergentagent.com/job_mobility-hub-ao/artifacts/x84nkfdk_image_2dd54583-bc62-4a77-a5d8-051a845fd64e.png" 
                alt="PMC Logo" 
                className="h-10 w-auto"
              />
            </button>
            <div>
              <p className="text-sm text-[#475569]">Olá,</p>
              <p className="font-semibold text-[#0F172A]">{user?.name?.split(' ')[0] || 'Utilizador'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NotificationsSheet />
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

      <main className="px-6 py-6 max-w-2xl mx-auto">
        {/* Wallet Card */}
        <div className="bg-gradient-to-br from-[#2563EB] to-[#1d4ed8] rounded-2xl p-6 text-white mb-6 relative overflow-hidden" data-testid="wallet-card">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2"></div>
          
          <div className="relative">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-white/70 text-sm uppercase tracking-wider mb-1">Carteira PMC</p>
                <p className="text-4xl font-bold font-['Cabinet_Grotesk'] balance-display" data-testid="wallet-balance">
                  {formatCurrency(wallet?.balance || 0)}
                </p>
                {(wallet?.frozen_balance || 0) > 0 && (
                  <p className="text-white/70 text-sm mt-1" data-testid="frozen-balance">
                    {formatCurrency(wallet?.frozen_balance)} congelados
                  </p>
                )}
                {(wallet?.locked_bonus || 0) > 0 && (
                  <p className="text-yellow-300/90 text-sm mt-1" data-testid="locked-bonus">
                    {formatCurrency(wallet?.locked_bonus)} bónus pendente
                  </p>
                )}
              </div>
              <Wallet className="w-8 h-8 text-white/30" />
            </div>
            
            <div className="flex gap-3">
              <Dialog open={topUpOpen} onOpenChange={setTopUpOpen}>
                <DialogTrigger asChild>
                  <Button 
                    className="flex-1 bg-white/20 hover:bg-white/30 text-white border-0 h-11"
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
                        className="h-12 bg-white"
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
                              ? "border-[#2563EB] bg-[#2563EB]/5"
                              : "border-[#E2E8F0] hover:border-[#2563EB]/50"
                          }`}
                          data-testid="payment-mcx"
                        >
                          <p className={`font-medium ${topUpMethod === "multicaixa_express" ? "text-[#2563EB]" : "text-[#475569]"}`}>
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
                          className="flex-1 py-2 px-3 rounded-lg border border-[#E2E8F0] text-sm font-medium text-[#475569] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
                        >
                          {amount.toLocaleString()}
                        </button>
                      ))}
                    </div>

                    <Button
                      onClick={handleTopUp}
                      disabled={topUpLoading}
                      className="w-full h-12 bg-[#2563EB] hover:bg-[#1d4ed8]"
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
                className="flex-1 bg-white/10 hover:bg-white/20 text-white border-white/20 h-11"
                onClick={fetchData}
                data-testid="refresh-btn"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Atualizar
              </Button>
            </div>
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

        {/* Tab Content */}
        {activeTab === "travel" && (
          <>
            {/* Trip Booking Section */}
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 mb-6">
              <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mb-4">
                Para onde vai?
              </h2>
              
              <div className="space-y-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#2563EB]/10 flex items-center justify-center flex-shrink-0">
                    <Navigation className="w-5 h-5 text-[#2563EB]" />
                  </div>
                  <Input
                    placeholder="Localização actual (Luanda)"
                    value={origin.address}
                    onChange={(e) => setOrigin({ ...origin, address: e.target.value })}
                    className="h-12 border-[#E2E8F0] bg-white"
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
                    className="h-12 border-[#E2E8F0] bg-white"
                    data-testid="destination-input"
                  />
                </div>
              </div>

              <Button
                onClick={handleCompare}
                disabled={comparing || !destination.address}
                className="w-full h-12 bg-[#2563EB] hover:bg-[#1d4ed8]"
                data-testid="compare-btn"
              >
                {comparing ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    A calcular preço...
                  </>
                ) : (
                  <>
                    <Car className="w-5 h-5 mr-2" />
                    Pedir PMC Frota
                  </>
                )}
              </Button>
            </div>

            {/* Taxi Options */}
            {taxiOptions.length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mb-4">
                  PMC Frota disponível
                </h3>
                
                <div className="space-y-3">
                  {taxiOptions.map((option, index) => (
                    <button
                      key={option.operator}
                      onClick={() => option.available && setSelectedOperator(option.operator)}
                      disabled={!option.available}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all relative ${
                        selectedOperator === option.operator 
                          ? "border-[#2563EB] bg-[#2563EB]/5" 
                          : "border-[#E2E8F0] bg-white hover:border-[#2563EB]/50"
                      } ${!option.available ? "opacity-50 cursor-not-allowed" : ""}`}
                      data-testid={`taxi-option-${option.operator}`}
                    >
                      <div className="flex items-center gap-4">
                        <div 
                          className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xs font-bold"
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
                          <CheckCircle2 className="w-6 h-6 text-[#2563EB]" />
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
          </>
        )}

        {activeTab === "wallet" && (
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-6">
            <h3 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mb-4">
              Movimentos
            </h3>

            {transactions.length === 0 ? (
              <p className="text-center text-[#94A3B8] py-8">
                Nenhum movimento ainda
              </p>
            ) : (
              <div className="space-y-1">
                {transactions.map((txn) => (
                  <div key={txn.transaction_id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-[#F8FAFC]" data-testid={`txn-${txn.transaction_id}`}>
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      txn.amount > 0 ? "bg-[#16A34A]/10" : "bg-[#E11D48]/10"
                    }`}>
                      {txn.amount > 0 ? (
                        <ArrowDownLeft className={`w-5 h-5 ${txn.amount > 0 ? "text-[#16A34A]" : "text-[#E11D48]"}`} />
                      ) : (
                        <ArrowUpRight className="w-5 h-5 text-[#E11D48]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[#0F172A] text-sm truncate">{txn.description}</p>
                      <p className="text-xs text-[#94A3B8]">
                        {formatDate(txn.created_at)}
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
        )}

        {activeTab === "history" && (
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-6">
            <h3 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mb-4">
              Histórico de Viagens
            </h3>

            {tripHistory.length === 0 ? (
              <p className="text-center text-[#94A3B8] py-8">
                Nenhuma viagem ainda
              </p>
            ) : (
              <div className="space-y-3">
                {tripHistory.map((trip) => (
                  <div key={trip.trip_id} className="p-4 rounded-xl border border-[#E2E8F0]" data-testid={`trip-${trip.trip_id}`}>
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                          style={{ backgroundColor: OPERATOR_COLORS[trip.operator]?.bg }}
                        >
                          {OPERATOR_COLORS[trip.operator]?.name?.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-[#0F172A]">{OPERATOR_COLORS[trip.operator]?.name}</p>
                          <p className="text-xs text-[#94A3B8]">{formatDate(trip.created_at)}</p>
                        </div>
                      </div>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        trip.status === "completed" ? "bg-[#16A34A]/10 text-[#16A34A]" :
                        trip.status === "cancelled" ? "bg-[#E11D48]/10 text-[#E11D48]" :
                        "bg-[#F37021]/10 text-[#F37021]"
                      }`}>
                        {trip.status === "completed" ? "Concluída" :
                         trip.status === "cancelled" ? "Cancelada" :
                         trip.status === "frozen" ? "Aguardando" : "Em progresso"}
                      </span>
                    </div>
                    <p className="text-sm text-[#475569] mb-2">{trip.destination_address}</p>
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-[#0F172A]">{formatCurrency(trip.final_price || trip.estimated_price)}</p>
                      {trip.status === "completed" && (
                        trip.rating ? (
                          <div className="flex items-center gap-1">
                            {[1,2,3,4,5].map((star) => (
                              <Star 
                                key={star} 
                                className={`w-4 h-4 ${star <= trip.rating ? "fill-yellow-400 text-yellow-400" : "text-[#E2E8F0]"}`} 
                              />
                            ))}
                          </div>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setTripToRate(trip);
                              setRatingOpen(true);
                            }}
                            className="text-[#2563EB] text-xs"
                            data-testid={`rate-trip-${trip.trip_id}`}
                          >
                            <Star className="w-4 h-4 mr-1" />
                            Avaliar
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-lg border-t border-[#E2E8F0] px-6 py-3 z-50">
        <div className="flex justify-around max-w-md mx-auto">
          <button 
            onClick={() => setActiveTab("travel")}
            className={`flex flex-col items-center gap-1 ${activeTab === "travel" ? "text-[#2563EB]" : "text-[#94A3B8]"}`} 
            data-testid="nav-home"
          >
            <Car className="w-6 h-6" />
            <span className="text-xs font-medium">Viajar</span>
          </button>
          <button 
            onClick={() => setActiveTab("wallet")}
            className={`flex flex-col items-center gap-1 ${activeTab === "wallet" ? "text-[#2563EB]" : "text-[#94A3B8]"}`}
            data-testid="nav-wallet"
          >
            <Wallet className="w-6 h-6" />
            <span className="text-xs">Carteira</span>
          </button>
          <button 
            onClick={() => setActiveTab("history")}
            className={`flex flex-col items-center gap-1 ${activeTab === "history" ? "text-[#2563EB]" : "text-[#94A3B8]"}`}
            data-testid="nav-history"
          >
            <History className="w-6 h-6" />
            <span className="text-xs">Histórico</span>
          </button>
          <button 
            onClick={() => setPromoOpen(true)}
            className="flex flex-col items-center gap-1 text-[#94A3B8]"
            data-testid="nav-promo"
          >
            <Gift className="w-6 h-6" />
            <span className="text-xs">Promo</span>
          </button>
          <button 
            onClick={() => setProfileOpen(true)}
            className="flex flex-col items-center gap-1 text-[#94A3B8]"
            data-testid="nav-profile"
          >
            <User className="w-6 h-6" />
            <span className="text-xs">Perfil</span>
          </button>
        </div>
      </nav>

      {/* Modals */}
      <ProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
      <RatingModal 
        isOpen={ratingOpen} 
        onClose={() => setRatingOpen(false)} 
        trip={tripToRate}
        onRated={fetchData}
      />
      <PromoReferralModal
        isOpen={promoOpen}
        onClose={() => setPromoOpen(false)}
        onSuccess={fetchData}
      />
    </div>
  );
};

export default ClientDashboard;
