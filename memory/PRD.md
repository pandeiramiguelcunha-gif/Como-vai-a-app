# PMC Super App - Product Requirements Document

## Visão Geral
Super App de Mobilidade & Fintech para Angola - Plataforma centralizadora de mobilidade que funciona como comparador de preços de táxi em tempo real e carteira digital (e-wallet) para pagamentos automáticos.

## Data de Início: 29/03/2026

## Problema a Resolver
- Falta de trocos no pagamento de táxis em Angola
- Dispersão de preços entre diferentes operadoras
- Falta de garantia de pagamento para motoristas
- Dificuldade para passageiros compararem opções

## User Personas

### Passageiro (Passenger)
- Utilizador que precisa de viagens de táxi
- Quer comparar preços e pagar sem trocos
- Acede ao dashboard cliente

### Motorista (Driver)
- Condutor da PMC Frota
- Recebe solicitações de viagem
- Pagamento instantâneo após viagem

### Administrador (Admin)
- Gestor da plataforma
- Monitoriza fluxo financeiro
- Define taxas de comissão

## Funcionalidades Implementadas ✅

### MVP - Fase 1 (Concluído 29/03/2026)

#### Autenticação
- [x] Registo com email/password (JWT)
- [x] Login com email/password
- [x] Login com Google OAuth (Emergent Auth)
- [x] Logout
- [x] Proteção de rotas por role

#### Carteira PMC (Wallet)
- [x] Visualização de saldo
- [x] Carregamento via Unitel Money (MOCK)
- [x] Carregamento via Multicaixa Express (MOCK)
- [x] Histórico de transações
- [x] Congelamento de saldo para viagens

#### Comparador de Preços
- [x] Input de origem/destino
- [x] Listagem de 5 operadoras (Yango, Heetch, T'leva, UGO, PMC Frota)
- [x] Preços estimados por distância
- [x] Tempo de espera estimado
- [x] Indicador de disponibilidade

#### Reserva de Viagem
- [x] Selecção de operadora
- [x] Verificação de saldo
- [x] Congelamento de valor
- [x] Criação de viagem

#### Painel do Motorista
- [x] Toggle Online/Offline
- [x] Visualização de ganhos (hoje/total)
- [x] Lista de viagens pendentes
- [x] Aceitar viagem
- [x] Finalizar viagem
- [x] Recebimento instantâneo

#### Painel Admin
- [x] Dashboard com estatísticas
- [x] Total de utilizadores
- [x] Saldo total em carteiras
- [x] Total de viagens
- [x] Receita de comissões
- [x] Viagens por operadora
- [x] Gestão de taxa de comissão
- [x] Lista de transações

## Arquitectura Técnica

### Backend
- **Framework:** FastAPI
- **Database:** MongoDB
- **Auth:** JWT + Google OAuth (Emergent Auth)
- **Port:** 8001

### Frontend
- **Framework:** React 19
- **Styling:** Tailwind CSS
- **Components:** Shadcn/UI
- **Port:** 3000

### Integrações (MOCKED)
- Unitel Money - Simulado
- Multicaixa Express - Simulado
- AppyPay/Gpayment - Preparado para integração
- Yango, Heetch, T'leva, UGO APIs - Simulado

## Backlog P0 (Crítico)
- [ ] Integração real com AppyPay/Gpayment
- [ ] Integração com APIs das operadoras de táxi
- [ ] Google Maps API para rotas reais
- [ ] Notificações push

## Backlog P1 (Importante)
- [ ] Sistema de avaliação de viagens
- [ ] Histórico de viagens detalhado
- [ ] Perfil do utilizador editável
- [ ] Verificação de número de telefone
- [ ] Deep linking para operadoras

## Backlog P2 (Nice to have)
- [ ] Modo escuro
- [ ] Suporte a múltiplos idiomas
- [ ] Programa de fidelidade
- [ ] Relatórios exportáveis para admin

## Credenciais de Teste
Ver /app/memory/test_credentials.md

## URLs
- Landing: /
- Login: /login
- Register: /register
- Dashboard Cliente: /dashboard
- Dashboard Motorista: /driver
- Dashboard Admin: /admin
