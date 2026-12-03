import type {
  FilaItem,
  Reserva,
  Turno,
  Veiculo,
  Viagem,
} from "../types";

export function normalizarTexto(valor?: string) {
  return (valor ?? "").trim().toLowerCase();
}

function minutos(horario: string) {
  const [h, m] = horario.split(":").map(Number);
  return h * 60 + m;
}

export function compativelHorario(
  viagem: Viagem,
  horario?: string,
  turno?: string,
  permitirFallbackTurno = false,
) {
  if (horario && viagem.horario === horario) return true;
  if (horario && !permitirFallbackTurno) return false;
  const turnoDesejado = turno ?? (horario ? turnoDoHorario(horario) : undefined);
  return turnoDesejado ? viagem.turno === turnoDesejado : true;
}

export function ordenarCandidatos(
  candidatos: Viagem[],
  grupo: number,
  horarioDesejado?: string,
) {
  return [...candidatos].sort((a, b) => {
    const sobraA = a.capacidadeMaxima - (a.vagasOcupadas + grupo);
    const sobraB = b.capacidadeMaxima - (b.vagasOcupadas + grupo);
    if (sobraA !== sobraB) return sobraA - sobraB;
    if (a.capacidadeMaxima !== b.capacidadeMaxima) {
      return a.capacidadeMaxima - b.capacidadeMaxima;
    }
    if (a.vagasOcupadas !== b.vagasOcupadas) return b.vagasOcupadas - a.vagasOcupadas;
    if (horarioDesejado) {
      const distA = Math.abs(minutos(a.horario) - minutos(horarioDesejado));
      const distB = Math.abs(minutos(b.horario) - minutos(horarioDesejado));
      if (distA !== distB) return distA - distB;
    }
    return a.id.localeCompare(b.id);
  });
}

/**
 * O hospital faz parte do destino: passageiros só compartilham viagem quando
 * cidade, UF, tipo de destino e hospital são iguais.
 */
export function destinoCompativel(
  item: Pick<FilaItem, "destino" | "uf" | "tipoDestino" | "hospital">,
  viagem: Pick<Viagem, "destino" | "uf" | "tipoDestino" | "hospital">,
) {
  return (
    normalizarTexto(item.destino) === normalizarTexto(viagem.destino) &&
    normalizarTexto(item.uf || "SC") === normalizarTexto(viagem.uf || "SC") &&
    (item.tipoDestino ?? "OUTRO") === (viagem.tipoDestino ?? "OUTRO") &&
    normalizarTexto(item.hospital) === normalizarTexto(viagem.hospital)
  );
}

export function descreverDestino(destino: {
  destino?: string;
  cidade?: string;
  uf?: string;
  tipoDestino?: FilaItem["tipoDestino"];
  hospital?: string;
}) {
  const cidade = destino.cidade ?? destino.destino ?? "";
  const uf = destino.uf || "SC";
  if ((destino.tipoDestino ?? "OUTRO") === "HOSPITAL" && destino.hospital?.trim()) {
    return `${destino.hospital.trim()} · ${cidade}/${uf}`;
  }
  return `${cidade}/${uf}`;
}

function horariosConflitantes(
  viagem: Viagem,
  data: string,
  horario?: string,
  turno?: Turno,
) {
  if (viagem.data !== data) return false;
  if (horario && viagem.horario === horario) return true;
  const turnoDesejado = turno ?? (horario ? turnoDoHorario(horario) : undefined);
  return turnoDesejado ? viagem.turno === turnoDesejado : false;
}

/**
 * Retorna a viagem que conflita com um novo pedido do passageiro.
 * Um passageiro não pode estar em duas viagens na mesma data com o mesmo
 * horário (ou, na ausência de horário exato, no mesmo turno).
 */
export function viagemEmConflito(
  passageiroId: string,
  data: string,
  horario: string | undefined,
  turno: Turno | undefined,
  viagens: Viagem[],
  reservas: Reserva[],
  ignorarViagemId?: string,
) {
  const ativas = reservas.filter(
    (r) =>
      r.passageiroId === passageiroId &&
      !r.canceladaEm &&
      r.motivoCancelamento !== "REMANEJADA",
  );
  for (const reserva of ativas) {
    if (reserva.viagemId === ignorarViagemId) continue;
    const viagem = viagens.find((v) => v.id === reserva.viagemId);
    if (!viagem || viagem.status === "CANCELADA") continue;
    if (horariosConflitantes(viagem, data, horario, turno)) return viagem;
  }
  return undefined;
}

export interface PassoAlocacao {
  item: FilaItem;
  viagem: Viagem;
  veiculo: Veiculo;
  /** true quando a viagem foi criada durante o planejamento. */
  criada: boolean;
  /** Ocupação da viagem depois deste passo. */
  ocupadas: number;
  lotou: boolean;
}

export interface FalhaAlocacao {
  item: FilaItem;
  motivo: string;
}

export interface ResultadoPlano {
  viagens: Viagem[];
  passos: PassoAlocacao[];
  falhas: FalhaAlocacao[];
}

/**
 * Planeja a alocação de uma lista de passageiros. Não altera nenhum estado:
 * devolve as viagens resultantes (incluindo viagens criadas, se permitido),
 * os passos bem-sucedidos e as falhas com o motivo.
 */
export function planejarAlocacao(
  itens: FilaItem[],
  viagensBase: Viagem[],
  reservasBase: Reserva[],
  veiculos: Veiculo[],
  opcoes: { permitirFallbackTurno: boolean; criarViagens: boolean },
): ResultadoPlano {
  let viagensAtuais = [...viagensBase];
  const passos: PassoAlocacao[] = [];
  const falhas: FalhaAlocacao[] = [];
  const planejadoPorPassageiro = new Map<string, Viagem>();

  const ordenados = [...itens].sort(
    (a, b) => a.prioridade - b.prioridade || a.criadoEm.localeCompare(b.criadoEm),
  );

  for (const item of ordenados) {
    const conflito = viagemEmConflito(
      item.passageiroId,
      item.data,
      item.horario,
      item.turno,
      viagensAtuais,
      reservasBase,
    );
    if (conflito) {
      falhas.push({
        item,
        motivo: `Passageiro já está alocado em ${conflito.destino} às ${conflito.horario}`,
      });
      continue;
    }

    const anterior = planejadoPorPassageiro.get(item.passageiroId);
    if (anterior && horariosConflitantes(anterior, item.data, item.horario, item.turno)) {
      falhas.push({
        item,
        motivo: `Passageiro já foi alocado nesta operação (${anterior.destino} ${anterior.horario})`,
      });
      continue;
    }

    const candidatos = viagensAtuais.filter(
      (v) =>
        v.data === item.data &&
        v.status === "ABERTA" &&
        destinoCompativel(item, v) &&
        v.capacidadeMaxima - v.vagasOcupadas >= item.assentos &&
        compativelHorario(v, item.horario, item.turno, opcoes.permitirFallbackTurno),
    );

    let alvo = ordenarCandidatos(candidatos, item.assentos, item.horario)[0];
    let criada = false;

    if (!alvo && opcoes.criarViagens) {
      const horario = item.horario ?? horarioPadraoDoTurno(item.turno);
      const veiculo = veiculos
        .filter(
          (v) =>
            v.ativo &&
            v.capacidade >= item.assentos &&
            !viagensAtuais.some(
              (viagem) =>
                viagem.veiculoId === v.id &&
                viagem.data === item.data &&
                viagem.horario === horario &&
                viagem.status !== "CANCELADA",
            ),
        )
        .sort((a, b) => a.capacidade - b.capacidade || a.id.localeCompare(b.id))[0];

      if (veiculo) {
        alvo = {
          id: `nova-${Math.random().toString(36).slice(2, 10)}`,
          veiculoId: veiculo.id,
          destino: item.destino,
          uf: item.uf || "SC",
          tipoDestino: item.tipoDestino ?? "OUTRO",
          hospital: item.hospital,
          enderecoDestino: item.enderecoDestino,
          data: item.data,
          horario,
          turno: item.turno ?? turnoDoHorario(horario),
          status: "ABERTA",
          capacidadeMaxima: veiculo.capacidade,
          vagasOcupadas: 0,
        };
        viagensAtuais = [...viagensAtuais, alvo];
        criada = true;
      }
    }

    if (!alvo) {
      const existeDestino = viagensAtuais.some(
        (v) =>
          v.data === item.data &&
          v.status !== "CANCELADA" &&
          destinoCompativel(item, v),
      );
      const existeHorario = viagensAtuais.some(
        (v) =>
          v.data === item.data &&
          v.status !== "CANCELADA" &&
          destinoCompativel(item, v) &&
          compativelHorario(v, item.horario, item.turno, opcoes.permitirFallbackTurno),
      );
      const motivo = !existeDestino
        ? `Sem viagem para ${descreverDestino(item)}`
        : !existeHorario
          ? "Sem viagem no horário/turno desejado"
          : "Sem vaga nos veículos compatíveis";
      falhas.push({ item, motivo });
      continue;
    }

    const veiculo = veiculos.find((v) => v.id === alvo!.veiculoId);
    if (!veiculo) {
      falhas.push({ item, motivo: "Veículo da viagem não encontrado" });
      continue;
    }

    const ocupadas = alvo.vagasOcupadas + item.assentos;
    const lotou = ocupadas === alvo.capacidadeMaxima;
    const atualizada: Viagem = {
      ...alvo,
      vagasOcupadas: ocupadas,
      status: lotou ? "LOTADA" : "ABERTA",
      observacoes: lotou
        ? `Lotação atingida às ${new Date().toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
          })}`
        : alvo.observacoes,
    };
    const idAlvo = alvo.id;
    viagensAtuais = viagensAtuais.map((v) => (v.id === idAlvo ? atualizada : v));

    passos.push({
      item,
      viagem: atualizada,
      veiculo,
      criada,
      ocupadas,
      lotou,
    });
    planejadoPorPassageiro.set(item.passageiroId, atualizada);
  }

  return { viagens: viagensAtuais, passos, falhas };
}

/** Mantido para compatibilidade com telas antigas. */
export function buscarViagensCompativeisFila(
  item: FilaItem,
  viagens: Viagem[],
  reservas: Reserva[],
  permitirFallbackTurno: boolean,
) {
  return ordenarCandidatos(
    viagens.filter((v) => {
      const vagas = v.capacidadeMaxima - v.vagasOcupadas;
      return (
        v.data === item.data &&
        v.status === "ABERTA" &&
        vagas >= item.assentos &&
        destinoCompativel(item, v) &&
        compativelHorario(v, item.horario, item.turno, permitirFallbackTurno) &&
        !reservas.some(
          (r) => r.viagemId === v.id && r.passageiroId === item.passageiroId && !r.canceladaEm,
        )
      );
    }),
    item.assentos,
    item.horario,
  );
}

export function descricaoMotivo(motivo: FilaItem["motivo"]) {
  switch (motivo) {
    case "LOTACAO":
      return "Lotação";
    case "SEM_VIAGEM":
      return "Sem viagem";
    case "HORARIO_INDISPONIVEL":
      return "Horário indisponível";
    case "AGUARDANDO_CARRO":
      return "Aguardando escolha do carro";
  }
}

export function horarioPadraoDoTurno(turno?: string) {
  switch (turno) {
    case "MANHA":
      return "08:00";
    case "TARDE":
      return "14:00";
    case "NOITE":
      return "18:00";
    default:
      return "08:00";
  }
}

export function turnoDoHorario(horario: string): Turno {
  const hora = Number(horario.slice(0, 2));
  if (hora < 12) return "MANHA";
  if (hora < 18) return "TARDE";
  return "NOITE";
}
