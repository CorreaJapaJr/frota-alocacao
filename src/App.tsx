import { useEffect, useMemo, useState } from "react";
import { AlertsPanel } from "./components/AlertsPanel";
import { AutoAllocationModal } from "./components/AutoAllocationModal";
import { FleetPanel } from "./components/FleetPanel";
import { PassengerModal, type PedidoPassageiro } from "./components/PassengerModal";
import { PassengersDrawer } from "./components/PassengersDrawer";
import { PrintView, type DadosImpressao } from "./components/PrintView";
import { QueuePanel } from "./components/QueuePanel";
import { TripCard } from "./components/TripCard";
import { TripModal, type DadosNovaViagem } from "./components/TripModal";
import { VehiclePickerModal } from "./components/VehiclePickerModal";
import {
  alertasIniciais,
  DATA_OPERACAO,
  filaInicial,
  hospitaisIniciais,
  passageiros as passageirosIniciais,
  reservasIniciais,
  veiculos,
  viagensIniciais,
} from "./data/mockData";
import type { Alerta, FilaItem, Hospital, Passageiro, Reserva, Viagem } from "./types";
import {
  descreverDestino,
  destinoCompativel,
  horarioPadraoDoTurno,
  normalizarTexto,
  planejarAlocacao,
  turnoDoHorario,
  viagemEmConflito,
  type ResultadoPlano,
} from "./utils/alocacao";
import { dataAmanha } from "./utils/datas";

type Toast = { id: number; titulo: string; mensagem: string; tipo: "sucesso" | "aviso" | "erro" };

const agora = () => new Date().toISOString();
const uid = () => Math.random().toString(36).slice(2, 10);

export default function App() {
  const [viagens, setViagens] = useState<Viagem[]>(viagensIniciais);
  const [reservas, setReservas] = useState<Reserva[]>(reservasIniciais);
  const [fila, setFila] = useState<FilaItem[]>(filaInicial);
  const [alertas, setAlertas] = useState<Alerta[]>(alertasIniciais);
  const [passageiros, setPassageiros] = useState<Passageiro[]>(passageirosIniciais);
  const [hospitais, setHospitais] = useState<Hospital[]>(hospitaisIniciais);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [config, setConfig] = useState({ permitirFallbackTurno: false, autoalocarFila: true });

  const [dataFiltro, setDataFiltro] = useState(DATA_OPERACAO);
  const [cidadeFiltro, setCidadeFiltro] = useState("Todas");

  const [modalPassageiro, setModalPassageiro] = useState(false);
  const [pedidoInicial, setPedidoInicial] = useState<Partial<PedidoPassageiro> | undefined>();
  const [viagemPreSelecionada, setViagemPreSelecionada] = useState<Viagem>();

  const [modalViagem, setModalViagem] = useState(false);
  const [preenchimentoViagem, setPreenchimentoViagem] = useState<Partial<DadosNovaViagem>>();
  const [edicaoViagem, setEdicaoViagem] = useState<Viagem>();

  const [drawerViagem, setDrawerViagem] = useState<Viagem>();
  const [grupoParaAlocar, setGrupoParaAlocar] = useState<FilaItem[] | null>(null);
  const [previewAuto, setPreviewAuto] = useState<{ resultado: ResultadoPlano } | null>(null);
  const [impressao, setImpressao] = useState<DadosImpressao | null>(null);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = window.setTimeout(() => setToasts((t) => t.slice(1)), 6000);
    return () => window.clearTimeout(timer);
  }, [toasts]);

  useEffect(() => {
    if (!impressao) return;
    const timer = window.setTimeout(() => window.print(), 80);
    return () => window.clearTimeout(timer);
  }, [impressao]);

  function imprimirViagens(
    lista: Viagem[],
    titulo: string,
    data: string,
    cidade = cidadeFiltro,
  ) {
    if (lista.length === 0) {
      notificar(
        "Nada para imprimir",
        "Não há viagens para os filtros selecionados.",
        "aviso",
      );
      return;
    }
    setImpressao({ titulo, viagens: lista, data, cidade });
  }

  function notificar(titulo: string, mensagem: string, tipo: Toast["tipo"] = "sucesso") {
    setToasts((t) => [...t, { id: Date.now() + Math.random(), titulo, mensagem, tipo }]);
    setAlertas((a) => [
      {
        id: uid(),
        tipo: tipo === "erro" ? "INFO" : "ALOCACAO_REALIZADA",
        nivel: tipo === "erro" ? "ALTA" : "INFO",
        mensagem: `${titulo}: ${mensagem}`,
        criadoEm: agora(),
        lido: false,
      },
      ...a,
    ]);
  }

  function registrarAlerta(alerta: Omit<Alerta, "id" | "criadoEm" | "lido">) {
    setAlertas((a) => [{ ...alerta, id: uid(), criadoEm: agora(), lido: false }, ...a]);
  }

  /** Garante que o hospital informado exista no catálogo da cidade. */
  function garantirHospital(nome: string, cidade: string, uf: string) {
    const limpo = nome.trim();
    if (!limpo) return;
    setHospitais((lista) => {
      const existe = lista.some(
        (h) =>
          normalizarTexto(h.nome) === normalizarTexto(limpo) &&
          normalizarTexto(h.cidade) === normalizarTexto(cidade),
      );
      if (existe) return lista;
      return [...lista, { id: uid(), nome: limpo, cidade: cidade.trim(), uf: uf || "SC" }];
    });
  }

  /**
   * Aplica um plano de alocação já calculado: grava reservas, atualiza viagens
   * (inclusive as criadas no plano) e marca os itens da lista como alocados.
   */
  function aplicarPlano(resultado: ResultadoPlano) {
    if (resultado.passos.length === 0) {
      if (resultado.falhas.length > 0) {
        notificar(
          "Nenhum passageiro alocado",
          resultado.falhas[0].motivo,
          "aviso",
        );
      }
      return;
    }

    const reservasPorItem = new Map<string, Reserva>();
    const novasReservas = resultado.passos.map((passo) => {
      const reserva: Reserva = {
        id: uid(),
        viagemId: passo.viagem.id,
        passageiroId: passo.item.passageiroId,
        assentos: passo.item.assentos,
        origem: "AUTOMATICA",
        confirmadaEm: agora(),
      };
      reservasPorItem.set(passo.item.id, reserva);
      return reserva;
    });

    setViagens(resultado.viagens);
    setReservas((atuais) => [...atuais, ...novasReservas]);
    setFila((atuais) =>
      atuais.map((item) => {
        const reserva = reservasPorItem.get(item.id);
        return reserva
          ? { ...item, status: "ALOCADO", reservaId: reserva.id, alocadoEm: agora() }
          : item;
      }),
    );

    resultado.passos.forEach((passo) => {
      const nome = passageiros.find((p) => p.id === passo.item.passageiroId)?.nome ?? "Passageiro";
      registrarAlerta({
        tipo: "FILA_ALOCADA",
        nivel: "INFO",
        mensagem: `${nome} alocado em ${passo.veiculo.modelo} ${passo.veiculo.placa} · ${descreverDestino(
          {
            destino: passo.viagem.destino,
            uf: passo.viagem.uf,
            tipoDestino: passo.viagem.tipoDestino,
            hospital: passo.viagem.hospital,
          },
        )} ${passo.viagem.horario}`,
        viagemId: passo.viagem.id,
      });
      if (passo.lotou) {
        registrarAlerta({
          tipo: "LOTACAO_MAXIMA",
          nivel: "ALTA",
          mensagem: `${passo.veiculo.modelo} ${passo.veiculo.placa} LOTADO: ${passo.ocupadas}/${passo.viagem.capacidadeMaxima} vagas`,
          viagemId: passo.viagem.id,
        });
      }
    });

    const novas = resultado.passos.filter((p) => p.criada).length;
    const semAlocar = resultado.falhas.length;
    notificar(
      "Alocação confirmada",
      `${resultado.passos.length} passageiro(s) alocado(s)${
        novas ? ` · ${novas} nova(s) viagem(ns)` : ""
      }${semAlocar ? ` · ${semAlocar} sem vaga` : ""}`,
    );
  }

  function abrirPreviewAutomatico(itens: FilaItem[]) {
    if (itens.length === 0) return;
    const dataInvalida = itens.find((i) => i.data < dataAmanha());
    if (dataInvalida) {
      notificar(
        "Data inválida",
        "As viagens são sempre para o dia seguinte. Escolha amanhã ou uma data futura.",
        "erro",
      );
      return;
    }
    const resultado = planejarAlocacao(itens, viagens, reservas, veiculos, {
      permitirFallbackTurno: config.permitirFallbackTurno,
      criarViagens: true,
    });
    setPreviewAuto({ resultado });
  }

  function confirmarPreviewAuto() {
    if (!previewAuto) return;
    aplicarPlano(previewAuto.resultado);
    setPreviewAuto(null);
  }

  /**
   * Reprocessa a fila técnica (itens que não são da lista manual) usando
   * apenas viagens já existentes.
   */
  function processarFila(viagensBase: Viagem[], reservasBase: Reserva[]) {
    if (!config.autoalocarFila) return;
    const itens = [...fila]
      .filter((i) => i.status === "AGUARDANDO" && i.motivo !== "AGUARDANDO_CARRO")
      .sort((a, b) => a.prioridade - b.prioridade || a.criadoEm.localeCompare(b.criadoEm));
    if (itens.length === 0) return;
    const resultado = planejarAlocacao(itens, viagensBase, reservasBase, veiculos, {
      permitirFallbackTurno: config.permitirFallbackTurno,
      criarViagens: false,
    });
    aplicarPlano(resultado);
  }

  /**
   * Aloca um grupo de passageiros da lista em um carro escolhido manualmente.
   * Se o carro ainda não tiver viagem para o destino/hospital/horário, a
   * viagem é criada.
   */
  function alocarGrupoNoVeiculo(grupo: FilaItem[], veiculoId: string) {
    if (grupo.length === 0) return;
    const primeiro = grupo[0];
    const veiculo = veiculos.find((v) => v.id === veiculoId);
    if (!veiculo) return;

    if (primeiro.data < dataAmanha()) {
      notificar(
        "Data inválida",
        "As viagens são sempre para o dia seguinte. Escolha amanhã ou uma data futura.",
        "erro",
      );
      return;
    }

    if (grupo.some((item) => !destinoCompativel(primeiro, item))) {
      notificar(
        "Grupo incompatível",
        "Selecione passageiros do mesmo destino, tipo e hospital.",
        "erro",
      );
      return;
    }

    const passageirosDuplicados = [
      ...new Set(
        grupo
          .map((item) => item.passageiroId)
          .filter(
            (passageiroId, indice, lista) =>
              lista.indexOf(passageiroId) !== indice,
          ),
      ),
    ];
    if (passageirosDuplicados.length > 0) {
      const nomesDuplicados = passageirosDuplicados
        .map(
          (id) =>
            passageiros.find((p) => p.id === id)?.nome ?? "Passageiro",
        )
        .join(", ");
      notificar(
        "Passageiro repetido",
        `Remova a duplicidade antes de alocar: ${nomesDuplicados}.`,
        "erro",
      );
      return;
    }

    const conflitos = grupo
      .map((item) => ({
        item,
        viagem: viagemEmConflito(
          item.passageiroId,
          item.data,
          item.horario,
          item.turno,
          viagens,
          reservas,
        ),
      }))
      .filter((c) => Boolean(c.viagem));
    if (conflitos.length > 0) {
      const detalhes = conflitos
        .map((c) => {
          const nome = passageiros.find((p) => p.id === c.item.passageiroId)?.nome ?? "Passageiro";
          return `${nome} (${c.viagem?.destino} ${c.viagem?.horario})`;
        })
        .join(", ");
      notificar(
        "Conflito de horário",
        `Passageiro(s) já alocado(s) em outra viagem no mesmo período: ${detalhes}.`,
        "erro",
      );
      return;
    }

    const data = primeiro.data;
    const horario = primeiro.horario ?? horarioPadraoDoTurno(primeiro.turno);

    const compativel = viagens.find(
      (v) =>
        v.veiculoId === veiculoId &&
        v.data === data &&
        destinoCompativel(primeiro, v) &&
        ["ABERTA", "LOTADA"].includes(v.status) &&
        (primeiro.horario
          ? v.horario === primeiro.horario
          : primeiro.turno
            ? v.turno === primeiro.turno
            : true),
    );

    const conflito =
      !compativel &&
      viagens.find(
        (v) =>
          v.veiculoId === veiculoId &&
          v.data === data &&
          v.horario === horario &&
          v.status !== "CANCELADA",
      );
    if (conflito) {
      notificar(
        "Conflito de agenda",
        `${veiculo.modelo} ${veiculo.placa} já está em outra viagem às ${conflito.horario}.`,
        "erro",
      );
      return;
    }

    const totalAssentos = grupo.reduce((soma, item) => soma + item.assentos, 0);
    const viagem: Viagem =
      compativel ?? {
        id: uid(),
        veiculoId,
        destino: primeiro.destino,
        uf: primeiro.uf || "SC",
        tipoDestino: primeiro.tipoDestino ?? "OUTRO",
        hospital: primeiro.hospital,
        enderecoDestino: primeiro.enderecoDestino,
        data,
        horario,
        turno: turnoDoHorario(horario),
        status: "ABERTA",
        capacidadeMaxima: veiculo.capacidade,
        vagasOcupadas: 0,
      };

    const disponiveis = viagem.capacidadeMaxima - viagem.vagasOcupadas;
    if (disponiveis < totalAssentos) {
      notificar(
        "Sem vagas suficientes",
        `${veiculo.modelo} ${veiculo.placa} tem apenas ${disponiveis} vaga(s) para ${totalAssentos} assento(s).`,
        "erro",
      );
      return;
    }

    let viagensAtuais = compativel ? viagens : [...viagens, viagem];
    let reservasAtuais = reservas;
    let ocupadas = viagem.vagasOcupadas;
    const alocados: FilaItem[] = [];
    const reservasCriadas: Reserva[] = [];

    for (const item of grupo) {
      if (ocupadas + item.assentos > viagem.capacidadeMaxima) break;
      const novaReserva: Reserva = {
        id: uid(),
        viagemId: viagem.id,
        passageiroId: item.passageiroId,
        assentos: item.assentos,
        origem: "MANUAL",
        confirmadaEm: agora(),
      };
      reservasAtuais = [...reservasAtuais, novaReserva];
      reservasCriadas.push(novaReserva);
      ocupadas += item.assentos;
      alocados.push(item);
    }

    const lotou = ocupadas === viagem.capacidadeMaxima;
    viagensAtuais = viagensAtuais.map((v) =>
      v.id === viagem.id
        ? {
            ...v,
            vagasOcupadas: ocupadas,
            status: lotou ? "LOTADA" : "ABERTA",
            observacoes: lotou
              ? `Lotação atingida às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
              : v.observacoes,
          }
        : v,
    );

    setViagens(viagensAtuais);
    setReservas(reservasAtuais);
    setFila(
      fila.map((item) => {
        const indice = alocados.findIndex((a) => a.id === item.id);
        return indice >= 0
          ? {
              ...item,
              status: "ALOCADO",
              reservaId: reservasCriadas[indice]?.id,
              alocadoEm: agora(),
            }
          : item;
      }),
    );
    registrarAlerta({
      tipo: "FILA_ALOCADA",
      nivel: "INFO",
      mensagem: `${alocados.length} passageiro(s) alocado(s) manualmente em ${veiculo.modelo} ${veiculo.placa} · ${descreverDestino({
        destino: viagem.destino,
        uf: viagem.uf,
        tipoDestino: viagem.tipoDestino,
        hospital: viagem.hospital,
      })} ${viagem.horario}`,
      viagemId: viagem.id,
    });
    notificar(
      "Passageiros alocados no carro",
      `${veiculo.modelo} ${veiculo.placa} · ${viagem.destino}${viagem.hospital ? ` · ${viagem.hospital}` : ""} · ${viagem.horario} · ${ocupadas}/${viagem.capacidadeMaxima} assentos`,
    );
    if (lotou) {
      registrarAlerta({
        tipo: "LOTACAO_MAXIMA",
        nivel: "ALTA",
        mensagem: `${veiculo.modelo} ${veiculo.placa} LOTADO: ${ocupadas}/${viagem.capacidadeMaxima} vagas`,
        viagemId: viagem.id,
      });
      notificar(
        "Atenção: lotação máxima",
        `${veiculo.modelo} ${veiculo.placa} atingiu ${ocupadas}/${viagem.capacidadeMaxima}`,
        "aviso",
      );
    }
    setGrupoParaAlocar(null);
  }

  function confirmarPassageiro(pedido: PedidoPassageiro, manterAberto = false) {
    if (pedido.data < dataAmanha()) {
      notificar(
        "Data inválida",
        "As viagens são sempre para o dia seguinte. Escolha amanhã ou uma data futura.",
        "erro",
      );
      return;
    }

    const hospital =
      pedido.tipoDestino === "HOSPITAL" ? pedido.hospital.trim() : "";
    if (pedido.tipoDestino === "HOSPITAL" && !hospital) {
      notificar("Hospital obrigatório", "Informe o hospital de destino.", "erro");
      return;
    }
    if (hospital) garantirHospital(hospital, pedido.destino, pedido.destinoUf);

    let passageiro: Passageiro;
    if (pedido.passageiroId === "__novo") {
      passageiro = {
        id: uid(),
        nome: pedido.nomeNovo.trim(),
        documento: pedido.documentoNovo.trim(),
        telefone: pedido.telefoneNovo.trim(),
        cidadeOrigem: pedido.cidadeOrigem.trim() || undefined,
        acompanhante: pedido.acompanhante,
      };
      setPassageiros((p) => [...p, passageiro]);
    } else {
      const encontrado = passageiros.find((p) => p.id === pedido.passageiroId);
      if (!encontrado) return;
      passageiro = encontrado;
    }

    const item: FilaItem = {
      id: uid(),
      passageiroId: passageiro.id,
      destino: pedido.destino.trim(),
      uf: (pedido.destinoUf || "SC").toUpperCase(),
      tipoDestino: pedido.tipoDestino,
      hospital: hospital || undefined,
      enderecoDestino: pedido.enderecoDestino.trim() || undefined,
      data: pedido.data,
      horario: pedido.horario || undefined,
      turno: pedido.turno || undefined,
      assentos: pedido.assentos,
      observacoes: pedido.observacoes.trim() || undefined,
      status: "AGUARDANDO",
      motivo: "AGUARDANDO_CARRO",
      prioridade: fila.filter((f) => f.status === "AGUARDANDO").length + 1,
      criadoEm: agora(),
    };

    setFila((f) => [...f, item]);
    registrarAlerta({
      tipo: "FILA_ESPERA",
      nivel: "INFO",
      mensagem: `${passageiro.nome} aguardando escolha do carro para ${descreverDestino(item)}`,
    });

    if (pedido.modo === "AUTOMATICO") {
      setModalPassageiro(false);
      abrirPreviewAutomatico([item]);
      return;
    }

    notificar(
      "Passageiro adicionado à lista",
      `${passageiro.nome} · ${descreverDestino(item)} · escolha o carro quando quiser`,
    );
    if (manterAberto) {
      setPedidoInicial({
        ...pedido,
        passageiroId: "__novo",
        nomeNovo: "",
        documentoNovo: "",
        telefoneNovo: "",
        observacoes: "",
        acompanhante: false,
        hospitalNovo: "",
        modo: "MANUAL",
      });
    } else {
      setModalPassageiro(false);
    }
  }

  function abrirModalPassageiro(viagem?: Viagem, pedido?: Partial<PedidoPassageiro>) {
    setViagemPreSelecionada(viagem);
    setPedidoInicial({
      ...pedido,
      modo: pedido?.modo ?? "AUTOMATICO",
    });
    setModalPassageiro(true);
  }

  function salvarViagem(dados: DadosNovaViagem) {
    if (dados.data < dataAmanha()) {
      notificar(
        "Data inválida",
        "As viagens são sempre para o dia seguinte. Escolha amanhã ou uma data futura.",
        "erro",
      );
      return;
    }
    if (dados.tipoDestino === "HOSPITAL" && !dados.hospital.trim()) {
      notificar("Hospital obrigatório", "Informe o hospital de destino da viagem.", "erro");
      return;
    }
    if (dados.hospital.trim()) {
      garantirHospital(dados.hospital, dados.destino, dados.uf);
    }

    if (edicaoViagem) {
      const veiculo = veiculos.find((v) => v.id === dados.veiculoId)!;
      if (edicaoViagem.vagasOcupadas > veiculo.capacidade) {
        notificar(
          "Capacidade insuficiente",
          `A viagem já possui ${edicaoViagem.vagasOcupadas} assentos ocupados; o veículo escolhido comporta ${veiculo.capacidade}.`,
          "erro",
        );
        return;
      }
      const mudouDestino =
        normalizarTexto(dados.destino) !== normalizarTexto(edicaoViagem.destino) ||
        normalizarTexto(dados.hospital) !== normalizarTexto(edicaoViagem.hospital) ||
        (dados.tipoDestino ?? "OUTRO") !== (edicaoViagem.tipoDestino ?? "OUTRO");
      if (mudouDestino && edicaoViagem.vagasOcupadas > 0) {
        notificar(
          "Destino com passageiros",
          "Não é possível trocar cidade/hospital de uma viagem que já possui passageiros. Cancele as reservas ou crie outra viagem.",
          "erro",
        );
        return;
      }
      const novaViagem: Viagem = {
        ...edicaoViagem,
        destino: dados.destino.trim(),
        uf: (dados.uf || "SC").toUpperCase(),
        tipoDestino: dados.tipoDestino,
        hospital: dados.tipoDestino === "HOSPITAL" ? dados.hospital.trim() : undefined,
        enderecoDestino: dados.enderecoDestino.trim() || undefined,
        data: dados.data,
        horario: dados.horario,
        turno: turnoDoHorario(dados.horario),
        veiculoId: dados.veiculoId,
        capacidadeMaxima: veiculo.capacidade,
        observacoes: dados.observacoes,
        status: edicaoViagem.vagasOcupadas >= veiculo.capacidade ? "LOTADA" : "ABERTA",
      };
      setViagens((vs) => vs.map((v) => (v.id === edicaoViagem.id ? novaViagem : v)));
      notificar("Viagem atualizada", `${novaViagem.destino} · ${novaViagem.horario}`);
    } else {
      const veiculo = veiculos.find((v) => v.id === dados.veiculoId)!;
      const novaViagem: Viagem = {
        id: uid(),
        veiculoId: dados.veiculoId,
        destino: dados.destino.trim(),
        uf: (dados.uf || "SC").toUpperCase(),
        tipoDestino: dados.tipoDestino,
        hospital: dados.tipoDestino === "HOSPITAL" ? dados.hospital.trim() : undefined,
        enderecoDestino: dados.enderecoDestino.trim() || undefined,
        data: dados.data,
        horario: dados.horario,
        turno: turnoDoHorario(dados.horario),
        status: "ABERTA",
        capacidadeMaxima: veiculo.capacidade,
        vagasOcupadas: 0,
        observacoes: dados.observacoes,
      };
      const novasViagens = [...viagens, novaViagem];
      setViagens(novasViagens);
      notificar("Viagem criada", `${novaViagem.destino} · ${novaViagem.horario} · ${veiculo.modelo}`);
      processarFila(novasViagens, reservas);
    }
    setModalViagem(false);
    setEdicaoViagem(undefined);
    setPreenchimentoViagem(undefined);
  }

  function cancelarReserva(reserva: Reserva) {
    const viagem = viagens.find((v) => v.id === reserva.viagemId);
    if (!viagem) return;
    const ocupadas = Math.max(0, viagem.vagasOcupadas - reserva.assentos);
    const novasReservas = reservas.map((r) =>
      r.id === reserva.id
        ? { ...r, canceladaEm: agora(), motivoCancelamento: "Cancelamento pelo operador" }
        : r,
    );
    const reaberta: Viagem = {
      ...viagem,
      vagasOcupadas: ocupadas,
      status: viagem.status === "LOTADA" ? "ABERTA" : viagem.status,
    };
    const novasViagens = viagens.map((v) => (v.id === viagem.id ? reaberta : v));
    setReservas(novasReservas);
    setViagens(novasViagens);
    registrarAlerta({
      tipo: "CANCELAMENTO",
      nivel: "INFO",
      mensagem: `Reserva cancelada em ${viagem.destino} ${viagem.horario}; ${viagem.capacidadeMaxima - ocupadas} vaga(s) disponível(is)`,
      viagemId: viagem.id,
    });
    notificar("Reserva cancelada", `Vaga liberada em ${viagem.destino} ${viagem.horario}`);
    processarFila(novasViagens, novasReservas);
  }

  function mudarStatus(viagem: Viagem) {
    if (viagem.status === "ABERTA" || viagem.status === "LOTADA") {
      setViagens((vs) => vs.map((v) => (v.id === viagem.id ? { ...v, status: "EM_TRANSITO" } : v)));
      notificar("Viagem em trânsito", `${viagem.destino} · ${viagem.horario}`);
    } else if (viagem.status === "EM_TRANSITO") {
      setViagens((vs) => vs.map((v) => (v.id === viagem.id ? { ...v, status: "CONCLUIDA" } : v)));
      notificar("Viagem concluída", `${viagem.destino} · ${viagem.horario}`);
    }
  }

  function remanejar(viagem: Viagem) {
    const possiveis = viagens.filter(
      (v) =>
        v.id !== viagem.id &&
        v.destino === viagem.destino &&
        (v.tipoDestino ?? "OUTRO") === (viagem.tipoDestino ?? "OUTRO") &&
        normalizarTexto(v.hospital) === normalizarTexto(viagem.hospital) &&
        v.data === viagem.data &&
        ["ABERTA", "LOTADA"].includes(v.status) &&
        v.capacidadeMaxima - v.vagasOcupadas > 0,
    );
    if (possiveis.length === 0) {
      notificar("Remanejamento indisponível", "Não há viagem compatível com vagas para este destino/data/hospital.", "erro");
      return;
    }
    const destino = possiveis.sort((a, b) => b.capacidadeMaxima - a.capacidadeMaxima)[0];
    const selecionadas = reservas.filter(
      (r) => r.viagemId === viagem.id && !r.canceladaEm && r.motivoCancelamento !== "REMANEJADA",
    );
    const totalAssentos = selecionadas.reduce((s, r) => s + r.assentos, 0);
    if (totalAssentos === 0 || totalAssentos > destino.capacidadeMaxima - destino.vagasOcupadas) {
      notificar("Remanejamento indisponível", "A viagem destino não comporta o grupo selecionado.", "erro");
      return;
    }

    const ocupadasOrigem = viagem.vagasOcupadas - totalAssentos;
    const ocupadasDestino = destino.vagasOcupadas + totalAssentos;
    const novasReservas = [
      ...reservas.map((r) =>
        selecionadas.some((s) => s.id === r.id)
          ? { ...r, motivoCancelamento: "REMANEJADA", canceladaEm: agora() }
          : r,
      ),
      ...selecionadas.map((r) => ({
        ...r,
        id: uid(),
        viagemId: destino.id,
        origem: "REMANEJAMENTO" as const,
        confirmadaEm: agora(),
        canceladaEm: undefined,
        motivoCancelamento: undefined,
      })),
    ];
    const novasViagens: Viagem[] = viagens.map((v): Viagem => {
      if (v.id === viagem.id) {
        return {
          ...v,
          vagasOcupadas: ocupadasOrigem,
          status: v.status === "LOTADA" && ocupadasOrigem < v.capacidadeMaxima ? "ABERTA" : v.status,
        };
      }
      if (v.id === destino.id) {
        return {
          ...v,
          vagasOcupadas: ocupadasDestino,
          status: ocupadasDestino === v.capacidadeMaxima ? "LOTADA" : "ABERTA",
        };
      }
      return v;
    });
    setReservas(novasReservas);
    setViagens(novasViagens);
    registrarAlerta({
      tipo: "REMANEJAMENTO",
      nivel: "INFO",
      mensagem: `${selecionadas.length} reserva(s) remanejadas de ${viagem.destino} ${viagem.horario} para ${destino.destino} ${destino.horario}`,
      viagemId: destino.id,
    });
    notificar("Remanejamento concluído", `${selecionadas.length} reserva(s) movidas para ${destino.destino} ${destino.horario}`);
    if (ocupadasOrigem < viagem.capacidadeMaxima) processarFila(novasViagens, novasReservas);
  }

  const cidades = useMemo(() => {
    const conjunto = new Set<string>();
    viagens.forEach((v) => conjunto.add(v.destino));
    fila.filter((i) => i.status === "AGUARDANDO").forEach((i) => conjunto.add(i.destino));
    return [
      "Todas",
      ...Array.from(conjunto).sort((a, b) => a.localeCompare(b)),
    ];
  }, [viagens, fila]);

  const viagensFiltradas = viagens.filter(
    (v) => (cidadeFiltro === "Todas" || v.destino === cidadeFiltro) && v.data === dataFiltro,
  );
  const filaFiltrada = fila.filter(
    (i) =>
      (cidadeFiltro === "Todas" || i.destino === cidadeFiltro) &&
      i.data === dataFiltro &&
      i.status === "AGUARDANDO",
  );
  const resumo = {
    total: viagensFiltradas.length,
    abertas: viagensFiltradas.filter((v) => v.status === "ABERTA").length,
    lotadas: viagensFiltradas.filter((v) => v.status === "LOTADA").length,
    transito: viagensFiltradas.filter((v) => v.status === "EM_TRANSITO").length,
    fila: filaFiltrada.length,
  };
  const naoLidas = alertas.filter((a) => !a.lido).length;
  const ehAmanha = dataFiltro === dataAmanha();

  function abrirViagemPorId(id: string) {
    const viagem = viagens.find((v) => v.id === id);
    if (viagem) {
      setDataFiltro(viagem.data);
      setCidadeFiltro(viagem.destino);
      window.setTimeout(() => {
        document.getElementById(`viagem-${viagem.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 80);
    }
  }

  return (
    <>
      <div className="app">
      <header className="cabecalho">
        <div className="cabecalho__titulo">
          <span className="logo" aria-hidden="true">🚍</span>
          <div>
            <h1>Gestão de Viagens - SC</h1>
            <p>Planejamento do dia seguinte · passageiros, escolha de carro e frota</p>
          </div>
        </div>
        <div className="cabecalho__filtros">
          <label>
            <span>Data da viagem</span>
            <input
              type="date"
              min={dataAmanha()}
              value={dataFiltro}
              onChange={(e) => {
                if (e.target.value >= dataAmanha()) setDataFiltro(e.target.value);
              }}
            />
          </label>
          <label>
            <span>Cidade</span>
            <select value={cidadeFiltro} onChange={(e) => setCidadeFiltro(e.target.value)}>
              {cidades.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <div className="cabecalho__acoes">
          <button className="btn btn--ghost" onClick={() => { setViagens([...viagens]); notificar("Painel atualizado", "Dados recarregados.", "sucesso"); }}>
            ↻ Atualizar
          </button>
          <button className="btn btn--ghost" onClick={() => setModalViagem(true)}>+ Nova viagem</button>
          <button
            className="btn btn--ghost"
            onClick={() =>
              imprimirViagens(
                viagensFiltradas,
                ehAmanha ? "Relação de viagens de amanhã" : "Relação de viagens",
                dataFiltro,
              )
            }
            disabled={viagensFiltradas.length === 0}
            title="Imprimir as viagens do filtro atual"
            aria-label="Imprimir viagens do filtro atual"
          >
            🖨 Imprimir
          </button>
          <button
            className="btn btn--primary"
            onClick={() => abrirModalPassageiro()}
            title="Cadastrar passageiro"
            aria-label="Cadastrar passageiro"
          >
            + Passageiro
          </button>
          <button
            className="btn btn--sino"
            onClick={() => setAlertas((a) => a.map((x) => ({ ...x, lido: true })))}
            title={`${naoLidas} alerta(s) não lido(s)`}
          >
            🔔 <span>{naoLidas}</span>
          </button>
        </div>
      </header>

      <section className="resumo" aria-label={ehAmanha ? "Resumo de amanhã" : "Resumo da data"}>
        <div className="resumo__item"><strong>{resumo.total}</strong><span>Viagens</span></div>
        <div className="resumo__item resumo__item--verde"><strong>{resumo.abertas}</strong><span>Abertas</span></div>
        <div className="resumo__item resumo__item--vermelho"><strong>{resumo.lotadas}</strong><span>Lotadas</span></div>
        <div className="resumo__item resumo__item--azul"><strong>{resumo.transito}</strong><span>Em trânsito</span></div>
        <div className="resumo__item resumo__item--amarelo"><strong>{resumo.fila}</strong><span>Aguardando carro</span></div>
        <div className="resumo__config">
          <label>
            <input
              type="checkbox"
              checked={config.permitirFallbackTurno}
              onChange={(e) => setConfig({ ...config, permitirFallbackTurno: e.target.checked })}
            />
            Permitir horário → turno
          </label>
          <label>
            <input
              type="checkbox"
              checked={config.autoalocarFila}
              onChange={(e) => setConfig({ ...config, autoalocarFila: e.target.checked })}
            />
            Autoalocar fila
          </label>
        </div>
      </section>

      <FleetPanel
        veiculos={veiculos}
        viagens={viagens}
        data={dataFiltro}
        titulo={ehAmanha ? "Frota de amanhã" : "Frota da data"}
        onVerPassageiros={setDrawerViagem}
        onEditar={(v) => {
          setEdicaoViagem(v);
          setPreenchimentoViagem(undefined);
          setModalViagem(true);
        }}
        onRemanejar={remanejar}
        onImprimir={(v) =>
          imprimirViagens(
            [v],
            `Viagem · ${v.destino}/${v.uf} · ${v.horario}`,
            v.data,
            v.destino,
          )
        }
      />

      <main className="layout">
        <section className="painel painel--viagens">
          <header className="painel__cabecalho">
            <h2>{ehAmanha ? "Viagens de amanhã" : "Viagens da data"}</h2>
            <span className="contador">{viagensFiltradas.length} viagem(s)</span>
          </header>
          <div className="viagens-lista">
            {viagensFiltradas.length === 0 && <p className="vazio">Nenhuma viagem para o filtro selecionado.</p>}
            {viagensFiltradas.map((viagem) => (
              <div key={viagem.id} id={`viagem-${viagem.id}`}>
                <TripCard
                  viagem={viagem}
                  veiculo={veiculos.find((v) => v.id === viagem.veiculoId)!}
                  reservas={reservas}
                  onVerPassageiros={setDrawerViagem}
                  onEditar={(v) => { setEdicaoViagem(v); setPreenchimentoViagem(undefined); setModalViagem(true); }}
                  onMudarStatus={mudarStatus}
                  onAdicionarPassageiro={(v) => abrirModalPassageiro(v)}
                  onRemanejar={remanejar}
                  onImprimir={(v) =>
                    imprimirViagens(
                      [v],
                      `Viagem · ${v.destino}/${v.uf} · ${v.horario}`,
                      v.data,
                      v.destino,
                    )
                  }
                />
              </div>
            ))}
          </div>
        </section>

        <aside className="coluna-direita">
          <QueuePanel
            itens={filaFiltrada}
            passageiros={passageiros}
            onEscolherCarro={setGrupoParaAlocar}
            onAlocarAutomatico={abrirPreviewAutomatico}
          />

          <AlertsPanel
            alertas={alertas}
            onAbrirViagem={abrirViagemPorId}
            onMarcarComoLido={(id) => setAlertas((a) => a.map((x) => (x.id === id ? { ...x, lido: true } : x)))}
            onMarcarTodos={() => setAlertas((a) => a.map((x) => ({ ...x, lido: true })))}
          />
        </aside>
      </main>

      <VehiclePickerModal
        aberto={Boolean(grupoParaAlocar)}
        grupo={grupoParaAlocar ?? []}
        passageiros={passageiros}
        veiculos={veiculos}
        viagens={viagens}
        reservas={reservas}
        onFechar={() => setGrupoParaAlocar(null)}
        onConfirmar={(veiculoId) => {
          if (grupoParaAlocar) alocarGrupoNoVeiculo(grupoParaAlocar, veiculoId);
        }}
      />

      <AutoAllocationModal
        aberto={Boolean(previewAuto)}
        passos={previewAuto?.resultado.passos ?? []}
        falhas={previewAuto?.resultado.falhas ?? []}
        passageiros={passageiros}
        onFechar={() => setPreviewAuto(null)}
        onConfirmar={confirmarPreviewAuto}
      />

      <PassengerModal
        aberto={modalPassageiro}
        passageiros={passageiros}
        hospitais={hospitais}
        viagemPreSelecionada={viagemPreSelecionada}
        pedidoInicial={pedidoInicial}
        onFechar={() => setModalPassageiro(false)}
        onConfirmar={confirmarPassageiro}
      />

      <TripModal
        aberto={modalViagem}
        veiculos={veiculos}
        viagens={viagens}
        hospitais={hospitais}
        preenchimento={preenchimentoViagem}
        edicao={edicaoViagem}
        onFechar={() => { setModalViagem(false); setEdicaoViagem(undefined); setPreenchimentoViagem(undefined); }}
        onConfirmar={salvarViagem}
      />

      {drawerViagem && (
        <PassengersDrawer
          viagem={viagens.find((v) => v.id === drawerViagem.id) ?? drawerViagem}
          veiculo={veiculos.find((v) => v.id === drawerViagem.veiculoId)!}
          reservas={reservas}
          passageiros={passageiros}
          onFechar={() => setDrawerViagem(undefined)}
          onCancelarReserva={cancelarReserva}
        />
      )}

      <div className="toasts" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast--${toast.tipo}`}>
            <strong>{toast.titulo}</strong>
            <span>{toast.mensagem}</span>
            <button onClick={() => setToasts((t) => t.filter((x) => x.id !== toast.id))} aria-label="Fechar aviso">×</button>
          </div>
        ))}
      </div>
      </div>

      <PrintView
        dados={impressao}
        veiculos={veiculos}
        reservas={reservas}
        passageiros={passageiros}
      />
    </>
  );
}
