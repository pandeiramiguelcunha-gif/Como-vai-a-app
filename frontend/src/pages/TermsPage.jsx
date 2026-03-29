import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const TermsPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <header className="bg-white border-b border-[#E2E8F0] px-6 py-4 sticky top-0 z-40">
        <div className="max-w-3xl mx-auto flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-bold text-[#0F172A] font-['Cabinet_Grotesk']">Termos de Serviço</h1>
        </div>
      </header>

      <main className="px-6 py-8 max-w-3xl mx-auto">
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-8">
          <p className="text-sm text-[#94A3B8] mb-6">Última atualização: Março 2026</p>

          <div className="prose prose-slate max-w-none">
            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">1. Aceitação dos Termos</h2>
            <p className="text-[#475569] mb-4">
              Ao utilizar a aplicação PMC - Central de Táxi de Angola, concorda com estes Termos de Serviço. 
              Se não concordar com algum termo, não utilize a aplicação.
            </p>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">2. Descrição do Serviço</h2>
            <p className="text-[#475569] mb-4">
              A PMC é uma plataforma de mobilidade que conecta passageiros a motoristas da PMC Frota em Angola. 
              O serviço inclui:
            </p>
            <ul className="list-disc pl-6 text-[#475569] mb-4 space-y-2">
              <li>Carteira digital (PMC Wallet) para pagamentos</li>
              <li>Solicitação de viagens através da PMC Frota</li>
              <li>Sistema de avaliações</li>
              <li>Histórico de viagens e transações</li>
            </ul>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">3. Registo e Conta</h2>
            <p className="text-[#475569] mb-4">
              Para utilizar o serviço, deve criar uma conta fornecendo informações verdadeiras e actualizadas. 
              É responsável por manter a confidencialidade da sua conta e palavra-passe.
            </p>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">4. Carteira PMC</h2>
            <p className="text-[#475569] mb-4">
              A Carteira PMC permite carregar saldo através de Unitel Money ou Multicaixa Express. 
              O saldo é utilizado para pagamento de viagens e pode ser visualizado a qualquer momento na aplicação.
            </p>
            <ul className="list-disc pl-6 text-[#475569] mb-4 space-y-2">
              <li>O saldo carregado não é reembolsável, excepto em casos específicos</li>
              <li>O valor da viagem é congelado no momento da reserva</li>
              <li>O pagamento é processado automaticamente após a conclusão da viagem</li>
            </ul>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">5. Viagens e Pagamentos</h2>
            <p className="text-[#475569] mb-4">
              Os preços apresentados são estimativas e podem variar. Uma taxa de serviço de 7% é aplicada 
              a cada viagem. Os motoristas recebem o pagamento automaticamente após a conclusão da viagem.
            </p>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">6. Responsabilidades do Utilizador</h2>
            <ul className="list-disc pl-6 text-[#475569] mb-4 space-y-2">
              <li>Fornecer informações precisas de recolha e destino</li>
              <li>Comportar-se de forma respeitosa com os motoristas</li>
              <li>Manter saldo suficiente na carteira para viagens</li>
              <li>Reportar qualquer problema ou incidente</li>
            </ul>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">7. Responsabilidades do Motorista</h2>
            <ul className="list-disc pl-6 text-[#475569] mb-4 space-y-2">
              <li>Possuir documentação válida e actualizada</li>
              <li>Manter o veículo em boas condições</li>
              <li>Cumprir as leis de trânsito angolanas</li>
              <li>Tratar os passageiros com respeito</li>
            </ul>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">8. Limitação de Responsabilidade</h2>
            <p className="text-[#475569] mb-4">
              A PMC actua como intermediário entre passageiros e motoristas. Não nos responsabilizamos por:
            </p>
            <ul className="list-disc pl-6 text-[#475569] mb-4 space-y-2">
              <li>Atrasos causados por tráfego ou condições climáticas</li>
              <li>Actos dos motoristas fora do âmbito do serviço</li>
              <li>Objectos perdidos durante as viagens</li>
            </ul>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">9. Alterações aos Termos</h2>
            <p className="text-[#475569] mb-4">
              Reservamo-nos o direito de modificar estes termos a qualquer momento. 
              As alterações entram em vigor após publicação na aplicação.
            </p>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">10. Contacto</h2>
            <p className="text-[#475569] mb-4">
              Para questões sobre estes termos, contacte-nos através da aplicação ou pelo email: suporte@pmc.ao
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default TermsPage;
