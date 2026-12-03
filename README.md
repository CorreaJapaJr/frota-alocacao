# frota-alocacao

# Módulo de Alocação de Frota — Front-end

Protótipo funcional do dashboard operacional descrito em `planejamento-modulo-alocacao.md`.

> **Regra operacional:** as viagens são sempre planejadas para o **dia seguinte**. O sistema abre por padrão na data de amanhã e bloqueia a seleção de datas passadas ou do mesmo dia.

## Como rodar

```bash
npm install
npm run dev
```

Acesse o endereço exibido no terminal (por padrão `http://localhost:5173`).

Build de produção:

```bash
npm run build
npm run preview
```

## O que está implementado

- **Dashboard operacional** com resumo do dia, viagens programadas, fila de passageiros e alertas recentes.
- **Frota fixa de 6 veículos**: 4 Chevrolet Onix (4 lugares) + 2 Mercedes-Benz Sprinter (14 lugares), totalizando **44 assentos**. Todos os veículos aparecem sempre, inclusive os livres.
- **Resumo da frota** com veículos em operação, livres, lotados, destino/hospital, horário, ocupação em barra/percentual e status com cor + texto. Cada veículo com viagem também oferece as ações **Passageiros**, **Editar**, **Remanejar** e **Imprimir**.
- **Filtros** por data e cidade, sempre a partir de amanhã.
- **Card de viagem** com cidade/UF, hospital, endereço/referência, veículo/placa, barra de ocupação, vagas restantes e ações.
- **Cadastro de passageiro primeiro (fluxo principal)**:
  - passageiro existente ou novo;
  - nome, documento, telefone, cidade de origem e necessidade de acompanhante;
  - cidade/UF de destino, tipo de destino (hospital ou outro) e endereço/referência;
  - data, horário exato ou turno desejado, assentos, observações e ponto de embarque;
  - **hospital obrigatório** quando o destino é hospital, com opção de cadastrar um novo hospital real.
- **Hospital faz parte do destino**: passageiros só compartilham viagem quando cidade, UF, tipo de destino e hospital são compatíveis. Passageiros de hospitais diferentes nunca são misturados.
- **Fluxo manual com seleção múltipla**: marque um ou vários passageiros do mesmo grupo, clique em **“Escolher carro”** e veja, para cada veículo, capacidade total, ocupação, vagas restantes e bloqueios por conflito/lotação. A viagem é criada automaticamente se o carro escolhido ainda não tiver uma viagem compatível.
- **Alocação automática opcional com prévia**: o sistema calcula as alocações, mostra as viagens sugeridas (incluindo novas viagens) e lista quem **não** pôde ser alocado com o motivo. Nada é alterado antes da confirmação.
- **Regras de segurança**:
  - capacidade nunca é ultrapassada;
  - o mesmo passageiro não é alocado em viagens conflitantes na mesma data/período;
  - veículo não recebe duas viagens no mesmo dia/horário;
  - passageiros repetidos no mesmo grupo são bloqueados.
- **Cadastro rápido de vários nomes:** o botão **“Salvar e adicionar outro”** mantém destino, hospital, data e turno e limpa só os dados do passageiro, para lançar vários nomes seguidos.
- **Nova viagem / edição** com validação de hospital, capacidade e conflito do mesmo veículo na mesma data/horário.
- **Cancelamento de reserva** libera a vaga, reabre viagem lotada e tenta alocar a fila.
- **Remanejamento** de reservas entre viagens compatíveis (mesma cidade, tipo e hospital), recalculando ocupação e status.
- **Mudança de status**: ABERTA/LOTADA → EM TRÂNSITO → CONCLUÍDA.
- **Impressão de viagens**: o botão **“🖨 Imprimir”** gera um relatório em papel das viagens do filtro atual, e cada card de viagem/frota tem a ação **Imprimir** para uma viagem isolada. O relatório traz data, destino/UF, hospital, endereço/referência, veículo/placa, ocupação, status e a lista de passageiros ativos por viagem (com documento, telefone, origem, assentos, acompanhante e tipo de reserva). Reservas canceladas não são impressas.
- **Alertas/toasts** para alocação, lotação máxima, cancelamento, remanejamento, fila e conflitos.
- **Configurações em tela**: fallback de horário exato para turno e autoalocação da fila técnica.
- **Layout responsivo** (desktop e mobile/tablet).

## Exemplo carregado

Ao abrir, o painel já mostra o cenário do dia seguinte:

- **3 passageiros para o Hospital São José** (Criciúma/SC), no turno da manhã;
- **1 passageira para o Hospital Nossa Senhora da Conceição** (Tubarão/SC), no turno da tarde, com observação de acompanhante.

Todos aguardam a escolha do carro. Basta selecionar os passageiros e clicar em **“Escolher carro”**, ou usar **“Alocar automático”** para ver a prévia antes de confirmar.

O catálogo inicial usa apenas hospitais reais de Santa Catarina. Novos hospitais podem ser cadastrados durante o atendimento; nomes fictícios não são usados como dado real.

## Estrutura

```
src/
├─ App.tsx                 # estado da operação e orquestração das ações
├─ types.ts                # modelos do domínio (veículos, passageiros, hospitais, viagens...)
├─ data/mockData.ts        # frota, catálogo de hospitais, viagens, reservas, fila e alertas
├─ utils/alocacao.ts       # compatibilidade de destino, conflitos e planejamento automático
├─ components/
│  ├─ TripCard.tsx
│  ├─ StatusBadge.tsx
│  ├─ OccupationBar.tsx
│  ├─ FleetPanel.tsx
│  ├─ PassengerModal.tsx
│  ├─ VehiclePickerModal.tsx
│  ├─ AutoAllocationModal.tsx
│  ├─ TripModal.tsx
│  ├─ QueuePanel.tsx
│  ├─ AlertsPanel.tsx
│  ├─ PassengersDrawer.tsx
│  └─ PrintView.tsx
└─ styles/index.css
```

## Observações

- Os dados são mockados em memória; a integração com API/banco do planejamento fica como próximo passo.
- O algoritmo está isolado em `utils/alocacao.ts` para ser substituído por chamadas à API transacional sem reescrever a UI.
- Status e limiares de ocupação seguem a seção 3.3 do planejamento, sempre com texto além da cor.
