# Code Validator Pro

Aplicação web completa para validação inteligente de códigos promocionais, vouchers e chaves com foco em segurança, alta performance e experiência SaaS.

## 🚀 Funcionalidades principais

- **Entrada em massa** com textarea otimizado (até 50.000 códigos), contagem automática e presets de modo de teste.
- **Validação de formato no cliente**: comprimento esperado, caracteres permitidos, entropia de Shannon, detecção de sequências suspeitas, análise de duplicados e wordlists comuns.
- **Rate limiting avançado** com backoff exponencial, jitter, modo agressivo opcional, simulação visual de delays, controles anti brute force e tabelas de tentativas.
- **Ambientes dedicados**: Produção (com confirmação explícita), Sandbox com datasets de demonstração e Simulação instantânea sem requisições.
- **Processamento em lote**: configuração de tamanho, pausas, execução sequencial, monitoramento em tempo real, controle de pausa/retomada/cancelamento e ajuste dinâmico de velocidade.
- **Execução paralela** com até 16 threads, distribuição inteligente de carga, alertas de risco de bloqueio e gráfico de balanceamento.
- **Dashboard de resultados** com cards resumidos, gráficos (pizza, barras, linha), heat map, tabela virtualizada (lazy loading), análise de anomalias, métricas de performance e estatísticas de segurança.
- **Exportação completa** em CSV, JSON, PDF, XLSX e TXT com opções de conteúdo e preview em tempo real.
- **Histórico de testes** com persistência local, favoritos, renomeação, duplicação, limpeza e controle de auto salvamento.

## 🛠️ Stack utilizada

- **React + TypeScript (Vite)**
- **Tailwind CSS** para estilização
- **Zustand** para gerenciamento de estado global (com persistência)
- **Recharts** para gráficos responsivos
- **React Window + AutoSizer** para tabela virtualizada
- **Lucide Icons** para ícones modernos

## 📁 Estrutura de pastas

```
src/
├── components/
│   ├── Common/        # Componentes utilitários (cards, badges)
│   ├── History/       # Histórico de testes
│   ├── Input/         # Formulário principal
│   ├── Results/       # Dashboard e exportação
│   ├── Testing/       # Rate limiting, lote, threads, ambientes
│   └── Validation/    # Validador local
├── hooks/             # Hooks customizados (rate limit, simulador)
├── store/             # Zustand store persistida
├── types/             # Declaração de tipos globais
└── utils/             # Validadores, cálculos e formatadores
```

## ▶️ Executando o projeto localmente

```bash
npm install
npm run dev
```

A aplicação estará disponível em `http://localhost:5173` (porta padrão do Vite).

## ✅ Boas práticas implementadas

- Controles responsivos (desktop, tablet e mobile) com layout adaptativo.
- Estados da aplicação IDLE → VALIDATING → TESTING → PAUSED → COMPLETED → ERROR.
- Proteções de segurança: limite máximo de códigos, bloqueio após falhas, disclaimers em produção, limpeza automática via sandbox.
- UX aprimorada com feedbacks em tempo real, badges informativas, tooltips e indicadores de risco.

Aproveite o **Code Validator Pro** para validar, auditar e demonstrar estratégias de uso de códigos promocionais com total segurança.
