import { useState, useEffect } from "react";
import { API } from "@/App";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Gift, Users, Copy, CheckCircle, Loader2, Ticket } from "lucide-react";

const PromoReferralModal = ({ isOpen, onClose, onSuccess }) => {
  const [activeTab, setActiveTab] = useState("promo"); // promo, referral
  const [promoCode, setPromoCode] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [myReferralCode, setMyReferralCode] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchReferralCode();
    }
  }, [isOpen]);

  const fetchReferralCode = async () => {
    try {
      const response = await axios.get(`${API}/referral/code`, { withCredentials: true });
      setMyReferralCode(response.data);
    } catch (error) {
      console.error("Error fetching referral code:", error);
    }
  };

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) {
      toast.error("Insira um código promocional");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/promo-codes/apply`, {
        code: promoCode
      }, { withCredentials: true });
      
      toast.success(response.data.message);
      setPromoCode("");
      if (onSuccess) onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Código inválido");
    } finally {
      setLoading(false);
    }
  };

  const handleApplyReferral = async () => {
    if (!referralCode.trim()) {
      toast.error("Insira um código de referência");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/referral/apply`, {
        code: referralCode
      }, { withCredentials: true });
      
      toast.success(response.data.message);
      setReferralCode("");
      if (onSuccess) onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Código inválido");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = () => {
    if (myReferralCode?.code) {
      navigator.clipboard.writeText(myReferralCode.code);
      setCopied(true);
      toast.success("Código copiado!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatCurrency = (value) => `${(value || 0).toLocaleString('pt-AO')} Kz`;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-['Cabinet_Grotesk'] text-xl">Códigos e Referências</DialogTitle>
        </DialogHeader>

        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab("promo")}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "promo"
                ? "bg-[#2563EB] text-white"
                : "bg-[#F8FAFC] text-[#475569] hover:bg-[#E2E8F0]"
            }`}
          >
            <Ticket className="w-4 h-4 inline mr-2" />
            Código Promo
          </button>
          <button
            onClick={() => setActiveTab("referral")}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "referral"
                ? "bg-[#2563EB] text-white"
                : "bg-[#F8FAFC] text-[#475569] hover:bg-[#E2E8F0]"
            }`}
          >
            <Users className="w-4 h-4 inline mr-2" />
            Referência
          </button>
        </div>

        {activeTab === "promo" && (
          <div className="space-y-4">
            <div className="bg-[#F37021]/5 border border-[#F37021]/20 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-2">
                <Gift className="w-5 h-5 text-[#F37021]" />
                <span className="font-medium text-[#0F172A]">Código Promocional</span>
              </div>
              <p className="text-sm text-[#475569]">
                Insira um código promocional para receber bónus na sua carteira.
              </p>
            </div>

            <div>
              <Input
                placeholder="Insira o código (ex: BEMVINDO)"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                className="h-12 bg-white uppercase"
                data-testid="promo-code-input"
              />
            </div>

            <Button
              onClick={handleApplyPromo}
              disabled={loading}
              className="w-full h-12 bg-[#F37021] hover:bg-[#d45a0a]"
              data-testid="apply-promo-btn"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                "Aplicar Código"
              )}
            </Button>
          </div>
        )}

        {activeTab === "referral" && (
          <div className="space-y-4">
            {/* My Referral Code */}
            {myReferralCode && (
              <div className="bg-[#2563EB]/5 border border-[#2563EB]/20 rounded-xl p-4">
                <p className="text-xs text-[#475569] uppercase tracking-wider mb-2">O seu código</p>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-white rounded-lg px-4 py-3 font-mono font-bold text-[#2563EB] text-lg">
                    {myReferralCode.code}
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleCopyCode}
                    className="h-12 w-12"
                    data-testid="copy-referral-btn"
                  >
                    {copied ? (
                      <CheckCircle className="w-5 h-5 text-[#16A34A]" />
                    ) : (
                      <Copy className="w-5 h-5" />
                    )}
                  </Button>
                </div>
                <div className="flex justify-between mt-3 text-sm">
                  <span className="text-[#475569]">Amigos convidados: {myReferralCode.referral_count}</span>
                  <span className="text-[#16A34A] font-medium">Ganho: {formatCurrency(myReferralCode.total_earned)}</span>
                </div>
              </div>
            )}

            {/* Apply Referral Code */}
            <div className="border-t border-[#E2E8F0] pt-4">
              <p className="text-sm text-[#475569] mb-3">
                Tem um código de um amigo? Aplique e ambos recebem <strong>250 Kz</strong>!
                <br />
                <span className="text-xs text-[#94A3B8]">O bónus é desbloqueado quando completar a 1ª viagem.</span>
              </p>
              <Input
                placeholder="Código do amigo (ex: PMCABC123)"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                className="h-12 bg-white uppercase mb-3"
                data-testid="referral-code-input"
              />
              <Button
                onClick={handleApplyReferral}
                disabled={loading}
                className="w-full h-12 bg-[#2563EB] hover:bg-[#1d4ed8]"
                data-testid="apply-referral-btn"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  "Aplicar Referência"
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default PromoReferralModal;
