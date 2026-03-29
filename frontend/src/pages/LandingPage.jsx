import { useNavigate } from "react-router-dom";
import { useAuth } from "@/App";
import { Button } from "@/components/ui/button";
import { ArrowRight, Wallet, MapPin, Car, Shield, Zap, TrendingUp, Smartphone, CreditCard, Clock, Star, Users, CheckCircle } from "lucide-react";

const LandingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Redirect if already logged in
  if (user) {
    if (user.role === "admin") navigate("/admin");
    else if (user.role === "driver") navigate("/driver");
    else navigate("/dashboard");
  }

  const operators = [
    { name: "PMC Frota", color: "#2563EB" }
  ];

  // Future operators (coming soon)
  const futureOperators = ["Yango", "Heetch", "T'leva", "UGO"];

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Hero Section */}
      <header className="relative overflow-hidden">
        <div 
          className="absolute inset-0 z-0"
          style={{
            backgroundImage: "url('https://images.pexels.com/photos/16337695/pexels-photo-16337695.jpeg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            filter: "brightness(0.3)"
          }}
        />
        
        <div className="relative z-10">
          {/* Navigation */}
          <nav className="flex items-center justify-between px-6 py-4 lg:px-12">
            <div className="flex items-center gap-3">
              <img 
                src="https://customer-assets.emergentagent.com/job_mobility-hub-ao/artifacts/x84nkfdk_image_2dd54583-bc62-4a77-a5d8-051a845fd64e.png" 
                alt="PMC Logo" 
                className="h-12 w-auto"
              />
            </div>
            
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                className="text-white hover:bg-white/10"
                onClick={() => navigate("/login")}
                data-testid="nav-login-btn"
              >
                Entrar
              </Button>
              <Button 
                className="bg-[#F37021] hover:bg-[#d45a0a] text-white"
                onClick={() => navigate("/register")}
                data-testid="nav-register-btn"
              >
                Criar Conta
              </Button>
            </div>
          </nav>

          {/* Hero Content */}
          <div className="px-6 py-20 lg:px-12 lg:py-32 max-w-4xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F37021]/20 text-[#F37021] text-xs font-semibold mb-4">
              <span className="w-2 h-2 rounded-full bg-[#F37021] animate-pulse"></span>
              BETA - LUANDA
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 font-['Cabinet_Grotesk'] tracking-tight leading-tight">
              A sua frota de<br />
              táxi em Luanda.<br />
              <span className="text-[#F37021]">Sem trocos.</span>
            </h1>
            <p className="text-lg text-white/80 mb-8 max-w-xl">
              Peça o seu táxi PMC Frota e pague directamente da Carteira PMC. Sem dinheiro físico, sem preocupações.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                size="lg" 
                className="bg-[#2563EB] hover:bg-[#1d4ed8] text-white px-8"
                onClick={() => navigate("/register")}
                data-testid="hero-cta-btn"
              >
                Começar Agora
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="border-white text-white hover:bg-white/10 bg-transparent"
                onClick={() => navigate("/login")}
                data-testid="hero-login-btn"
              >
                Já tenho conta
              </Button>
            </div>

            {/* Stats */}
            <div className="mt-12 flex gap-8 flex-wrap">
              <div>
                <p className="text-3xl font-bold text-white font-['Cabinet_Grotesk']">24/7</p>
                <p className="text-white/60 text-sm">Disponível</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-white font-['Cabinet_Grotesk']">0 Kz</p>
                <p className="text-white/60 text-sm">Taxa de Adesão</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-white font-['Cabinet_Grotesk']">7%</p>
                <p className="text-white/60 text-sm">Comissão</p>
              </div>
            </div>

            {/* PMC Frota Badge */}
            <div className="mt-8">
              <div className="inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20">
                <div className="w-10 h-10 rounded-lg bg-[#2563EB] flex items-center justify-center">
                  <Car className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="text-white font-bold">PMC Frota</span>
                  <p className="text-white/60 text-xs">Frota oficial em Luanda</p>
                </div>
              </div>
            </div>

            {/* Coming Soon */}
            <div className="mt-6 flex items-center gap-2 text-white/50 text-sm">
              <span>Em breve:</span>
              {futureOperators.map((op, i) => (
                <span key={op} className="px-2 py-1 rounded bg-white/5 text-xs">
                  {op}
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section className="px-6 py-20 lg:px-12 lg:py-24">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#2563EB] mb-3">COMO FUNCIONA</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] font-['Cabinet_Grotesk'] tracking-tight">
              Simplicidade em cada passo
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl p-8 border border-[#E2E8F0] card-hover">
              <div className="w-14 h-14 rounded-xl bg-[#2563EB]/10 flex items-center justify-center mb-6">
                <Wallet className="w-7 h-7 text-[#2563EB]" />
              </div>
              <h3 className="text-xl font-bold text-[#0F172A] mb-3 font-['Cabinet_Grotesk']">
                1. Carregue a Carteira
              </h3>
              <p className="text-[#475569]">
                Adicione saldo via Unitel Money ou Multicaixa Express. Instantâneo e sem taxas adicionais.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-[#E2E8F0] card-hover">
              <div className="w-14 h-14 rounded-xl bg-[#F37021]/10 flex items-center justify-center mb-6">
                <MapPin className="w-7 h-7 text-[#F37021]" />
              </div>
              <h3 className="text-xl font-bold text-[#0F172A] mb-3 font-['Cabinet_Grotesk']">
                2. Peça o Táxi
              </h3>
              <p className="text-[#475569]">
                Insira o destino e peça o seu táxi PMC Frota. Motoristas verificados e veículos seguros.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-[#E2E8F0] card-hover">
              <div className="w-14 h-14 rounded-xl bg-[#16A34A]/10 flex items-center justify-center mb-6">
                <Car className="w-7 h-7 text-[#16A34A]" />
              </div>
              <h3 className="text-xl font-bold text-[#0F172A] mb-3 font-['Cabinet_Grotesk']">
                3. Viaje sem Trocos
              </h3>
              <p className="text-[#475569]">
                Escolha a melhor opção e o pagamento é feito automaticamente da sua Carteira PMC.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Payment Methods Section */}
      <section className="px-6 py-16 lg:px-12 bg-[#F8FAFC]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#F37021] mb-3">MÉTODOS DE PAGAMENTO</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] font-['Cabinet_Grotesk'] tracking-tight">
              Carregue a sua carteira facilmente
            </h2>
          </div>
          
          <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            <div className="bg-white rounded-xl p-6 border border-[#E2E8F0] flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#F37021] flex items-center justify-center">
                <Smartphone className="w-6 h-6 text-white" />
              </div>
              <div>
                <h4 className="font-bold text-[#0F172A]">Unitel Money</h4>
                <p className="text-sm text-[#475569]">Carregamento instantâneo via telemóvel</p>
              </div>
            </div>
            <div className="bg-white rounded-xl p-6 border border-[#E2E8F0] flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#2563EB] flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-white" />
              </div>
              <div>
                <h4 className="font-bold text-[#0F172A]">Multicaixa Express</h4>
                <p className="text-sm text-[#475569]">Transferência bancária segura</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="px-6 py-20 lg:px-12 lg:py-24 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#F37021] mb-3">PORQUÊ PMC?</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] font-['Cabinet_Grotesk'] tracking-tight mb-6">
                O diferencial angolano
              </h2>
              <p className="text-lg text-[#475569] mb-8">
                Resolve o problema da falta de trocos e da dispersão de preços, centralizando o dinheiro e a escolha num único lugar.
              </p>

              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#2563EB]/10 flex items-center justify-center flex-shrink-0">
                    <Shield className="w-6 h-6 text-[#2563EB]" />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#0F172A] mb-1">Garantia de Pagamento</h4>
                    <p className="text-[#475569] text-sm">O valor é congelado antes da viagem. Segurança para o motorista e para si.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#F37021]/10 flex items-center justify-center flex-shrink-0">
                    <Zap className="w-6 h-6 text-[#F37021]" />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#0F172A] mb-1">Pagamento Instantâneo</h4>
                    <p className="text-[#475569] text-sm">Assim que a viagem termina, o motorista recebe automaticamente.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#16A34A]/10 flex items-center justify-center flex-shrink-0">
                    <TrendingUp className="w-6 h-6 text-[#16A34A]" />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#0F172A] mb-1">Economia Garantida</h4>
                    <p className="text-[#475569] text-sm">Compare e escolha sempre o melhor preço disponível.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="aspect-square rounded-2xl overflow-hidden">
                <img 
                  src="https://images.pexels.com/photos/6214369/pexels-photo-6214369.jpeg"
                  alt="Pagamento Digital"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="absolute -bottom-6 -left-6 bg-white rounded-xl p-6 shadow-lg border border-[#E2E8F0] max-w-[200px]">
                <p className="text-3xl font-bold text-[#00603A] font-['Cabinet_Grotesk']">7%</p>
                <p className="text-sm text-[#475569]">Taxa de serviço mais baixa do mercado</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 py-20 lg:px-12 lg:py-24 bg-gradient-to-br from-[#2563EB] to-[#1d4ed8]">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white font-['Cabinet_Grotesk'] tracking-tight mb-6">
            Pronto para viajar melhor?
          </h2>
          <p className="text-lg text-white/80 mb-8">
            Junte-se a milhares de angolanos que já estão a economizar nas suas viagens.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg" 
              className="bg-white text-[#2563EB] hover:bg-white/90 px-8"
              onClick={() => navigate("/register")}
              data-testid="cta-register-btn"
            >
              Criar Conta Grátis
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              className="border-white text-white hover:bg-white/10 bg-transparent"
              onClick={() => navigate("/register?role=driver")}
              data-testid="cta-driver-btn"
            >
              Sou Motorista
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-12 lg:px-12 bg-[#0F172A]">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <img 
                src="https://customer-assets.emergentagent.com/job_mobility-hub-ao/artifacts/x84nkfdk_image_2dd54583-bc62-4a77-a5d8-051a845fd64e.png" 
                alt="PMC Logo" 
                className="h-10 w-auto brightness-0 invert"
              />
            </div>
            
            <p className="text-[#64748B] text-sm">
              © 2026 PMC Angola. Todos os direitos reservados.
            </p>
            
            <div className="flex gap-6">
              <button onClick={() => navigate("/terms")} className="text-[#64748B] hover:text-white text-sm">Termos</button>
              <button onClick={() => navigate("/privacy")} className="text-[#64748B] hover:text-white text-sm">Privacidade</button>
              <a href="mailto:suporte@pmc.ao" className="text-[#64748B] hover:text-white text-sm">Contacto</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
