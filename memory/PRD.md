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
- **Foto obrigatória no registo** (segurança mútua passageiro/motorista)
- Login JWT com cookies httpOnly
- Google OAuth via Emergent Auth
- Admin seed automático no startup

### Dashboard Cliente (DONE)
- Carteira PMC com saldo, congelamentos e **bónus pendente**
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
- Saldo da carteira com **bónus pendente**

### Dashboard Admin (DONE)
- Estatísticas gerais (utilizadores, carteiras, viagens, receita)
- Taxa de comissão editável
- Lista de transações com exportação CSV
- Lista de motoristas
- Gestão de códigos promocionais

### Páginas Legais (DONE)
- Termos de Serviço (/terms)
- Política de Privacidade (/privacy)

### Sistema Referral com Bónus Bloqueado (DONE)
- Tanto passageiros como motoristas podem referir
- Bónus de **250 Kz** para cada (referenciador + referido)
- Bónus aparece na carteira como **bloqueado/pendente** no momento da inscrição
- Bónus é **desbloqueado quando o referido completa a 1ª viagem**
- Notificação enviada a ambos quando o bónus é desbloqueado

### Sistema de Foto no Registo (DONE)
- Upload de foto obrigatório para passageiros e motoristas
- Validação de tipo de ficheiro e tamanho (máx. 5MB)
- Fotos armazenadas em /app/backend/uploads/
- Servidas via /api/uploads/{filename}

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
- **P2**: Mostrar foto do motorista ao passageiro durante a viagem e vice-versa

## Credenciais de Teste
- Admin: admin@pmc.ao / admin123
- Motorista: motorista@pmc.ao / motorista123
- Passageiro: registar via /register com foto
