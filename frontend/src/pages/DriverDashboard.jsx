import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, API } from "@/App";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { 
  Wallet, MapPin, LogOut, Car, Clock, CheckCircle2, 
  TrendingUp, Calendar, Navigation, Loader2, Star,
  DollarSign, Route, Users, ChevronRight, Bell
} from "lucide-react";
import NotificationsSheet from "@/components/NotificationsSheet";

const DriverDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  
  const [isOnline, setIsOnline] = useState(false);
  const [wallet, setWallet] = useState(null);
  const [earnings, setEarnings] = useState(null);
  const [pendingTrips, setPendingTrips] = useState([]);
  const [currentTrip, setCurrentTrip] = useState(null);
  const [tripHistory, setTripHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("home"); // home, earnings, history

  useEffect(() => {
    fetchData();
    // Poll for new trips when online
    const interval = setInterval(() => {
      if (isOnline) fetchPendingTrips();
    }, 10000);
    return () => clearInterval(interval);
  }, [isOnline]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [walletRes, earningsRes, pendingRes, historyRes] = await Promise.all([
        axios.get(`${API}/wallet/balance`, { withCredentials: true }),
        axios.get(`${API}/driver/earnings`, { withCredentials: true }),
        axios.get(`${API}/driver/pending-trips`, { withCredentials: true }),
        axios.get(`${API}/trips/history`, { withCredentials: true })
      ]);
      
      setWallet(walletRes.data);
      setEarnings(earningsRes.data);
      setPendingTrips(pendingRes.data);
      setTripHistory(historyRes.data.filter(t => t.driver_id === user?.user_id));
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingTrips = async () => {
    try {
      const response = await axios.get(`${API}/driver/pending-trips`, { withCredentials: true });
      setPendingTrips(response.data);
    } catch (error) {
      console.error("Error fetching pending trips:", error);
    }
  };

  const handleToggleOnline = async (checked) => {
    try {
      await axios.post(`${API}/driver/status`, {
        is_online: checked,
        current_lat: -8.8383,
        current_lng: 13.2344
      }, { withCredentials: true });
      
      setIsOnline(checked);
      toast.success(checked ? "Está agora online!" : "Está agora offline");
      
      if (checked) fetchPendingTrips();
    } catch (error) {
      toast.error("Erro ao atualizar estado");
    }
  };

  const handleAcceptTrip = async (tripId) => {
    setActionLoading(true);
    try {
      await axios.post(`${API}/driver/accept/${tripId}`, {}, { withCredentials: true });
      toast.success("Viagem aceite! Dirija-se ao passageiro.");
      
      const trip = pendingTrips.find(t => t.trip_id === tripId);
      setCurrentTrip(trip);
      setPendingTrips(prev => prev.filter(t => t.trip_id !== tripId));
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao aceitar viagem");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteTrip = async () => {
    if (!currentTrip) return;
    
    setActionLoading(true);
    try {
      const response = await axios.post(
        `${API}/driver/complete/${currentTrip.trip_id}`, 
        {}, 
        { withCredentials: true }
      );
      
      toast.success(`Viagem concluída! Ganhou ${response.data.driver_earnings.toLocaleString()} Kz`);
      setCurrentTrip(null);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao completar viagem");
    } finally {
      setActionLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const formatCurrency = (value) => {
    return `${(value || 0).toLocaleString('pt-AO')} Kz`;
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
          <div className="w-12 h-12 border-4 border-[#F37021] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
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
              <p className="text-sm text-[#475569]">Motorista</p>
              <p className="font-semibold text-[#0F172A]">{user?.name || 'Motorista'}</p>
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
        {/* Online Status Card */}
        <div 
          className={`rounded-2xl p-6 mb-6 relative overflow-hidden ${
            isOnline 
              ? 'bg-gradient-to-br from-[#16A34A] to-[#15803d] text-white' 
              : 'bg-white border border-[#E2E8F0]'
          }`}
          data-testid="status-card"
        >
          {isOnline && (
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          )}
          
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className={`text-3xl font-bold font-['Cabinet_Grotesk'] ${isOnline ? '' : 'text-[#0F172A]'}`}>
                  {isOnline ? "Online" : "Offline"}
                </p>
                <p className={`text-sm ${isOnline ? 'text-white/80' : 'text-[#475569]'}`}>
                  {isOnline ? "A receber solicitações" : "Não está a receber viagens"}
                </p>
              </div>
              <Switch
                checked={isOnline}
                onCheckedChange={handleToggleOnline}
                className={isOnline ? "data-[state=checked]:bg-white data-[state=checked]:text-[#16A34A]" : ""}
                data-testid="online-toggle"
              />
            </div>
            
            {isOnline && (
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 rounded-full bg-white animate-pulse"></div>
                <span className="text-white/90">PMC Frota activa em Luanda</span>
              </div>
            )}
          </div>
        </div>

        {/* Current Trip */}
        {currentTrip && (
          <div className="bg-white rounded-2xl border-2 border-[#F37021] p-6 mb-6" data-testid="current-trip">
            <div className="flex items-center gap-2 text-[#F37021] mb-4">
              <Car className="w-5 h-5" />
              <span className="font-semibold">Viagem em Curso</span>
            </div>
            
            <div className="space-y-3 mb-6">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#2563EB]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Navigation className="w-4 h-4 text-[#2563EB]" />
                </div>
                <div>
                  <p className="text-xs text-[#94A3B8] uppercase">Origem</p>
                  <p className="font-medium text-[#0F172A]">{currentTrip.origin_address}</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#F37021]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4 text-[#F37021]" />
                </div>
                <div>
                  <p className="text-xs text-[#94A3B8] uppercase">Destino</p>
                  <p className="font-medium text-[#0F172A]">{currentTrip.destination_address}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between py-4 border-t border-[#E2E8F0]">
              <span className="text-[#475569]">Valor estimado</span>
              <span className="text-2xl font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
                {formatCurrency(currentTrip.estimated_price)}
              </span>
            </div>

            <Button
              onClick={handleCompleteTrip}
              disabled={actionLoading}
              className="w-full h-12 bg-[#16A34A] hover:bg-[#15803d]"
              data-testid="complete-trip-btn"
            >
              {actionLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5 mr-2" />
                  Finalizar Viagem
                </>
              )}
            </Button>
          </div>
        )}

        {/* Tab Content */}
        {activeTab === "home" && (
          <>
            {/* Quick Stats */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-4" data-testid="today-earnings">
                <div className="flex items-center gap-2 text-[#94A3B8] mb-2">
                  <Calendar className="w-4 h-4" />
                  <span className="text-xs uppercase">Hoje</span>
                </div>
                <p className="text-2xl font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
                  {formatCurrency(earnings?.today_earnings || 0)}
                </p>
                <p className="text-sm text-[#475569]">{earnings?.today_trips || 0} viagens</p>
              </div>
              
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-4" data-testid="total-earnings">
                <div className="flex items-center gap-2 text-[#94A3B8] mb-2">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-xs uppercase">Total</span>
                </div>
                <p className="text-2xl font-bold text-[#16A34A] font-['Cabinet_Grotesk']">
                  {formatCurrency(earnings?.total_earnings || 0)}
                </p>
                <p className="text-sm text-[#475569]">{earnings?.total_trips || 0} viagens</p>
              </div>
            </div>

            {/* Wallet Balance */}
            <div className="bg-gradient-to-r from-[#F37021] to-[#d45a0a] rounded-2xl p-6 text-white mb-6" data-testid="driver-wallet">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-white/70 uppercase tracking-wider">Saldo Disponível</p>
                  <p className="text-3xl font-bold font-['Cabinet_Grotesk'] mt-1">
                    {formatCurrency(wallet?.balance || 0)}
                  </p>
                  {(wallet?.locked_bonus || 0) > 0 && (
                    <p className="text-yellow-300/90 text-sm mt-1" data-testid="driver-locked-bonus">
                      {formatCurrency(wallet?.locked_bonus)} bónus pendente
                    </p>
                  )}
                </div>
                <Wallet className="w-10 h-10 text-white/30" />
              </div>
            </div>

            {/* Pending Trips */}
            {isOnline && !currentTrip && (
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-6">
                <h3 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mb-4">
                  Viagens Disponíveis
                </h3>

                {pendingTrips.length === 0 ? (
                  <div className="text-center py-8">
                    <Car className="w-12 h-12 text-[#E2E8F0] mx-auto mb-3" />
                    <p className="text-[#94A3B8]">Aguardando novas viagens...</p>
                    <p className="text-sm text-[#CBD5E1]">As solicitações aparecerão aqui</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingTrips.map((trip) => (
                      <div 
                        key={trip.trip_id} 
                        className="border border-[#E2E8F0] rounded-xl p-4"
                        data-testid={`pending-trip-${trip.trip_id}`}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Navigation className="w-4 h-4 text-[#2563EB]" />
                              <span className="text-sm text-[#475569]">{trip.origin_address}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <MapPin className="w-4 h-4 text-[#F37021]" />
                              <span className="font-medium text-[#0F172A]">{trip.destination_address}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
                              {formatCurrency(trip.estimated_price)}
                            </p>
                          </div>
                        </div>
                        
                        <Button
                          onClick={() => handleAcceptTrip(trip.trip_id)}
                          disabled={actionLoading}
                          className="w-full h-10 bg-[#2563EB] hover:bg-[#1d4ed8]"
                          data-testid={`accept-trip-${trip.trip_id}`}
                        >
                          {actionLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            "Aceitar Viagem"
                          )}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Offline Message */}
            {!isOnline && !currentTrip && (
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 text-center">
                <div className="w-16 h-16 rounded-full bg-[#F8FAFC] flex items-center justify-center mx-auto mb-4">
                  <Car className="w-8 h-8 text-[#94A3B8]" />
                </div>
                <h3 className="font-semibold text-[#0F172A] mb-2">Está offline</h3>
                <p className="text-sm text-[#475569] mb-4">
                  Active o modo online para começar a receber solicitações de viagem da PMC Frota.
                </p>
                <Button
                  onClick={() => handleToggleOnline(true)}
                  className="bg-[#F37021] hover:bg-[#d45a0a]"
                  data-testid="go-online-btn"
                >
                  Ficar Online
                </Button>
              </div>
            )}
          </>
        )}

        {activeTab === "earnings" && (
          <div className="space-y-6">
            {/* Earnings Summary Cards */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-4">
                <div className="flex items-center gap-2 text-[#F37021] mb-2">
                  <DollarSign className="w-4 h-4" />
                  <span className="text-xs uppercase font-medium">Hoje</span>
                </div>
                <p className="text-2xl font-bold text-[#0F172A] font-['Cabinet_Grotesk']">
                  {formatCurrency(earnings?.today_earnings || 0)}
                </p>
                <p className="text-sm text-[#475569]">{earnings?.today_trips || 0} viagens</p>
              </div>
              
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-4">
                <div className="flex items-center gap-2 text-[#16A34A] mb-2">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-xs uppercase font-medium">Total</span>
                </div>
                <p className="text-2xl font-bold text-[#16A34A] font-['Cabinet_Grotesk']">
                  {formatCurrency(earnings?.total_earnings || 0)}
                </p>
                <p className="text-sm text-[#475569]">{earnings?.total_trips || 0} viagens</p>
              </div>
            </div>

            {/* Stats */}
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-6">
              <h3 className="font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mb-4">Resumo</h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#2563EB]/10 flex items-center justify-center">
                      <Route className="w-5 h-5 text-[#2563EB]" />
                    </div>
                    <span className="text-[#475569]">Total de viagens</span>
                  </div>
                  <span className="font-bold text-[#0F172A]">{earnings?.total_trips || 0}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#F37021]/10 flex items-center justify-center">
                      <DollarSign className="w-5 h-5 text-[#F37021]" />
                    </div>
                    <span className="text-[#475569]">Média por viagem</span>
                  </div>
                  <span className="font-bold text-[#0F172A]">
                    {formatCurrency(earnings?.total_trips ? Math.round(earnings.total_earnings / earnings.total_trips) : 0)}
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#16A34A]/10 flex items-center justify-center">
                      <Star className="w-5 h-5 text-[#16A34A]" />
                    </div>
                    <span className="text-[#475569]">Avaliação média</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-bold text-[#0F172A]">-</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "history" && (
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-6">
            <h3 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mb-4">
              Histórico de Viagens
            </h3>

            {tripHistory.length === 0 ? (
              <div className="text-center py-8">
                <Route className="w-12 h-12 text-[#E2E8F0] mx-auto mb-3" />
                <p className="text-[#94A3B8]">Nenhuma viagem ainda</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tripHistory.map((trip) => (
                  <div key={trip.trip_id} className="p-4 rounded-xl border border-[#E2E8F0]">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium text-[#0F172A]">{trip.destination_address}</p>
                        <p className="text-xs text-[#94A3B8]">{formatDate(trip.completed_at || trip.created_at)}</p>
                      </div>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        trip.status === "completed" ? "bg-[#16A34A]/10 text-[#16A34A]" : "bg-[#F37021]/10 text-[#F37021]"
                      }`}>
                        {trip.status === "completed" ? "Concluída" : trip.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-[#16A34A]">+{formatCurrency(trip.driver_earnings || trip.estimated_price * 0.93)}</p>
                      {trip.rating && (
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span className="text-sm text-[#475569]">{trip.rating}</span>
                        </div>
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
            onClick={() => setActiveTab("home")}
            className={`flex flex-col items-center gap-1 ${activeTab === "home" ? "text-[#F37021]" : "text-[#94A3B8]"}`}
          >
            <Car className="w-6 h-6" />
            <span className="text-xs font-medium">Início</span>
          </button>
          <button 
            onClick={() => setActiveTab("earnings")}
            className={`flex flex-col items-center gap-1 ${activeTab === "earnings" ? "text-[#F37021]" : "text-[#94A3B8]"}`}
          >
            <DollarSign className="w-6 h-6" />
            <span className="text-xs">Ganhos</span>
          </button>
          <button 
            onClick={() => setActiveTab("history")}
            className={`flex flex-col items-center gap-1 ${activeTab === "history" ? "text-[#F37021]" : "text-[#94A3B8]"}`}
          >
            <Route className="w-6 h-6" />
            <span className="text-xs">Histórico</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default DriverDashboard;
