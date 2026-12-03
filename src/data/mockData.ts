import type {
  Alerta,
  FilaItem,
  Hospital,
  Passageiro,
  Reserva,
  Veiculo,
  Viagem,
} from "../types";
import { dataAmanha } from "../utils/datas";

// A operação sempre planeja o dia seguinte; nunca o mesmo dia.
export const DATA_OPERACAO = dataAmanha();

export const veiculos: Veiculo[] = [
  { id: "v1", placa: "ABC1D23", modelo: "Chevrolet Onix", tipo: "ONIX", capacidade: 4, ativo: true },
  { id: "v2", placa: "ABC2D24", modelo: "Chevrolet Onix", tipo: "ONIX", capacidade: 4, ativo: true },
  { id: "v3", placa: "ABC3D25", modelo: "Chevrolet Onix", tipo: "ONIX", capacidade: 4, ativo: true },
  { id: "v4", placa: "ABC4D26", modelo: "Chevrolet Onix", tipo: "ONIX", capacidade: 4, ativo: true },
  { id: "v5", placa: "DEF5E67", modelo: "Mercedes-Benz Sprinter", tipo: "SPRINTER", capacidade: 14, ativo: true },
  { id: "v6", placa: "DEF6E78", modelo: "Mercedes-Benz Sprinter", tipo: "SPRINTER", capacidade: 14, ativo: true },
];

/**
 * Catálogo inicial de hospitais reais de Santa Catarina.
 * Nenhum nome fictício é usado como dado real; novos hospitais podem ser
 * cadastrados pelo operador durante o cadastro do passageiro/viagem.
 */
export const hospitaisIniciais: Hospital[] = [
  { id: "h1", nome: "Hospital São José", cidade: "Criciúma", uf: "SC" },
  { id: "h2", nome: "Hospital Santa Catarina", cidade: "Criciúma", uf: "SC" },
  { id: "h3", nome: "Hospital Nossa Senhora da Conceição", cidade: "Tubarão", uf: "SC" },
  { id: "h4", nome: "Hospital Municipal São José", cidade: "Joinville", uf: "SC" },
  { id: "h5", nome: "Hospital Governador Celso Ramos", cidade: "Florianópolis", uf: "SC" },
  { id: "h6", nome: "Hospital Universitário Polydoro Ernani de São Thiago", cidade: "Florianópolis", uf: "SC" },
];

export const passageiros: Passageiro[] = [
  { id: "p1", nome: "João Pereira", documento: "123.456.789-00", telefone: "(48) 99999-0001", cidadeOrigem: "Araranguá" },
  { id: "p2", nome: "Maria Souza", documento: "987.654.321-00", telefone: "(48) 99999-0002", cidadeOrigem: "Içara" },
  { id: "p3", nome: "Carlos Lima", documento: "111.222.333-44", telefone: "(48) 99999-0003", cidadeOrigem: "Criciúma" },
  { id: "p4", nome: "Ana Costa", documento: "555.666.777-88", telefone: "(48) 99999-0004", cidadeOrigem: "Forquilhinha", acompanhante: true },
  { id: "p5", nome: "Pedro Alves", documento: "222.333.444-55", telefone: "(48) 99999-0005", cidadeOrigem: "Siderópolis" },
  { id: "p6", nome: "Lucia Rocha", documento: "333.444.555-66", telefone: "(48) 99999-0006", cidadeOrigem: "Cocal do Sul" },
  { id: "p7", nome: "Paulo Nunes", documento: "444.555.666-77", telefone: "(48) 99999-0007", cidadeOrigem: "Nova Veneza" },
  { id: "p8", nome: "Rafael Martins", documento: "666.777.888-99", telefone: "(48) 99999-0008", cidadeOrigem: "Araranguá" },
  { id: "p9", nome: "Juliana Prado", documento: "777.888.999-00", telefone: "(48) 99999-0009", cidadeOrigem: "Içara" },
  { id: "p10", nome: "Marcos Vieira", documento: "888.999.000-11", telefone: "(48) 99999-0010", cidadeOrigem: "Criciúma" },
  { id: "p11", nome: "Bianca Rocha", documento: "999.000.111-22", telefone: "(48) 99999-0011", cidadeOrigem: "Tubarão", acompanhante: true },
];

export const viagensIniciais: Viagem[] = [
  {
    id: "vi1",
    veiculoId: "v1",
    destino: "Criciúma",
    uf: "SC",
    tipoDestino: "HOSPITAL",
    hospital: "Hospital São José",
    data: DATA_OPERACAO,
    horario: "08:00",
    turno: "MANHA",
    status: "ABERTA",
    capacidadeMaxima: 4,
    vagasOcupadas: 3,
  },
  {
    id: "vi2",
    veiculoId: "v5",
    destino: "Criciúma",
    uf: "SC",
    tipoDestino: "HOSPITAL",
    hospital: "Hospital São José",
    data: DATA_OPERACAO,
    horario: "08:00",
    turno: "MANHA",
    status: "LOTADA",
    capacidadeMaxima: 14,
    vagasOcupadas: 14,
    observacoes: "Lotação atingida às 07:42",
  },
  {
    id: "vi3",
    veiculoId: "v3",
    destino: "Joinville",
    uf: "SC",
    tipoDestino: "OUTRO",
    enderecoDestino: "Centro · Joinville",
    data: DATA_OPERACAO,
    horario: "13:30",
    turno: "TARDE",
    status: "ABERTA",
    capacidadeMaxima: 4,
    vagasOcupadas: 1,
  },
  {
    id: "vi4",
    veiculoId: "v6",
    destino: "Tubarão",
    uf: "SC",
    tipoDestino: "HOSPITAL",
    hospital: "Hospital Nossa Senhora da Conceição",
    data: DATA_OPERACAO,
    horario: "14:00",
    turno: "TARDE",
    status: "EM_TRANSITO",
    capacidadeMaxima: 14,
    vagasOcupadas: 9,
  },
  {
    id: "vi5",
    veiculoId: "v2",
    destino: "Florianópolis",
    uf: "SC",
    tipoDestino: "OUTRO",
    enderecoDestino: "Centro · Florianópolis",
    data: DATA_OPERACAO,
    horario: "18:00",
    turno: "NOITE",
    status: "CONCLUIDA",
    capacidadeMaxima: 4,
    vagasOcupadas: 4,
  },
];

export const reservasIniciais: Reserva[] = [
  { id: "r1", viagemId: "vi1", passageiroId: "p1", assentos: 1, origem: "AUTOMATICA", confirmadaEm: "2026-12-03T06:40:00" },
  { id: "r2", viagemId: "vi1", passageiroId: "p2", assentos: 1, origem: "MANUAL", confirmadaEm: "2026-12-03T06:45:00" },
  { id: "r3", viagemId: "vi1", passageiroId: "p3", assentos: 1, origem: "AUTOMATICA", confirmadaEm: "2026-12-03T07:10:00" },
  { id: "r4", viagemId: "vi2", passageiroId: "p4", assentos: 2, origem: "AUTOMATICA", confirmadaEm: "2026-12-03T07:00:00" },
  { id: "r5", viagemId: "vi2", passageiroId: "p5", assentos: 3, origem: "AUTOMATICA", confirmadaEm: "2026-12-03T07:05:00" },
  { id: "r6", viagemId: "vi2", passageiroId: "p6", assentos: 4, origem: "REMANEJAMENTO", confirmadaEm: "2026-12-03T07:20:00" },
  { id: "r7", viagemId: "vi2", passageiroId: "p7", assentos: 5, origem: "AUTOMATICA", confirmadaEm: "2026-12-03T07:42:00" },
  { id: "r8", viagemId: "vi3", passageiroId: "p4", assentos: 1, origem: "AUTOMATICA", confirmadaEm: "2026-12-03T10:00:00" },
];

// Exemplo do fluxo diário: cadastrados hoje, viagem amanhã.
// 3 passageiros para o Hospital São José (Criciúma) + 1 para o
// Hospital Nossa Senhora da Conceição (Tubarão), aguardando a escolha do carro.
export const filaInicial: FilaItem[] = [
  {
    id: "f1",
    passageiroId: "p8",
    destino: "Criciúma",
    uf: "SC",
    tipoDestino: "HOSPITAL",
    hospital: "Hospital São José",
    data: DATA_OPERACAO,
    turno: "MANHA",
    assentos: 1,
    status: "AGUARDANDO",
    motivo: "AGUARDANDO_CARRO",
    prioridade: 1,
    criadoEm: "2026-12-03T08:20:00",
  },
  {
    id: "f2",
    passageiroId: "p9",
    destino: "Criciúma",
    uf: "SC",
    tipoDestino: "HOSPITAL",
    hospital: "Hospital São José",
    data: DATA_OPERACAO,
    turno: "MANHA",
    assentos: 1,
    status: "AGUARDANDO",
    motivo: "AGUARDANDO_CARRO",
    prioridade: 2,
    criadoEm: "2026-12-03T08:24:00",
  },
  {
    id: "f3",
    passageiroId: "p10",
    destino: "Criciúma",
    uf: "SC",
    tipoDestino: "HOSPITAL",
    hospital: "Hospital São José",
    data: DATA_OPERACAO,
    turno: "MANHA",
    assentos: 1,
    status: "AGUARDANDO",
    motivo: "AGUARDANDO_CARRO",
    prioridade: 3,
    criadoEm: "2026-12-03T08:31:00",
  },
  {
    id: "f4",
    passageiroId: "p11",
    destino: "Tubarão",
    uf: "SC",
    tipoDestino: "HOSPITAL",
    hospital: "Hospital Nossa Senhora da Conceição",
    data: DATA_OPERACAO,
    turno: "TARDE",
    assentos: 1,
    observacoes: "Acompanhante para consulta",
    status: "AGUARDANDO",
    motivo: "AGUARDANDO_CARRO",
    prioridade: 4,
    criadoEm: "2026-12-03T09:05:00",
  },
];

export const alertasIniciais: Alerta[] = [
  {
    id: "a1",
    tipo: "LOTACAO_MAXIMA",
    nivel: "ALTA",
    mensagem: "Sprinter DEF5E67 atingiu lotação máxima (14/14)",
    criadoEm: "2026-12-03T07:42:00",
    viagemId: "vi2",
    lido: false,
  },
  {
    id: "a2",
    tipo: "FILA_ESPERA",
    nivel: "INFO",
    mensagem: "3 passageiros cadastrados para o Hospital São José e 1 para Tubarão — aguardando escolha do carro",
    criadoEm: "2026-12-03T08:31:00",
    lido: false,
  },
  {
    id: "a3",
    tipo: "CANCELAMENTO",
    nivel: "INFO",
    mensagem: "Maria S. cancelou reserva em Joinville 13:30",
    criadoEm: "2026-12-03T07:50:00",
    viagemId: "vi3",
    lido: false,
  },
];
