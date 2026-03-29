import { useState, useEffect } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { useAuth, API } from "@/App";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowLeft, Mail, Lock, User, Phone, Loader2, Car, Users, Camera } from "lucide-react";

// Helper to format API error detail
function formatApiErrorDetail(detail) {
  if (detail == null) return "Algo correu mal. Tente novamente.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).filter(Boolean).join(" ");
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
}

const RegisterPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register, loginWithGoogle, user } = useAuth();
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    role: searchParams.get("role") === "driver" ? "driver" : "passenger"
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Redirect if already logged in
  if (user) {
    if (user.role === "admin") navigate("/admin");
    else if (user.role === "driver") navigate("/driver");
    else navigate("/dashboard");
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRoleChange = (role) => {
    setFormData({ ...formData, role });
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Selecione uma imagem válida");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Imagem demasiado grande (máx. 5MB)");
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("As palavras-passe não coincidem");
      return;
    }

    if (formData.password.length < 6) {
      setError("A palavra-passe deve ter pelo menos 6 caracteres");
      return;
    }

    if (!photoFile) {
      setError("A foto é obrigatória para a segurança de todos");
      return;
    }

    setLoading(true);

    try {
      const { confirmPassword, ...userData } = formData;
      const data = await register(userData);
      
      // Upload photo after registration
      if (photoFile) {
        const photoFormData = new FormData();
        photoFormData.append("file", photoFile);
        try {
          await axios.post(`${API}/auth/upload-photo`, photoFormData, {
            withCredentials: true,
            headers: { "Content-Type": "multipart/form-data" }
          });
        } catch (photoErr) {
          console.error("Photo upload error:", photoErr);
        }
      }
      
      toast.success("Conta criada com sucesso!");
      
      // Navigate based on role
      if (data.user.role === "driver") navigate("/driver");
      else navigate("/dashboard");
    } catch (err) {
      const errorMsg = formatApiErrorDetail(err.response?.data?.detail) || err.message;
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    loginWithGoogle();
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center px-6 py-12">
      <button 
        onClick={() => navigate("/")}
        className="absolute top-6 left-6 flex items-center gap-2 text-[#475569] hover:text-[#0F172A] transition-colors"
        data-testid="back-btn"
      >
        <ArrowLeft className="w-4 h-4" />
        <span className="text-sm">Voltar</span>
      </button>

      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <img 
            src="https://customer-assets.emergentagent.com/job_mobility-hub-ao/artifacts/x84nkfdk_image_2dd54583-bc62-4a77-a5d8-051a845fd64e.png" 
            alt="PMC Logo" 
            className="h-20 w-auto mb-4"
          />
          <h1 className="text-2xl font-bold text-[#0F172A] font-['Cabinet_Grotesk']">Criar Conta</h1>
          <p className="text-sm text-[#475569]">Junte-se à PMC Angola</p>
        </div>

        {/* Role Selection */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <button
            type="button"
            onClick={() => handleRoleChange("passenger")}
            className={`p-4 rounded-xl border-2 transition-all bg-white ${
              formData.role === "passenger" 
                ? "border-[#2563EB] bg-[#2563EB]/5" 
                : "border-[#E2E8F0] hover:border-[#2563EB]/50"
            }`}
            data-testid="role-passenger-btn"
          >
            <Users className={`w-6 h-6 mx-auto mb-2 ${formData.role === "passenger" ? "text-[#2563EB]" : "text-[#94A3B8]"}`} />
            <p className={`text-sm font-medium ${formData.role === "passenger" ? "text-[#2563EB]" : "text-[#475569]"}`}>
              Passageiro
            </p>
          </button>
          <button
            type="button"
            onClick={() => handleRoleChange("driver")}
            className={`p-4 rounded-xl border-2 transition-all bg-white ${
              formData.role === "driver" 
                ? "border-[#F37021] bg-[#F37021]/5" 
                : "border-[#E2E8F0] hover:border-[#F37021]/50"
            }`}
            data-testid="role-driver-btn"
          >
            <Car className={`w-6 h-6 mx-auto mb-2 ${formData.role === "driver" ? "text-[#F37021]" : "text-[#94A3B8]"}`} />
            <p className={`text-sm font-medium ${formData.role === "driver" ? "text-[#F37021]" : "text-[#475569]"}`}>
              Motorista
            </p>
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm" data-testid="error-message">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Photo Upload */}
          <div className="flex flex-col items-center mb-2">
            <label htmlFor="photo-upload" className="cursor-pointer group" data-testid="photo-upload-label">
              <div className={`w-24 h-24 rounded-full border-2 border-dashed flex items-center justify-center overflow-hidden transition-colors ${
                photoPreview 
                  ? "border-[#16A34A]" 
                  : "border-[#CBD5E1] group-hover:border-[#2563EB]"
              }`}>
                {photoPreview ? (
                  <img src={photoPreview} alt="Foto" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center">
                    <Camera className="w-8 h-8 text-[#94A3B8] mx-auto" />
                    <p className="text-[10px] text-[#94A3B8] mt-1">Foto</p>
                  </div>
                )}
              </div>
              <input
                id="photo-upload"
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="hidden"
                data-testid="photo-input"
              />
            </label>
            <p className="text-xs text-[#94A3B8] mt-2">Foto obrigatória (segurança)</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="name" className="text-[#0F172A] font-medium">Nome Completo</Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8]" />
              <Input
                id="name"
                name="name"
                type="text"
                placeholder="João Silva"
                value={formData.name}
                onChange={handleChange}
                className="pl-11 h-12 border-[#E2E8F0] focus:border-[#2563EB] focus:ring-[#2563EB]/20 bg-white"
                required
                data-testid="name-input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="text-[#0F172A] font-medium">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8]" />
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="seu@email.com"
                value={formData.email}
                onChange={handleChange}
                className="pl-11 h-12 border-[#E2E8F0] focus:border-[#2563EB] focus:ring-[#2563EB]/20 bg-white"
                required
                data-testid="email-input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone" className="text-[#0F172A] font-medium">Telemóvel (opcional)</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8]" />
              <Input
                id="phone"
                name="phone"
                type="tel"
                placeholder="+244 9XX XXX XXX"
                value={formData.phone}
                onChange={handleChange}
                className="pl-11 h-12 border-[#E2E8F0] focus:border-[#2563EB] focus:ring-[#2563EB]/20 bg-white"
                data-testid="phone-input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-[#0F172A] font-medium">Palavra-passe</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8]" />
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="Mínimo 6 caracteres"
                value={formData.password}
                onChange={handleChange}
                className="pl-11 h-12 border-[#E2E8F0] focus:border-[#2563EB] focus:ring-[#2563EB]/20 bg-white"
                required
                data-testid="password-input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword" className="text-[#0F172A] font-medium">Confirmar Palavra-passe</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8]" />
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="Repita a palavra-passe"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="pl-11 h-12 border-[#E2E8F0] focus:border-[#2563EB] focus:ring-[#2563EB]/20 bg-white"
                required
                data-testid="confirm-password-input"
              />
            </div>
          </div>

          <Button 
            type="submit" 
            className={`w-full h-12 text-white font-medium ${
              formData.role === "driver" 
                ? "bg-[#F37021] hover:bg-[#d45a0a]" 
                : "bg-[#2563EB] hover:bg-[#1d4ed8]"
            }`}
            disabled={loading}
            data-testid="register-submit-btn"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                A criar conta...
              </>
            ) : (
              `Criar Conta ${formData.role === "driver" ? "de Motorista" : "de Passageiro"}`
            )}
          </Button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#E2E8F0]"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-[#FAFAFA] text-[#94A3B8]">ou continue com</span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full h-12 border-[#E2E8F0] hover:bg-white bg-white"
          onClick={handleGoogleLogin}
          data-testid="google-register-btn"
        >
          <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Continuar com Google
        </Button>

        <p className="text-center text-sm text-[#475569] mt-8">
          Já tem conta?{" "}
          <Link to="/login" className="text-[#2563EB] font-medium hover:underline" data-testid="login-link">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
