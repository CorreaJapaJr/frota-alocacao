# Módulo de Alocação de Passageiros e Gestão de Frota

## 1. Objetivo

Desenvolver um módulo para organizar viagens intermunicipais em Santa Catarina, permitindo cadastrar passageiros, registrar solicitações de viagem, alocar passageiros nos veículos disponíveis e acompanhar a ocupação da frota.

O sistema deve priorizar o cadastro manual dos passageiros e permitir alocação automática como alternativa. Deve considerar o destino da viagem, incluindo o **nome do hospital**, quando aplicável.

## 2. Regras principais

- Permitir cadastrar viagens somente para **amanhã ou datas futuras**.
- Não permitir viagens para hoje ou datas passadas.
- O fluxo padrão deve ser **cadastrar o passageiro primeiro e alocá-lo depois**.
- Disponibilizar uma opção de alocação automática.
- Exibir sempre os seis veículos cadastrados, mesmo quando estiverem lotados ou indisponíveis.
- Não permitir que a capacidade de um veículo seja ultrapassada.
- Não alocar o mesmo passageiro em duas viagens com horários conflitantes.
- Considerar o hospital como parte do destino, evitando misturar passageiros que vão para hospitais diferentes.
- Permitir registrar viagens que não tenham hospital como destino.

## 3. Frota inicial

A frota será composta por seis veículos:

| Veículo | Quantidade | Capacidade por veículo | Capacidade total |
|---|---:|---:|---:|
| Chevrolet Onix | 4 | 4 passageiros | 16 passageiros |
| Sprinter | 2 | 14 passageiros | 28 passageiros |
| **Total** | **6** | — | **44 passageiros** |

A capacidade deve ser configurável futuramente, mas os veículos e capacidades acima devem ser usados como configuração inicial.

## 4. Cadastro de passageiros

O cadastro deve permitir informar:

- Nome completo
- Documento de identificação, se necessário
- Telefone para contato
- Cidade de origem
- Cidade de destino
- Nome do hospital de destino, quando aplicável
- Data da viagem
- Horário ou período desejado
- Observações
- Necessidade de acompanhante, se aplicável

O cadastro do passageiro deve ser independente da alocação em um veículo.

## 5. Destino da viagem

O destino deve conter:

- Cidade de destino
- UF
- Tipo de destino: hospital ou outro
- **Nome do hospital**, quando o destino for hospital
- Endereço ou referência do hospital, se disponível

O nome do hospital deve ser obrigatório quando o tipo de destino for “Hospital” e opcional para os demais tipos de destino.

O sistema deve permitir cadastrar o nome do hospital caso ele ainda não exista na lista de opções. Não devem ser utilizados nomes de hospitais fictícios como dados reais.

## 6. Fluxo de utilização

1. O usuário seleciona a data da viagem.
2. O sistema valida se a data é amanhã ou futura.
3. O usuário informa a cidade de destino e, quando aplicável, o hospital.
4. O usuário cadastra os passageiros.
5. Os passageiros ficam disponíveis para alocação.
6. O usuário seleciona um ou mais passageiros.
7. O sistema apresenta os veículos e suas capacidades disponíveis.
8. O usuário escolhe um veículo ou solicita a alocação automática.
9. O sistema confirma a alocação e atualiza a ocupação do veículo.
10. O usuário acompanha a viagem pelo painel.

## 7. Alocação manual

Na alocação manual, o usuário deve conseguir:

- Selecionar um ou mais passageiros.
- Visualizar os veículos disponíveis para aquela data e horário.
- Consultar a capacidade total, ocupada e restante de cada veículo.
- Escolher o veículo desejado.
- Confirmar a alocação.

O sistema deve impedir a confirmação quando:

- O veículo não tiver assentos suficientes.
- O passageiro já estiver alocado em uma viagem conflitante.
- O veículo estiver indisponível no período.
- A data da viagem não for válida.

## 8. Alocação automática

A alocação automática deve distribuir os passageiros nos veículos respeitando:

- Capacidade de cada veículo.
- Data e horário da viagem.
- Cidade de destino.
- Hospital de destino, quando aplicável.
- Disponibilidade dos veículos.
- Ausência de conflitos de horário dos passageiros.

A alocação automática não deve misturar passageiros que tenham destinos incompatíveis. O sistema deve apresentar o resultado antes da confirmação e informar quais passageiros não puderam ser alocados e o motivo.

## 9. Painel de frota

O painel deve exibir sempre os seis veículos, incluindo os lotados e os que estão sem viagem.

Para cada veículo, mostrar:

- Modelo e placa.
- Capacidade total e ocupação atual (ex.: `3/4`, `14/14`).
- Barra de ocupação com percentual.
- Status com cor **e** texto: `LIVRE`, `ABERTA`, `LOTADA`, `EM_TRÂNSITO`, `CONCLUÍDA`, `INDISPONÍVEL`.
- Destino, hospital (quando houver) e horário da viagem, se houver.
- Ações disponíveis: ver passageiros, editar viagem e remanejar.

O cabeçalho do painel deve resumir:

- Quantos veículos estão em operação.
- Quantos estão livres.
- Quantos estão lotados.
- Capacidade total da frota (44 assentos).

O painel deve ser atualizado imediatamente após cadastro, alocação, cancelamento ou remanejamento, sem esconder veículos lotados ou indisponíveis.

## 10. Critérios de aceite

- [ ] Permitir somente datas a partir de amanhã.
- [ ] Bloquear hoje e datas passadas no filtro, no cadastro de passageiro e no cadastro de viagem.
- [ ] Cadastrar o passageiro de forma independente da alocação.
- [ ] Exibir sempre os seis veículos, inclusive livres, lotados e indisponíveis.
- [ ] Impedir que a capacidade de um veículo seja ultrapassada.
- [ ] Impedir o mesmo passageiro em duas viagens com horários conflitantes.
- [ ] Separar passageiros por cidade de destino + hospital, sem misturar destinos incompatíveis.
- [ ] Permitir destinos sem hospital.
- [ ] Exigir o nome do hospital quando o tipo de destino for “Hospital”.
- [ ] Permitir cadastrar um novo hospital durante o cadastro.
- [ ] Na alocação manual, exibir capacidade total, ocupada e restante de cada veículo.
- [ ] Na alocação automática, apresentar o resultado antes da confirmação e informar quem não pôde ser alocado e o motivo.
- [ ] Atualizar a ocupação do veículo após cada alocação, cancelamento ou remanejamento.

---

> A versão anterior deste documento, com modelagem de dados, pseudocódigo e detalhes técnicos, foi preservada em `planejamento-modulo-alocacao-tecnico.md` para referência.
