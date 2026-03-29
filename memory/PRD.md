# PMC Super App - Mobilidade & Fintech Angola

## Problema Original
Criar uma plataforma centralizadora de mobilidade para Angola que funcione como um comparador de preços em tempo real e uma carteira digital (e-wallet) para pagamentos automáticos às operadoras de táxi.

## Stack Técnica
- **Frontend**: React, Tailwind CSS, Shadcn UI, Lucide React
- **Backend**: FastAPI, Motor (Async MongoDB), JWT Auth
- **Database**: MongoDB
- **Auth**: JWT + Google OAuth (Emergent Managed)

## Modo Beta
O app está restrito à frota própria **PMC Frota**. Operadoras externas (Yango, Heetch, T'leva, UGO) estão ocultas até integração real.

## Funcionalidades Implementadas

### Autenticação (DONE)
- Registo com email/password (passageiro, motorista)
- Login JWT com cookies httpOnly
- Google OAuth via Emergent Auth
- Admin seed automático no startup

### Dashboard Cliente (DONE)
- Carteira PMC com saldo e congelamentos
- Carregamento via Unitel Money / Multicaixa Express (MOCK)
- Comparação de preços PMC Frota
- Reserva de viagem com congelamento de saldo
- Histórico de viagens e transações
- Avaliação de viagens (1-5 estrelas)
- Sistema de Promo Codes e Referral integrado
- Perfil do utilizador editável
- Notificações

### Dashboard Motorista (DONE)
- Toggle online/offline
- Viagens pendentes com aceitação
- Conclusão de viagens com ganhos
- Histórico de viagens
- Resumo de ganhos (hoje e total)
- Saldo da carteira

### Dashboard Admin (DONE)
- Estatísticas gerais (utilizadores, carteiras, viagens, receita)
- Taxa de comissão editável
- Lista de transações com exportação CSV
- Lista de motoristas
- Gestão de códigos promocionais

### Páginas Legais (DONE)
- Termos de Serviço (/terms)
- Política de Privacidade (/privacy)

### Sistema Promo/Referral (DONE)
- Códigos promocionais (admin cria, cliente aplica)
- Sistema de referral (cada utilizador tem código único)
- Bónus de 500 Kz para referenciador e referenciado

## APIs MOCK
- Pagamentos (Unitel Money, Multicaixa Express) - simulados
- Preços de operadoras de táxi - simulados
- Reservas de viagem - simuladas com congelamento real de saldo

## Restrições
- **NÃO** implementar cancelamento de viagem (pedido explícito do utilizador)

## Backlog (Priorizado)
- **P1**: Substituir gateways de pagamento mock por APIs reais (AppyPay/Gpayment)
- **P1**: Integrar APIs reais de operadoras (Yango, Heetch, T'leva, UGO)
- **P2**: Configurar chave Google Maps para produção
- **P2**: Melhorias de acessibilidade (aria-describedby em dialogs)

## Credenciais de Teste
- Admin: admin@pmc.ao / admin123
- Motorista: motorista@pmc.ao / motorista123
- Passageiro: registar via /register
