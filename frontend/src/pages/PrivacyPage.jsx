import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const PrivacyPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <header className="bg-white border-b border-[#E2E8F0] px-6 py-4 sticky top-0 z-40">
        <div className="max-w-3xl mx-auto flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-bold text-[#0F172A] font-['Cabinet_Grotesk']">Política de Privacidade</h1>
        </div>
      </header>

      <main className="px-6 py-8 max-w-3xl mx-auto">
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-8">
          <p className="text-sm text-[#94A3B8] mb-6">Última atualização: Março 2026</p>

          <div className="prose prose-slate max-w-none">
            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">1. Introdução</h2>
            <p className="text-[#475569] mb-4">
              A PMC - Central de Táxi de Angola valoriza a sua privacidade. Esta política descreve como 
              recolhemos, utilizamos e protegemos as suas informações pessoais.
            </p>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">2. Informações que Recolhemos</h2>
            <p className="text-[#475569] mb-2">Recolhemos as seguintes informações:</p>
            <ul className="list-disc pl-6 text-[#475569] mb-4 space-y-2">
              <li><strong>Dados de registo:</strong> Nome, email, número de telemóvel</li>
              <li><strong>Dados de pagamento:</strong> Histórico de transações, saldo da carteira</li>
              <li><strong>Dados de viagem:</strong> Localizações de origem e destino, histórico de viagens</li>
              <li><strong>Dados do dispositivo:</strong> Tipo de dispositivo, sistema operativo</li>
            </ul>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">3. Como Utilizamos as Informações</h2>
            <p className="text-[#475569] mb-2">Utilizamos as suas informações para:</p>
            <ul className="list-disc pl-6 text-[#475569] mb-4 space-y-2">
              <li>Processar e facilitar viagens</li>
              <li>Gerir a sua Carteira PMC</li>
              <li>Enviar notificações sobre viagens e transações</li>
              <li>Melhorar os nossos serviços</li>
              <li>Cumprir obrigações legais</li>
              <li>Prevenir fraudes e garantir segurança</li>
            </ul>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">4. Partilha de Informações</h2>
            <p className="text-[#475569] mb-4">
              Podemos partilhar informações com:
            </p>
            <ul className="list-disc pl-6 text-[#475569] mb-4 space-y-2">
              <li><strong>Motoristas:</strong> Nome e localização de recolha para completar viagens</li>
              <li><strong>Processadores de pagamento:</strong> Para processar carregamentos</li>
              <li><strong>Autoridades:</strong> Quando exigido por lei</li>
            </ul>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">5. Segurança dos Dados</h2>
            <p className="text-[#475569] mb-4">
              Implementamos medidas de segurança técnicas e organizacionais para proteger as suas informações, 
              incluindo:
            </p>
            <ul className="list-disc pl-6 text-[#475569] mb-4 space-y-2">
              <li>Encriptação de dados em trânsito e em repouso</li>
              <li>Acesso restrito a dados pessoais</li>
              <li>Monitorização contínua de segurança</li>
              <li>Palavras-passe encriptadas</li>
            </ul>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">6. Os Seus Direitos</h2>
            <p className="text-[#475569] mb-2">Tem o direito de:</p>
            <ul className="list-disc pl-6 text-[#475569] mb-4 space-y-2">
              <li>Aceder às suas informações pessoais</li>
              <li>Corrigir informações incorretas</li>
              <li>Solicitar a eliminação da sua conta</li>
              <li>Retirar consentimento a qualquer momento</li>
            </ul>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">7. Retenção de Dados</h2>
            <p className="text-[#475569] mb-4">
              Mantemos as suas informações enquanto a sua conta estiver activa ou conforme necessário 
              para cumprir obrigações legais. Dados de transações são mantidos por um período mínimo 
              de 5 anos para fins fiscais.
            </p>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">8. Cookies e Tecnologias Similares</h2>
            <p className="text-[#475569] mb-4">
              Utilizamos cookies e tecnologias similares para melhorar a experiência do utilizador, 
              lembrar preferências e analisar o uso da aplicação.
            </p>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">9. Alterações a Esta Política</h2>
            <p className="text-[#475569] mb-4">
              Podemos actualizar esta política periodicamente. Notificaremos sobre alterações significativas 
              através da aplicação ou email.
            </p>

            <h2 className="text-lg font-bold text-[#0F172A] font-['Cabinet_Grotesk'] mt-6 mb-3">10. Contacto</h2>
            <p className="text-[#475569] mb-4">
              Para questões sobre privacidade ou para exercer os seus direitos, contacte-nos:
            </p>
            <ul className="list-none text-[#475569] mb-4 space-y-1">
              <li><strong>Email:</strong> privacidade@pmc.ao</li>
              <li><strong>Endereço:</strong> Luanda, Angola</li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
};

export default PrivacyPage;
