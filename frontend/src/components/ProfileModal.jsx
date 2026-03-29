import { useState, useEffect } from "react";
import { useAuth, API } from "@/App";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import { toast } from "sonner";
import { User, Phone, Mail, Calendar, Car, Wallet, Star, X, Loader2 } from "lucide-react";

const ProfileModal = ({ isOpen, onClose }) => {
  const { user, setUser } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || "",
    phone: user?.phone || ""
  });

  useEffect(() => {
    if (isOpen) {
      fetchStats();
      setFormData({
        name: user?.name || "",
        phone: user?.phone || ""
      });
    }
  }, [isOpen, user]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/auth/stats`, { withCredentials: true });
      setStats(response.data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await axios.put(`${API}/auth/profile`, formData, { withCredentials: true });
      setUser(response.data.user);
      toast.success("Perfil atualizado!");
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao atualizar perfil");
    } finally {
      setSaving(false);
    }
  };

  const formatCurrency = (value) => `${(value || 0).toLocaleString('pt-AO')} Kz`;

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString('pt-AO', {
      year: 'numeric',
      month: 'long'
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-['Cabinet_Grotesk'] text-xl">O Meu Perfil</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 pt-2">
          {/* Avatar */}
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1d4ed8] flex items-center justify-center">
              {user?.picture ? (
                <img src={user.picture} alt={user.name} className="w-full h-full rounded-full object-cover" />
              ) : (
                <span className="text-white text-3xl font-bold">
                  {user?.name?.charAt(0)?.toUpperCase() || "U"}
                </span>
              )}
            </div>
          </div>

          {/* Edit Form */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-[#0F172A] font-medium">Nome</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="pl-10 h-11 bg-white"
                  placeholder="Seu nome"
                  data-testid="profile-name-input"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[#0F172A] font-medium">Telemóvel</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
                <Input
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="pl-10 h-11 bg-white"
                  placeholder="+244 9XX XXX XXX"
                  data-testid="profile-phone-input"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[#0F172A] font-medium">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
                <Input
                  value={user?.email || ""}
                  className="pl-10 h-11 bg-[#F8FAFC] text-[#94A3B8]"
                  disabled
                />
              </div>
            </div>
          </div>

          {/* Stats */}
          {loading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
            </div>
          ) : stats && (
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#F8FAFC] rounded-xl p-3 text-center">
                <Car className="w-5 h-5 text-[#2563EB] mx-auto mb-1" />
                <p className="text-lg font-bold text-[#0F172A]">{stats.total_trips}</p>
                <p className="text-xs text-[#94A3B8]">Viagens</p>
              </div>
              <div className="bg-[#F8FAFC] rounded-xl p-3 text-center">
                <Wallet className="w-5 h-5 text-[#F37021] mx-auto mb-1" />
                <p className="text-lg font-bold text-[#0F172A]">{formatCurrency(stats.total_spent)}</p>
                <p className="text-xs text-[#94A3B8]">Total gasto</p>
              </div>
              <div className="bg-[#F8FAFC] rounded-xl p-3 text-center">
                <Star className="w-5 h-5 text-yellow-500 mx-auto mb-1" />
                <p className="text-lg font-bold text-[#0F172A]">{stats.average_rating_given || "-"}</p>
                <p className="text-xs text-[#94A3B8]">Média avaliações</p>
              </div>
              <div className="bg-[#F8FAFC] rounded-xl p-3 text-center">
                <Calendar className="w-5 h-5 text-[#16A34A] mx-auto mb-1" />
                <p className="text-sm font-bold text-[#0F172A]">{formatDate(stats.member_since)}</p>
                <p className="text-xs text-[#94A3B8]">Membro desde</p>
              </div>
            </div>
          )}

          {/* Save Button */}
          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full h-11 bg-[#2563EB] hover:bg-[#1d4ed8]"
            data-testid="profile-save-btn"
          >
            {saving ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              "Guardar Alterações"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProfileModal;
