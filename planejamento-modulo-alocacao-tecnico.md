# Módulo de Alocação de Passageiros e Gestão de Frota

**Contexto:** Evolução do sistema de gestão de viagens intermunicipais em Santa Catarina (SC), substituindo o controle manual/papel por cadastro digital, controle de lotação em tempo real e fila de espera.

**Frota fixa:**
- 4x Chevrolet Onix — **4 passageiros** por veículo (sem motorista)
- 2x Mercedes-Benz Sprinter — **14 passageiros** por veículo (sem motorista)
- **Capacidade total da frota:** 44 assentos

> **Regras operacionais (não negociáveis):**
> 1. **As viagens são sempre para o dia seguinte.** O sistema abre por padrão na data de amanhã e bloqueia hoje e datas passadas, tanto no filtro quanto no cadastro de passageiro/viagem.
> 2. **O fluxo principal é manual e começa pelo passageiro:** cadastra-se o nome (um ou vários), o passageiro fica em uma lista e só depois o operador escolhe o carro.
> 3. **A alocação automática é opcional.** Ela continua disponível para quem quiser que o sistema sugira o carro com vaga, mas não é o caminho padrão.
> 4. **A frota inteira fica visível:** os 6 veículos aparecem sempre, inclusive os livres e os lotados (ex.: Sprinter 14/14).

---

## 1. Modelagem de Dados (Banco de Dados)

### 1.1 Visão geral e relacionamentos

```mermaid
erDiagram
    VEICULOS ||--o{ VIAGENS : "alocado em"
    VIAGENS ||--o{ RESERVAS : "possui"
    PASSAGEIROS ||--o{ RESERVAS : "realiza"
    PASSAGEIROS ||--o{ FILA_ESPERA : "entra em"
    VIAGENS ||--o{ FILA_ESPERA : "origina alocacao"
    USUARIOS ||--o{ VIAGENS : "cria/gerencia"
    USUARIOS ||--o{ RESERVAS : "opera"
    USUARIOS ||--o{ EVENTOS_ALOCACAO : "executa"

    VEICULOS {
        uuid id PK
        string placa UK
        string modelo
        enum tipo_veiculo
        int capacidade_passageiros
        bool ativo
    }

    VIAGENS {
        uuid id PK
        uuid veiculo_id FK
        string destino_cidade
        string destino_uf
        date data_saida
        time horario_saida
        enum turno
        enum status
        int capacidade_maxima
        int vagas_ocupadas
    }

    PASSAGEIROS {
        uuid id PK
        string nome
        string documento
        string telefone
        string email
    }

    RESERVAS {
        uuid id PK
        uuid viagem_id FK
        uuid passageiro_id FK
        enum status
        int quantidade_assentos
        datetime confirmado_em
        datetime cancelado_em
    }

    FILA_ESPERA {
        uuid id PK
        uuid passageiro_id FK
        uuid reserva_id FK
        string destino_cidade
        date data_desejada
        time horario_desejado
        enum turno_desejado
        int quantidade_assentos
        enum status
        enum motivo
        int prioridade
    }

    EVENTOS_ALOCACAO {
        uuid id PK
        uuid reserva_id FK
        uuid viagem_id FK
        enum tipo_evento
        json detalhes
        datetime criado_em
    }
```

### 1.2 Tabelas detalhadas

#### `veiculos`
Cadastro da frota fixa. A capacidade fica no veículo, mas é **copiada** para a viagem no momento da criação (`viagens.capacidade_maxima`) para preservar histórico caso o cadastro mude.

| Campo | Tipo | Nulo | Descrição |
|---|---|---:|---|
| `id` | UUID (PK) | Não | Identificador único |
| `placa` | VARCHAR(10) (UK) | Não | Placa normalizada (ex: `ABC1D23`) |
| `modelo` | VARCHAR(80) | Não | Ex: `Chevrolet Onix`, `Mercedes-Benz Sprinter` |
| `tipo_veiculo` | ENUM(`ONIX`,`SPRINTER`) | Não | Categoria operacional |
| `capacidade_passageiros` | SMALLINT | Não | 4 para Onix, 14 para Sprinter |
| `ativo` | BOOLEAN | Não | Permite inativar veículo sem apagar histórico |
| `observacoes` | TEXT | Sim | Manutenção, restrições, etc. |
| `criado_em` | TIMESTAMP | Não | Auditoria |
| `atualizado_em` | TIMESTAMP | Não | Auditoria |

**Restrições:**
- `CHECK (capacidade_passageiros > 0)`
- `UNIQUE (placa)`
- Índice: `idx_veiculos_ativo_tipo (ativo, tipo_veiculo)`

**Seed inicial (frota atual):**

| tipo | capacidade | quantidade |
|---|---:|---:|
| ONIX | 4 | 4 |
| SPRINTER | 14 | 2 |

#### `viagens`
Representa uma "Viagem Programada": um veículo específico saindo para um destino em data/horário.

| Campo | Tipo | Nulo | Descrição |
|---|---|---:|---|
| `id` | UUID (PK) | Não | Identificador único |
| `veiculo_id` | UUID (FK -> veiculos.id) | Não | Veículo alocado |
| `destino_cidade` | VARCHAR(120) | Não | Cidade de destino (ex: `Criciúma`) |
| `destino_uf` | CHAR(2) | Não | UF, padrão `SC` |
| `data_saida` | DATE | Não | Data da viagem |
| `horario_saida` | TIME | Não | Horário de saída |
| `turno` | ENUM(`MANHA`,`TARDE`,`NOITE`) | Sim | Derivado do horário ou informado; facilita busca por "turno desejado" |
| `status` | ENUM(`ABERTA`,`LOTADA`,`EM_TRANSITO`,`CONCLUIDA`,`CANCELADA`) | Não | Estado operacional |
| `capacidade_maxima` | SMALLINT | Não | Snapshot da capacidade do veículo na criação |
| `vagas_ocupadas` | SMALLINT | Não | Contador mantido por transação; default `0` |
| `origem_cidade` | VARCHAR(120) | Sim | Opcional, se houver múltiplas origens |
| `observacoes` | TEXT | Sim | Observações operacionais |
| `criado_por` | UUID (FK -> usuarios.id) | Sim | Operador que criou |
| `criado_em` | TIMESTAMP | Não | Auditoria |
| `atualizado_em` | TIMESTAMP | Não | Auditoria |

**Restrições:**
- `CHECK (destino_uf = 'SC')` — ou remover se a operação expandir.
- `CHECK (vagas_ocupadas >= 0 AND vagas_ocupadas <= capacidade_maxima)`
- `CHECK (status <> 'LOTADA' OR vagas_ocupadas = capacidade_maxima)` — consistência recomendada por trigger/regra de aplicação.
- `UNIQUE (veiculo_id, data_saida, horario_saida)` — impede alocar o mesmo veículo em dois destinos no mesmo horário. *Ajustar se houver regra de janela mínima.*
- Índice de busca para alocação: `idx_viagens_alocacao (destino_cidade, destino_uf, data_saida, status, horario_saida)`
- Índice operacional: `idx_viagens_data_status (data_saida, status)`

**Regra de status:**

| Status | Significado | Aceita alocação automática? |
|---|---|---:|
| `ABERTA` | Tem vagas e pode receber passageiros | Sim |
| `LOTADA` | `vagas_ocupadas == capacidade_maxima` | Não |
| `EM_TRANSITO` | Veículo já saiu | Não |
| `CONCLUIDA` | Viagem finalizada | Não |
| `CANCELADA` | Viagem cancelada | Não |

#### `passageiros`
Cadastro da pessoa. Separado da reserva para evitar duplicidade e permitir histórico.

| Campo | Tipo | Nulo | Descrição |
|---|---|---:|---|
| `id` | UUID (PK) | Não | Identificador único |
| `nome` | VARCHAR(150) | Não | Nome completo |
| `documento` | VARCHAR(20) | Sim | CPF/RG; útil para embarque |
| `telefone` | VARCHAR(20) | Sim | Contato |
| `email` | VARCHAR(150) | Sim | Contato |
| `observacoes` | TEXT | Sim | Necessidades especiais, ponto de embarque, etc. |
| `criado_em` | TIMESTAMP | Não | Auditoria |
| `atualizado_em` | TIMESTAMP | Não | Auditoria |

**Restrições/índices:**
- Índice: `idx_passageiros_nome (nome)`
- Único opcional: `UNIQUE (documento)` quando documento informado (índice parcial).

#### `reservas`
É o vínculo entre passageiro e viagem. É aqui que a alocação automática atua.

| Campo | Tipo | Nulo | Descrição |
|---|---|---:|---|
| `id` | UUID (PK) | Não | Identificador único |
| `viagem_id` | UUID (FK -> viagens.id) | Não | Viagem alocada |
| `passageiro_id` | UUID (FK -> passageiros.id) | Não | Passageiro |
| `status` | ENUM(`CONFIRMADA`,`CANCELADA`,`EMBARCADA`,`NO_SHOW`,`REMANEJADA`) | Não | Situação da reserva |
| `quantidade_assentos` | SMALLINT | Não | Default `1`; permite reservar mais de um assento |
| `origem_reserva` | ENUM(`MANUAL`,`AUTOMATICA`,`REMANEJAMENTO`,`FILA_ESPERA`) | Não | Rastreabilidade |
| `ponto_embarque` | VARCHAR(200) | Sim | Opcional |
| `observacoes` | TEXT | Sim | Observações |
| `confirmado_em` | TIMESTAMP | Não | Data/hora da confirmação |
| `cancelado_em` | TIMESTAMP | Sim | Data/hora do cancelamento |
| `motivo_cancelamento` | TEXT | Sim | Motivo |
| `criado_por` | UUID (FK -> usuarios.id) | Sim | Operador |
| `atualizado_em` | TIMESTAMP | Não | Auditoria |

**Restrições:**
- `CHECK (quantidade_assentos > 0)`
- `UNIQUE (viagem_id, passageiro_id)` onde `status IN ('CONFIRMADA','EMBARCADA')` — evita duplicar passageiro ativo na mesma viagem (índice parcial).
- Índices: `idx_reservas_viagem_status (viagem_id, status)`, `idx_reservas_passageiro (passageiro_id, confirmado_em DESC)`.

**Contagem de ocupação:** `vagas_ocupadas = SUM(quantidade_assentos) WHERE status IN ('CONFIRMADA','EMBARCADA')`.

#### `fila_espera`
Lista de passageiros aguardando definição: serve tanto para a **lista manual** (passageiro cadastrado, carro ainda não escolhido) quanto para a demanda que não encontrou vaga/viagem no modo automático.

| Campo | Tipo | Nulo | Descrição |
|---|---|---:|---|
| `id` | UUID (PK) | Não | Identificador único |
| `passageiro_id` | UUID (FK -> passageiros.id) | Não | Passageiro interessado |
| `destino_cidade` | VARCHAR(120) | Não | Destino desejado |
| `destino_uf` | CHAR(2) | Não | UF |
| `data_desejada` | DATE | Não | Data desejada |
| `horario_desejado` | TIME | Sim | Horário específico, se informado |
| `turno_desejado` | ENUM(`MANHA`,`TARDE`,`NOITE`) | Sim | Alternativa quando horário é flexível |
| `quantidade_assentos` | SMALLINT | Não | Default `1` |
| `status` | ENUM(`AGUARDANDO`,`ALOCADO`,`CANCELADO`,`EXPIRADO`) | Não | Situação na fila |
| `prioridade` | INT | Não | Default por ordem de chegada; permite ajuste manual |
| `reserva_id` | UUID (FK -> reservas.id) | Sim | Preenchido quando alocado |
| `motivo` | ENUM(`SEM_VIAGEM`,`LOTACAO`,`HORARIO_INDISPONIVEL`,`AGUARDANDO_CARRO`) | Não | Por que entrou na fila. `AGUARDANDO_CARRO` = cadastro manual aguardando o operador escolher o veículo |
| `criado_em` | TIMESTAMP | Não | Ordem de chegada |
| `alocado_em` | TIMESTAMP | Sim | Quando saiu da fila |
| `criado_por` | UUID (FK -> usuarios.id) | Sim | Operador |

**Regra de data:** `data_desejada >= CURRENT_DATE + 1`. A validação é feita na aplicação (e, se possível, por trigger/constraint), recusando o mesmo dia e datas passadas.

**Modos de entrada na fila:**
- `AGUARDANDO_CARRO` (manual, padrão): o passageiro foi cadastrado e está na lista; **não** deve ser alocado pelo processamento automático da fila, pois a escolha do carro é do operador.
- `SEM_VIAGEM`, `LOTACAO`, `HORARIO_INDISPONIVEL` (automático): o passageiro tentou alocação automática e não havia candidata; pode ser reprocessado quando surgir vaga/viagem.

**Índices:**
- `idx_fila_espera_busca (destino_cidade, destino_uf, data_desejada, status, prioridade, criado_em)`
- `idx_fila_espera_passageiro (passageiro_id, status)`

#### `eventos_alocacao` (auditoria / observabilidade)
Tabela recomendada para rastrear decisões automáticas, alertas e remanejamentos.

| Campo | Tipo | Nulo | Descrição |
|---|---|---:|---|
| `id` | UUID (PK) | Não | Identificador |
| `tipo_evento` | ENUM(`ALOCACAO_AUTOMATICA`,`FILA_ESPERA`,`LOTACAO_ATINGIDA`,`CANCELAMENTO`,`REMANEJAMENTO`,`ALERTA_OPERADOR`) | Não | Tipo |
| `viagem_id` | UUID (FK) | Sim | Viagem relacionada |
| `reserva_id` | UUID (FK) | Sim | Reserva relacionada |
| `fila_espera_id` | UUID (FK) | Sim | Item de fila relacionado |
| `detalhes` | JSONB | Sim | Candidatos avaliados, regra aplicada, motivo |
| `criado_por` | UUID (FK -> usuarios.id) | Sim | Usuário/sistema |
| `criado_em` | TIMESTAMP | Não | Data/hora |

### 1.3 Decisões de modelagem

- **Separar `passageiros` de `reservas`:** o passageiro é a pessoa; a reserva é o fato de ocupar assento em uma viagem. Evita duplicar dados pessoais.
- **`vagas_ocupadas` denormalizado:** mantém leitura rápida para painel e alocação. Deve ser atualizado **na mesma transação** da reserva, com lock na linha da viagem (`SELECT ... FOR UPDATE`).
- **`capacidade_maxima` snapshot na viagem:** protege o histórico se a capacidade do veículo for alterada no cadastro.
- **Fila de espera como entidade própria:** não é reserva confirmada. Ela guarda a intenção de viagem e permite alertar operador e realocar automaticamente quando surgir vaga. A fila também é usada como **lista de passageiros aguardando escolha do carro** (`motivo = AGUARDANDO_CARRO`), que é o fluxo principal.
- **Data de operação sempre futura:** a aplicação só aceita `data_saida`/`data_desejada` a partir de amanhã. O mesmo dia nunca é selecionável.
- **Auditoria:** eventos de alocação são essenciais para explicar por que o sistema escolheu determinado carro.

---

## 2. Fluxo Lógico

### 2.0 Regra de data e modos de alocação

**Data:** toda viagem é planejada para **amanhã ou depois**. Hoje nunca é aceito. A aplicação:
- abre o dashboard com `data = amanhã`;
- define `min = amanhã` no filtro e nos formulários;
- valida novamente no backend (`data_desejada >= CURRENT_DATE + 1`) e devolve erro claro se a data for inválida.

**Modo manual (padrão):**
1. O operador cadastra o passageiro (ou vários seguidos para o mesmo destino).
2. O passageiro entra na lista com `motivo = AGUARDANDO_CARRO` e **sem viagem**.
3. O operador vê os nomes agrupados por destino/data/período e clica em **“Escolher carro”**.
4. O sistema mostra todos os veículos com vagas, ocupação e conflitos; se o carro escolhido ainda não tiver viagem para aquele destino/horário, a viagem é criada.
5. A alocação manual cria reservas com `origem_reserva = MANUAL` e atualiza `vagas_ocupadas`/status da viagem na mesma transação.

**Modo automático (opcional):** usa o algoritmo da seção 2.2 para sugerir/escolher o carro. A fila manual (`AGUARDANDO_CARRO`) **não** é consumida por esse processamento, para não contrariar a escolha pendente do operador.

### 2.1 Entrada do processo

Ao cadastrar/agendar passageiro, o operador informa:

- `passageiro_id` (ou dados para criar passageiro)
- `destino_cidade`, `destino_uf`
- `data_desejada` — **obrigatoriamente amanhã ou futura**
- `horario_desejado` e/ou `turno_desejado`
- `quantidade_assentos` (default `1`)
- `modo`: `MANUAL` (deixar na lista, padrão) ou `AUTOMATICO` (buscar carro com vaga)

**Cadastro rápido em sequência:** para o uso diário (“hoje chegaram 3 para Criciúma e 1 para Tubarão”), o modal oferece **“Salvar e adicionar outro”**, que mantém destino, data, turno e quantidade de assentos e limpa apenas o nome — permitindo lançar vários passageiros sem reabrir o formulário.

### 2.2 Regras de priorização (lógica clara)

A alocação deve ser **determinística**: mesma entrada e mesmo estado do banco devem produzir a mesma escolha.

**Candidatas elegíveis:** viagens com
- mesmo destino (cidade/UF);
- mesma data;
- horário compatível (ver regra de compatibilidade abaixo);
- `status = ABERTA`;
- `vagas_disponiveis >= quantidade_assentos`, onde `vagas_disponiveis = capacidade_maxima - vagas_ocupadas`.

**Compatibilidade de horário:**
1. Se o passageiro informou **horário exato**: buscar viagens com `horario_saida == horario_desejado`. Se não houver, opcionalmente buscar no mesmo turno (configurável; padrão recomendado: **não ampliar automaticamente** sem confirmação do operador).
2. Se informou **turno**: buscar viagens do turno.
3. Se informou horário e turno: horário exato tem prioridade; turno serve como fallback apenas se operador permitir.

**No modo manual**, o operador pode escolher qualquer veículo da frota que:
- não tenha outra viagem no mesmo horário/data (conflito de agenda);
- tenha vagas suficientes para o grupo (`capacidade - ocupadas >= assentos do grupo`).

Se o veículo escolhido ainda não tiver viagem para o destino/horário, o sistema **cria a viagem** com a capacidade do veículo e já aloca o grupo. Veículos lotados ou com conflito aparecem desabilitados, com o motivo visível.

**Ordenação dos candidatos (melhor primeiro):**

| Prioridade | Critério | Justificativa |
|---:|---|---|
| 1 | **Menor sobra de assentos após alocação** (`capacidade_maxima - (vagas_ocupadas + quantidade_assentos)` ASC) | *Fill-first*: preenche veículo já em uso, evita sair carro quase vazio e otimiza ocupação. |
| 2 | **Menor capacidade do veículo** (ASC) | Em empate de ocupação, prefere Onix (4) antes de Sprinter (14), preservando Sprinter para grupos maiores/demanda futura. |
| 3 | **Maior ocupação atual** (`vagas_ocupadas` DESC) | Desempate adicional para consolidar passageiros no mesmo veículo. |
| 4 | **Menor distância do horário desejado** (ASC) | Respeita preferência do passageiro. |
| 5 | **ID da viagem** (ASC) | Desempate final determinístico. |

> **Exemplo de empate:** duas viagens para Criciúma, mesma data/horário, ambas ABERTAS: Onix com 2/4 e Sprinter com 2/14. Para 1 passageiro, sobra após alocação seria Onix `1` e Sprinter `11`; o algoritmo escolhe **Onix** (critério 1). Se fosse Onix 0/4 e Sprinter 10/14, sobraria Onix `3` e Sprinter `3`; critério 2 escolheria **Onix** por menor capacidade.

### 2.3 Pseudocódigo

```text
FUNCAO alocar_passageiro(pedido):
    INICIAR TRANSACAO

    passageiro <- obter_ou_criar_passageiro(pedido.passageiro)
    grupo <- max(1, pedido.quantidade_assentos)

    candidatos <- BUSCAR viagens
        WHERE destino_cidade = normalizar(pedido.destino_cidade)
          AND destino_uf = 'SC'
          AND data_saida = pedido.data_desejada
          AND status = 'ABERTA'
          AND (capacidade_maxima - vagas_ocupadas) >= grupo
          AND compativel_horario(viagem, pedido)
        FOR UPDATE  -- lock nas candidatas selecionadas, ou lock pessimista controlado

    SE candidatos estiver vazio:
        item_fila <- criar_fila_espera(
            passageiro, pedido, motivo = detectar_motivo_sem_candidata(pedido)
        )
        registrar_evento('FILA_ESPERA', item_fila)
        notificar_operador(
            tipo = 'SEM_VAGA',
            mensagem = 'Sem viagem compatível com vagas. Passageiro enviado à fila de espera.',
            dados = item_fila
        )
        COMMIT
        RETORNAR { status: 'AGUARDANDO', fila_espera: item_fila }

    ordenar candidatos por:
        (capacidade_maxima - (vagas_ocupadas + grupo)) ASC,
        capacidade_maxima ASC,
        vagas_ocupadas DESC,
        abs(minutos(horario_saida - pedido.horario_desejado)) ASC,
        id ASC

    viagem <- candidatos[0]

    SE existe_reserva_ativa(viagem.id, passageiro.id):
        ROLLBACK
        RETORNAR erro 'PASSAGEIRO_JA_ALOCADO_NA_VIAGEM'

    reserva <- criar_reserva(
        viagem_id = viagem.id,
        passageiro_id = passageiro.id,
        status = 'CONFIRMADA',
        quantidade_assentos = grupo,
        origem_reserva = 'AUTOMATICA',
        confirmado_em = agora()
    )

    viagem.vagas_ocupadas <- viagem.vagas_ocupadas + grupo

    SE viagem.vagas_ocupadas = viagem.capacidade_maxima:
        viagem.status <- 'LOTADA'
        registrar_evento('LOTACAO_ATINGIDA', viagem, reserva)
        notificar_operador(
            tipo = 'LOTACAO_MAXIMA',
            nivel = 'ALTA',
            mensagem = formatar(
                '{modelo} {placa} LOTADO: {ocupadas}/{capacidade} vagas',
                viagem
            ),
            dados = viagem
        )
    SENAO:
        notificar_operador(
            tipo = 'ALOCACAO_REALIZADA',
            nivel = 'INFO',
            mensagem = 'Passageiro alocado automaticamente.',
            dados = { viagem, reserva }
        )

    salvar(viagem)
    registrar_evento('ALOCACAO_AUTOMATICA', viagem, reserva, detalhes = {
        candidatos_avaliados: resumir(candidatos),
        criterio: 'fill-first, menor_capacidade, maior_ocupacao, horario, id'
    })

    COMMIT
    RETORNAR { status: 'CONFIRMADA', reserva: reserva, viagem: viagem }
FIM
```

### 2.4 Detecção do motivo de fila de espera

```text
FUNCAO detectar_motivo_sem_candidata(pedido):
    SE pedido.modo = 'MANUAL':
        RETORNAR 'AGUARDANDO_CARRO'   -- fica na lista até o operador escolher o carro

    existe_viagem <- EXISTE viagem
        WHERE destino_cidade = pedido.destino_cidade
          AND data_saida = pedido.data_desejada
          AND status IN ('ABERTA','LOTADA','EM_TRANSITO')

    SE NAO existe_viagem:
        RETORNAR 'SEM_VIAGEM'

    existe_compativel_horario <- EXISTE viagem compativel por horario/turno
    SE NAO existe_compativel_horario:
        RETORNAR 'HORARIO_INDISPONIVEL'

    RETORNAR 'LOTACAO'
FIM
```

### 2.5 Concorrência e consistência

A alocação automática é sensível a corrida (dois operadores cadastrando ao mesmo tempo). Regras:

- Executar alocação em **transação de banco**.
- Fazer `SELECT ... FOR UPDATE` na linha da `viagem` escolhida antes de incrementar `vagas_ocupadas`.
- Revalidar `vagas_ocupadas + grupo <= capacidade_maxima` após lock.
- Se falhar a revalidação (outro processo ocupou a vaga), **retentar** a busca de candidatos uma vez.
- Usar constraint `CHECK (vagas_ocupadas <= capacidade_maxima)` como proteção final.
- Emitir eventos/notificações após commit (ou via outbox) para evitar alerta falso em rollback.

### 2.6 Reprocessamento da fila de espera

Quando surgir nova vaga (cancelamento, nova viagem criada, veículo trocado), o sistema deve tentar alocar a fila:

```text
FUNCAO processar_fila_espera(destino, data, horario/turno opcional):
    itens <- buscar fila_espera
        WHERE destino/data compatíveis
          AND status = 'AGUARDANDO'
          AND motivo <> 'AGUARDANDO_CARRO'  -- lista manual aguarda o operador
        ORDER BY prioridade ASC, criado_em ASC

    PARA CADA item EM itens:
        resultado <- tentar_alocar_item_fila(item)
        SE resultado.status = 'CONFIRMADA':
            item.status <- 'ALOCADO'
            item.reserva_id <- resultado.reserva.id
            item.alocado_em <- agora()
            notificar_operador('FILA_ALOCADA', item)
        SENAO:
            CONTINUAR  -- mantém na fila
FIM
```

**Modo recomendado:** o fluxo manual é o padrão; o reprocessamento automático atua apenas sobre a fila de espera “técnica” (`SEM_VIAGEM`, `LOTACAO`, `HORARIO_INDISPONIVEL`). A lista de passageiros aguardando escolha do carro (`AGUARDANDO_CARRO`) só é alocada por ação do operador. Para quem optar pelo automático, pode-se alocar e notificar ou apenas sugerir a vaga.

---

## 3. Sugestão de Interface (UX/UI)

### 3.1 Princípios da tela do operador

- **Visão do dia seguinte em uma tela:** operador não deve navegar por várias telas para saber quem cabe em qual carro.
- **Passageiro primeiro:** o cadastro é o ponto de partida; o carro é escolhido depois, com a lista de nomes à vista.
- **Status por cor + texto:** nunca depender só de cor (acessibilidade).
- **Ação primária sempre visível:** "Cadastrar passageiro" e "Escolher carro".
- **Alertas acionáveis:** alerta de lotação deve levar ao contexto da viagem/fila.
- **Atualização em tempo real:** polling curto ou WebSocket/SSE após mudanças.

### 3.2 Layout da tela principal (Dashboard Operacional)

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Gestão de Viagens - SC      [Data: 04/12/2026 (amanhã) ▼] [Cidade: Todas ▼]  │
│ [ + Nova viagem ] [ + Cadastrar passageiro ] [ ↻ Atualizar ]       🔔 3      │
├──────────────────────────────────────────────────────────────────────────────┤
│ RESUMO DE AMANHÃ                                                             │
│ Viagens: 5  Abertas: 2  Lotadas: 1  Em trânsito: 1  Aguardando carro: 4      │
├──────────────────────────────────────────────────────────────────────────────┤
│ FROTA DE AMANHÃ                                          Capacidade: 44      │
│ [Onix ABC1D23 3/4 ABERTA] [Onix ABC2D24 LIVRE] [Onix ABC3D25 1/4 ABERTA]     │
│ [Onix ABC4D26 LIVRE] [Sprinter DEF5E67 14/14 LOTADA] [Sprinter DEF6E78 9/14] │
├───────────────────────────────────────────────┬──────────────────────────────┤
│ VIAGENS DE AMANHÃ                             │ PASSAGEIROS AGUARDANDO CARRO │
│                                               │                              │
│ ┌───────────────────────────────────────────┐ │ Criciúma · 04/12 · Manhã      │
│ │ Criciúma/SC - 08:00                       │ │ 3 passageiros · 3 assentos   │
│ │ Onix ABC1D23  [ABERTA]                    │ │ Rafael, Juliana e Marcos     │
│ │ Ocupação: 3/4  [██████████░░░] 75%        │ │ [Escolher carro] [Ver]       │
│ │ [Ver passageiros] [Editar] [Remanejar]    │ │                              │
│ └───────────────────────────────────────────┘ │ Tubarão · 04/12 · Tarde      │
│                                               │ 1 passageiro · 1 assento     │
│ ┌───────────────────────────────────────────┐ │ Bianca Rocha                 │
│ │ Criciúma/SC - 08:00                       │ │ [Escolher carro] [Ver]       │
│ │ Sprinter DEF5E67 [LOTADA]                 │ │                              │
│ │ Ocupação: 14/14 [████████████] 100%       │ ├──────────────────────────────┤
│ │ ALERTA: lotação atingida                  │ │ ALERTAS RECENTES             │
│ │ [Ver passageiros] [Remanejar]             │ │ 07:42 Sprinter DEF5E67 LOTADA│
│ └───────────────────────────────────────────┘ │ 08:31 4 passageiros na lista │
│                                               │ 07:50 Cancelamento: Maria S. │
└───────────────────────────────────────────────┴──────────────────────────────┘
```

### 3.3 Componentes essenciais

#### Card de viagem
Cada viagem deve exibir:
- Destino, data e horário.
- Veículo (modelo + placa).
- Status com badge: `ABERTA` (verde), `LOTADA` (vermelho), `EM_TRANSITO` (azul), `CONCLUIDA` (cinza), `CANCELADA` (neutro).
- Ocupação textual `3/4 vagas` e barra de progresso.
- Ações: ver passageiros, editar, mudar status, remanejar.

**Cores/limiares sugeridos:**
- 0–59%: verde
- 60–89%: amarelo
- 90–99%: laranja
- 100%: vermelho + badge `LOTADO`

#### Painel de frota
- Exibe **todos os veículos**, inclusive os sem viagem (livres).
- Para cada veículo: modelo, placa, destino/horário da viagem, ocupação (`3/4`), barra e status com texto.
- Resumo no cabeçalho: quantos em operação, quantos livres e quantos lotados; capacidade total (44).
- Torna imediato perceber que uma Sprinter está cheia (14/14) e que ainda há Onix vago.

#### Cadastro rápido de passageiro (modal/drawer)
Campos:
- Passageiro (buscar existente ou criar novo).
- **O que fazer:** `Deixar na lista` (padrão) ou `Alocar automaticamente`.
- Destino, data (**mínimo amanhã**), horário/turno.
- Quantidade de assentos.
- Observação/ponto de embarque.
- **“Salvar e adicionar outro”:** salva e mantém destino/data/turno/assentos para lançar o próximo nome da fila.

Ao salvar, mostrar resultado imediato:
- Manual: `Passageiro adicionado à lista · Criciúma · escolha o carro quando quiser`.
- Automático: `Alocado automaticamente: Onix ABC1D23, Criciúma 08:00, 4/4`.
- Sem vaga: `Sem vaga: passageiro incluído na fila de espera de Criciúma 04/12 manhã`.
- Data inválida: `As viagens são sempre para o dia seguinte`.

#### Seletor de carro (escolha manual)
- Aberto a partir de **“Escolher carro”** em um grupo da lista.
- Mostra todos os veículos com vagas, ocupação, status e conflito de horário.
- Veículo sem vaga ou com viagem no mesmo horário fica **desabilitado com o motivo** (`Só 1 vaga livre`, `Já tem viagem às 08:00`).
- Se o veículo não tiver viagem para o destino/horário, o texto indica **“Criar viagem para … às …”**; ao confirmar, a viagem é criada e o grupo é alocado.
- Exibe os nomes e o total de assentos do grupo antes de confirmar.

#### Painel de passageiros aguardando carro
- Agrupar por destino/data/turno.
- Mostrar nomes, quantidade de passageiros e total de assentos.
- Situação do grupo (`Aguardando escolha do carro`, `Lotação`, `Sem viagem`, etc.).
- Ações: **“Escolher carro”** (principal), “Alocar automático” e “Ver”.

#### Alertas
- **Toast** no momento do evento: "Sprinter DEF-5678 atingiu lotação máxima (14/14)".
- **Sino/notificações** com histórico recente.
- **Som opcional** para lotação/fila, com configuração por usuário.
- Alerta deve incluir link/ação para abrir a viagem afetada.

### 3.4 Comportamentos de UX importantes

- **Data sempre futura:** o seletor de data começa em amanhã e não permite hoje/passado; tentativas são recusadas com mensagem clara.
- **Não esconder lotados:** viagens lotadas continuam visíveis; apenas bloqueadas para alocação.
- **Bloqueio claro:** botão "Adicionar passageiro" em viagem lotada fica desabilitado com tooltip "Viagem lotada. Use remanejamento manual".
- **Escolha explícita do carro:** o seletor mostra vagas e conflitos; nada é alocado sem confirmação do operador no modo manual.
- **Grupo inteiro:** ao escolher carro para um grupo, o sistema mostra os nomes e aloca todos se couberem; se não couberem, bloqueia com o total de assentos.
- **Feedback de decisão:** no modo automático, mostrar por que o passageiro foi para determinado carro ("alocado no Onix por menor sobra de assentos").
- **Atualização otimista com confirmação:** após salvar, atualizar contador; em falha, reverter e mostrar erro.
- **Mobile/tablet:** operador pode usar no balcão; cards empilháveis e ações grandes.

---

## 4. Tratamento de Exceções

### 4.1 Cancelamento de última hora

**Objetivo:** liberar vaga imediatamente e, se possível, aproveitar para a fila de espera.

**Fluxo:**
1. Operador seleciona reserva confirmada e clica em "Cancelar reserva".
2. Sistema exige motivo (opcional, mas recomendado).
3. Em transação:
   - muda `reservas.status = CANCELADA`, preenche `cancelado_em` e `motivo_cancelamento`;
   - decrementa `viagens.vagas_ocupadas` em `quantidade_assentos`;
   - se viagem estava `LOTADA`, muda para `ABERTA`;
   - registra evento `CANCELAMENTO`.
4. Após commit:
   - atualiza painel em tempo real;
   - dispara `processar_fila_espera` para o destino/data/horário da viagem;
   - se alguém da fila for alocado, notifica operador.

**Casos especiais:**
- **Cancelamento após embarque/início:** se status `EM_TRANSITO`, não reabrir para venda automática; pode marcar `NO_SHOW` ou tratar como cancelamento operacional sem realocação.
- **Cancelamento de reserva que já foi remanejada:** bloquear e apontar reserva atual.
- **Cancelamento em massa:** processar em lote, recalcular ocupação uma vez por viagem.

### 4.2 Troca de grupo de Onix para Sprinter (demanda aumentou)

**Cenário:** grupo estava dividido ou precisa migrar para veículo maior; operador decide remanejar.

**Fluxo recomendado:**
1. Operador seleciona reservas/passageiros (grupo) na viagem origem.
2. Sistema mostra destinos possíveis: viagens compatíveis com vagas suficientes, destacando Sprinter.
3. Operador confirma viagem destino.
4. Em transação:
   - valida que todas as reservas selecionadas estão ativas e pertencem à viagem origem;
   - valida `vagas_disponiveis_destino >= total_assentos_grupo`;
   - para cada reserva: cria nova reserva ou atualiza `viagem_id` conforme estratégia de auditoria; recomendado **criar nova reserva CONFIRMADA e marcar antiga como REMANEJADA** com referência;
   - atualiza contadores das duas viagens;
   - recalcula status: origem pode voltar de `LOTADA` para `ABERTA`; destino pode virar `LOTADA`;
   - registra evento `REMANEJAMENTO` com antes/depois.
5. Após commit: notificar operador, atualizar painel e processar fila de espera na viagem origem (vagas liberadas).

**Regras:**
- Remanejamento manual pode ser permitido por administrador mesmo com políticas restritivas, mas sempre auditado.
- Não permitir mover para viagem `CONCLUIDA` ou `CANCELADA`.
- Se destino ficar lotado após remanejamento, disparar alerta de lotação.

### 4.3 Outras exceções operacionais

| Exceção | Tratamento |
|---|---|
| **Data de hoje ou passada** | Bloquear no formulário (`min = amanhã`) e revalidar no backend; mensagem "As viagens são sempre para o dia seguinte". |
| **Passageiro duplicado na mesma viagem** | Bloquear por índice parcial/validação; oferecer remanejamento ou edição. |
| **Dois operadores alocam ao mesmo tempo** | Lock de linha na viagem + revalidação; retry seguro; nunca ultrapassar capacidade. |
| **Viagem criada após fila de espera** | Ao criar viagem ABERTA, executar `processar_fila_espera`; sugerir candidatos ao operador. |
| **Veículo indisponível/manutenção** | Marcar `veiculos.ativo=false` ou criar bloqueio de agenda; impedir novas viagens; remanejar reservas existentes. |
| **Viagem cancelada com passageiros** | Exigir ação: remanejar em massa para outra viagem ou mover reservas para fila de espera com prioridade alta. |
| **Mudança de horário/veículo** | Revalidar capacidade e conflito de agenda; notificar passageiros/operador; registrar auditoria. |
| **No-show** | Marcar reserva como `NO_SHOW`; por padrão não libera vaga automaticamente após horário de saída, salvo configuração explícita. |
| **Overbooking manual** | Não permitir pelo sistema. Apenas administrador com permissão especial e justificativa, se regra de negócio futuramente permitir; por padrão, bloqueado. |

### 4.4 Matriz de transição de status

#### Viagem
- `ABERTA` -> `LOTADA`: quando `vagas_ocupadas == capacidade_maxima`.
- `LOTADA` -> `ABERTA`: quando cancelamento/remanejamento reduz ocupação.
- `ABERTA|LOTADA` -> `EM_TRANSITO`: saída confirmada.
- `EM_TRANSITO` -> `CONCLUIDA`: chegada/finalização.
- `ABERTA|LOTADA` -> `CANCELADA`: cancelamento operacional (exige tratar reservas).

#### Reserva
- `CONFIRMADA` -> `CANCELADA`: cancelamento.
- `CONFIRMADA` -> `EMBARCADA`: check-in/embarque.
- `CONFIRMADA` -> `NO_SHOW`: não compareceu.
- `CONFIRMADA` -> `REMANEJADA`: movida para outra viagem (nova reserva ativa criada).

---

## 5. Recomendações de implementação

### 5.1 MVP técnico

- **Backend:** API transacional (Node/Nest, Java/Spring, .NET, etc.) com banco relacional (PostgreSQL recomendado).
- **Transações:** obrigatórias para alocação, cancelamento e remanejamento.
- **Tempo real:** SSE/WebSocket para atualizar dashboard e alertas.
- **Jobs:** processar fila de espera e expirar itens antigos.
- **Logs/auditoria:** tabela `eventos_alocacao` + logs estruturados.

### 5.2 Regras configuráveis

Deixar em configuração, não hardcoded:
- permitir fallback de horário exato para turno;
- autoalocar fila de espera ou apenas sugerir;
- permitir/no permitir alocação após status `EM_TRANSITO`;
- tempo limite de no-show;
- política de priorização (fill-first padrão).

**Fixo (não configurável):** data de operação sempre a partir de amanhã; a fila manual (`AGUARDANDO_CARRO`) nunca é alocada automaticamente sem ação do operador.

### 5.3 Indicadores operacionais (próximo passo)

- Taxa de ocupação por veículo/destino/data.
- Passageiros aguardando carro por destino.
- Tempo médio entre entrada na lista e escolha do carro.
- Viagens que lotaram e geraram demanda reprimida.
- Cancelamentos de última hora por rota.

### 5.4 Checklist de aceite

- [ ] Abrir o dashboard por padrão na data de **amanhã**.
- [ ] Bloquear hoje e datas passadas no filtro, no cadastro de passageiro e no cadastro de viagem.
- [ ] Cadastrar passageiro no modo **“Deixar na lista”** e exibir os nomes agrupados por destino/data/período.
- [ ] Permitir **“Salvar e adicionar outro”** mantendo destino, data, turno e assentos.
- [ ] Escolher manualmente o carro de um grupo e criar a viagem automaticamente quando ela não existir.
- [ ] Exibir **todos os veículos da frota** (inclusive livres) com ocupação e status.
- [ ] Desabilitar no seletor veículos lotados ou com conflito de horário, mostrando o motivo.
- [ ] Ao alocar o grupo, atualizar ocupação/status da viagem e a frota na hora.
- [ ] Cadastrar viagem com destino SC, data futura, horário, veículo e status.
- [ ] Impedir dois usos do mesmo veículo no mesmo horário/data.
- [ ] Alocar passageiro automaticamente em viagem compatível com vaga (modo opcional).
- [ ] Priorizar veículo com menor sobra após alocação; em empate, menor capacidade.
- [ ] Colocar passageiro na fila quando não houver vaga/viagem.
- [ ] Não consumir a lista manual (`AGUARDANDO_CARRO`) no processamento automático.
- [ ] Mudar viagem para `LOTADA` ao atingir capacidade máxima.
- [ ] Exibir alerta visual/sonoro e bloquear alocação em viagem lotada.
- [ ] Cancelamento libera vaga e reabre viagem lotada quando aplicável.
- [ ] Remanejamento move grupo atomicamente e recalcula ocupação das duas viagens.
- [ ] Todas as decisões automáticas ficam auditadas.

---

## 6. Exemplo de uso diário

Cenário: hoje é **03/12**; a operação é para **04/12 (amanhã)**.

1. O operador cadastra **3 passageiros para Criciúma (manhã)** usando **“Salvar e adicionar outro”** — destino, data e turno permanecem, só o nome é limpo.
2. Em seguida cadastra **1 passageiro para Tubarão (tarde)**.
3. A lista mostra:
   - `Criciúma · 04/12 · Manhã` — 3 passageiros, 3 assentos;
   - `Tubarão · 04/12 · Tarde` — 1 passageiro, 1 assento.
4. Em Criciúma, o operador clica em **“Escolher carro”**: vê os Onix com 4 vagas e a Sprinter lotada (14/14) desabilitada. Escolhe um Onix → a viagem é criada e fica **3/4**.
5. Em Tubarão, escolhe outro Onix livre → a viagem é criada e fica **1/4**.
6. A **frota de amanhã** passa a mostrar os dois Onix em operação e a lista fica vazia (“Nenhum passageiro aguardando carro”).

Esse é o fluxo esperado no dia a dia: **cadastra os nomes hoje, escolhe os carros para amanhã**.