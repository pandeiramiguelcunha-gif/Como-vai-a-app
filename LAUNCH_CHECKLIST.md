# PMC Super App - Checklist de Lançamento Beta

## ✅ Concluído - Pronto para Lançamento

### Funcionalidades Core
- [x] Registo e Login (Email + Google OAuth)
- [x] Carteira PMC com saldo
- [x] Carregamento de saldo (MOCK - Unitel Money / Multicaixa Express)
- [x] Pedido de táxi PMC Frota
- [x] Congelamento de saldo para viagens
- [x] Painel do Motorista (aceitar/completar viagens)
- [x] Painel Admin (estatísticas, comissões)
- [x] Sistema de avaliações (1-5 estrelas)
- [x] Notificações
- [x] Perfil editável

### Interface
- [x] Landing page (versão beta)
- [x] Dashboard passageiro
- [x] Dashboard motorista
- [x] Dashboard admin
- [x] Design responsivo
- [x] Logo PMC integrado
- [x] Favicon

---

## 🔶 Antes do Lançamento Público

### 1. Recrutar Motoristas
- [ ] Cadastrar motoristas da PMC Frota no sistema
- [ ] Verificar documentação dos motoristas
- [ ] Treinar motoristas no uso da app

### 2. Integração de Pagamentos (quando disponível)
- [ ] Contrato com AppyPay ou Gpayment
- [ ] Chaves de API de produção
- [ ] Testar carregamentos reais
- [ ] Testar liquidação para motoristas

### 3. Configurações de Produção
- [ ] Domínio próprio (ex: app.pmc.ao)
- [ ] Certificado SSL
- [ ] Google Maps API key de produção
- [ ] Configurar envio de emails (confirmação, recuperação de password)

### 4. Legal
- [ ] Termos de Serviço
- [ ] Política de Privacidade
- [ ] Licença de operação de táxi (se aplicável)

---

## 📱 Para Versão Mobile (Futuro)

- [ ] Converter para React Native ou Flutter
- [ ] Push notifications nativas
- [ ] GPS em tempo real
- [ ] Publicar na App Store
- [ ] Publicar na Google Play

---

## 🚀 Comandos Úteis

### Credenciais de Teste
```
Admin: admin@pmc.ao / admin123
Motorista: motorista@pmc.ao / motorista123
```

### URLs
```
Landing: /
Login: /login
Registo: /register
Dashboard Passageiro: /dashboard
Dashboard Motorista: /driver
Dashboard Admin: /admin
```

### API Base
```
Backend: /api/
Auth: /api/auth/
Wallet: /api/wallet/
Trips: /api/trips/
Driver: /api/driver/
Admin: /api/admin/
```

---

## 📞 Suporte

Para questões técnicas, contacte a equipa de desenvolvimento.
