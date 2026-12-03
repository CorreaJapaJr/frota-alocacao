export type Turno = "MANHA" | "TARDE" | "NOITE";

export type ViagemStatus =
  | "ABERTA"
  | "LOTADA"
  | "EM_TRANSITO"
  | "CONCLUIDA"
  | "CANCELADA";

export type VeiculoTipo = "ONIX" | "SPRINTER";

/** Tipo do destino da viagem. Hospital exige o nome do hospital. */
export type TipoDestino = "HOSPITAL" | "OUTRO";

export interface Veiculo {
  id: string;
  placa: string;
  modelo: string;
  tipo: VeiculoTipo;
  capacidade: number;
  ativo: boolean;
}

/** Catálogo de hospitais reais usados como opção de destino. */
export interface Hospital {
  id: string;
  nome: string;
  cidade: string;
  uf: string;
  endereco?: string;
}

export interface Passageiro {
  id: string;
  nome: string;
  documento: string;
  telefone: string;
  cidadeOrigem?: string;
  acompanhante?: boolean;
}

export interface Reserva {
  id: string;
  viagemId: string;
  passageiroId: string;
  assentos: number;
  origem: "MANUAL" | "AUTOMATICA" | "REMANEJAMENTO" | "FILA_ESPERA";
  confirmadaEm: string;
  canceladaEm?: string;
  motivoCancelamento?: string;
}

export interface Viagem {
  id: string;
  veiculoId: string;
  /** Cidade de destino. */
  destino: string;
  uf: string;
  tipoDestino?: TipoDestino;
  /** Obrigatório quando tipoDestino = HOSPITAL. */
  hospital?: string;
  /** Endereço ou referência do destino/hospital. */
  enderecoDestino?: string;
  data: string;
  horario: string;
  turno: Turno;
  status: ViagemStatus;
  capacidadeMaxima: number;
  vagasOcupadas: number;
  observacoes?: string;
}

export interface FilaItem {
  id: string;
  passageiroId: string;
  /** Cidade de destino. */
  destino: string;
  uf: string;
  tipoDestino?: TipoDestino;
  hospital?: string;
  enderecoDestino?: string;
  data: string;
  horario?: string;
  turno?: Turno;
  assentos: number;
  observacoes?: string;
  status: "AGUARDANDO" | "ALOCADO" | "CANCELADO" | "EXPIRADO";
  motivo: "SEM_VIAGEM" | "LOTACAO" | "HORARIO_INDISPONIVEL" | "AGUARDANDO_CARRO";
  prioridade: number;
  criadoEm: string;
  reservaId?: string;
  alocadoEm?: string;
}

export interface Alerta {
  id: string;
  tipo:
    | "ALOCACAO_REALIZADA"
    | "ALOCACAO_AUTOMATICA"
    | "LOTACAO_MAXIMA"
    | "FILA_ESPERA"
    | "CANCELAMENTO"
    | "REMANEJAMENTO"
    | "FILA_ALOCADA"
    | "INFO";
  nivel: "INFO" | "ALTA";
  mensagem: string;
  criadoEm: string;
  viagemId?: string;
  lido: boolean;
}

export interface AlocacaoResultado {
  tipo: "ALOCADA" | "FILA" | "ERRO";
  mensagem: string;
  detalhes?: string;
}
