# PMC Super App - Mobilidade & Fintech Angola

## Problema Original
Criar uma plataforma centralizadora de mobilidade para Angola que funcione como um comparador de preços em tempo real e uma carteira digital (e-wallet) para pagamentos automáticos às operadoras de táxi.

## Stack Técnica
- **Frontend**: React, Tailwind CSS, Shadcn UI, Lucide React
- **Backend**: FastAPI, Motor (Async MongoDB), JWT Auth
- **Database**: MongoDB
- **Auth**: JWT + Google OAuth (Emergent Managed)

## Modo Beta
App restrito à frota própria **PMC Frota**. Operadoras externas ocultas até integração real.

## Status: PRONTO PARA BETA LAUNCH

### Todas as Funcionalidades Implementadas e Testadas:

1. **Autenticação** - JWT + Google OAuth, foto obrigatória no registo
2. **Dashboard Cliente** - Carteira, reserva de viagem, histórico, avaliações, promo/referral, perfil, notificações
3. **Dashboard Motorista** - Toggle online/offline, aceitação/conclusão de viagens, ganhos, carteira
4. **Dashboard Admin** - Estatísticas, comissões, transações, lista de motoristas, promos
5. **Páginas Legais** - Termos de Serviço, Política de Privacidade
6. **Sistema Referral** - 250 Kz bloqueado até 1ª viagem, desbloqueio automático
7. **Upload de Foto** - Obrigatório para segurança mútua

### APIs MOCK (a substituir por reais):
- Pagamentos (Unitel Money, Multicaixa Express)
- Preços de operadoras de táxi
- Reservas de viagem

### Restrição: NÃO implementar cancelamento de viagem

## Backlog Pós-Beta:
- **P1**: APIs de pagamento reais (AppyPay/Gpayment)
- **P1**: APIs reais de operadoras (Yango, Heetch, T'leva, UGO)
- **P2**: Google Maps API para produção

## Credenciais
- Admin: admin@pmc.ao / admin123
- Motorista: motorista@pmc.ao / motorista123
- Passageiro: registar via /register
