import { useEffect, useState } from "react";
import type { FilaItem, Passageiro, Reserva, Veiculo, Viagem } from "../types";
import {
  descreverDestino,
  destinoCompativel,
  horarioPadraoDoTurno,
  viagemEmConflito,
} from "../utils/alocacao";
import { OccupationBar } from "./OccupationBar";
import { StatusBadge } from "./StatusBadge";

interface Props {
  aberto: boolean;
  grupo: FilaItem[];
  passageiros: Passageiro[];
  veiculos: Veiculo[];
  viagens: Viagem[];
  reservas: Reserva[];
  onFechar: () => void;
  onConfirmar: (veiculoId: string) => void;
}

export function VehiclePickerModal({
  aberto,
  grupo,
  passageiros,
  veiculos,
  viagens,
  reservas,
  onFechar,
  onConfirmar,
}: Props) {
  const [selecionadoId, setSelecionadoId] = useState("");

  const item = grupo[0];
  const totalAssentos = grupo.reduce((soma, i) => soma + i.assentos, 0);
  const horarioDesejado = item ? item.horario || horarioPadraoDoTurno(item.turno) : "08:00";

  const conflitosPassageiro = grupo
    .map((i) => ({
      item: i,
      viagem: viagemEmConflito(
        i.passageiroId,
        i.data,
        i.horario,
        i.turno,
        viagens,
        reservas,
      ),
    }))
    .filter((c) => Boolean(c.viagem));

  const opcoes = veiculos.map((veiculo) => {
    const compativel = item
      ? viagens.find(
          (v) =>
            v.veiculoId === veiculo.id &&
            v.data === item.data &&
            destinoCompativel(item, v) &&
            ["ABERTA", "LOTADA"].includes(v.status) &&
            (item.horario ? v.horario === item.horario : item.turno ? v.turno === item.turno : true),
        )
      : undefined;
    const conflito =
      !compativel && item
        ? viagens.find(
            (v) =>
              v.veiculoId === veiculo.id &&
              v.data === item.data &&
              v.horario === horarioDesejado &&
              v.status !== "CANCELADA",
          )
        : undefined;
    const viagemExistente = compativel ?? conflito;
    const capacidade = viagemExistente ? viagemExistente.capacidadeMaxima : veiculo.capacidade;
    const ocupadas = viagemExistente ? viagemExistente.vagasOcupadas : 0;
    const vagas = capacidade - ocupadas;
    const bloqueio = conflito
      ? `Já tem viagem às ${conflito.horario}`
      : vagas < totalAssentos
        ? `Só ${vagas} vaga(s) livre(s)`
        : "";
    return {
      veiculo,
      compativel,
      conflito,
      viagemExistente,
      vagas,
      capacidade,
      ocupadas,
      bloqueio,
      horario: viagemExistente?.horario ?? horarioDesejado,
    };
  });

  useEffect(() => {
    if (!aberto) return;
    const primeira = opcoes.find((o) => !o.bloqueio);
    setSelecionadoId(primeira?.veiculo.id ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto]);

  if (!aberto || !item) return null;

  const selecionado = opcoes.find((o) => o.veiculo.id === selecionadoId);
  const nomes = grupo
    .map((i) => passageiros.find((p) => p.id === i.passageiroId)?.nome ?? "Passageiro")
    .join(", ");

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Escolher carro">
      <div className="modal modal--veiculos">
        <header className="modal__cabecalho">
          <div>
            <h2>Escolher carro</h2>
            <p>
              {descreverDestino(item)} ·{" "}
              {new Date(`${item.data}T12:00:00`).toLocaleDateString("pt-BR")} ·{" "}
              {item.horario ?? (item.turno ? `turno ${item.turno.toLowerCase()}` : "horário flexível")} ·{" "}
              {totalAssentos} assento(s)
            </p>
          </div>
          <button className="icon-btn" onClick={onFechar} aria-label="Fechar">×</button>
        </header>

        <div className="modal__corpo">
          <div className="grupo-resumo">
            <span className="grupo-resumo__rotulo">Passageiros ({grupo.length})</span>
            <p>{nomes}</p>
            {item.hospital && <p className="grupo-resumo__hospital">🏥 {item.hospital}</p>}
            {item.enderecoDestino && (
              <p className="grupo-resumo__hospital">📍 {item.enderecoDestino}</p>
            )}
          </div>

          {conflitosPassageiro.length > 0 && (
            <p className="erro-inline" role="alert">
              ⚠ Conflito de horário:{" "}
              {conflitosPassageiro
                .map((c) => {
                  const nome = passageiros.find((p) => p.id === c.item.passageiroId)?.nome ?? "Passageiro";
                  return `${nome} já está em ${c.viagem?.destino} às ${c.viagem?.horario}`;
                })
                .join("; ")}
              . Remaneje ou cancele a outra viagem antes de alocar.
            </p>
          )}

          <div className="veiculo-opcoes">
            {opcoes.map(({ veiculo, compativel, conflito, viagemExistente, vagas, capacidade, ocupadas, bloqueio, horario }) => {
              const ativo = selecionadoId === veiculo.id;
              return (
                <button
                  type="button"
                  key={veiculo.id}
                  className={`veiculo-opcao ${ativo ? "veiculo-opcao--ativa" : ""} ${bloqueio ? "veiculo-opcao--bloqueada" : ""}`}
                  onClick={() => setSelecionadoId(veiculo.id)}
                  disabled={Boolean(bloqueio)}
                  aria-pressed={ativo}
                >
                  <div className="veiculo-opcao__topo">
                    <span className={`chip chip--${veiculo.tipo.toLowerCase()}`}>{veiculo.tipo}</span>
                    <span className="placa">{veiculo.placa}</span>
                    {viagemExistente ? (
                      <StatusBadge status={viagemExistente.status} />
                    ) : (
                      <span className="badge badge--livre">LIVRE</span>
                    )}
                  </div>
                  <strong className="veiculo-opcao__modelo">{veiculo.modelo}</strong>
                  <span className="veiculo-opcao__destino">
                    {compativel
                      ? `${descreverDestino({
                          destino: compativel.destino,
                          uf: compativel.uf,
                          tipoDestino: compativel.tipoDestino,
                          hospital: compativel.hospital,
                        })} · ${compativel.horario}`
                      : conflito
                        ? `${conflito.destino} · ${conflito.horario} (${conflito.status === "EM_TRANSITO" ? "em trânsito" : conflito.status.toLowerCase()})`
                        : `Criar viagem para ${descreverDestino(item)} às ${horario}`}
                  </span>
                  <OccupationBar ocupadas={ocupadas} capacidade={capacidade} />
                  <span className="veiculo-opcao__capacidade">
                    Total {capacidade} · ocupada {ocupadas} · restante {vagas}
                  </span>
                  <span className={`veiculo-opcao__vagas ${vagas < totalAssentos ? "veiculo-opcao__vagas--critico" : ""}`}>
                    {bloqueio || `${vagas} vaga(s) disponível(is)`}
                  </span>
                </button>
              );
            })}
          </div>

          <footer className="modal__rodape">
            <button type="button" className="btn btn--ghost" onClick={onFechar}>Cancelar</button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={!selecionado || conflitosPassageiro.length > 0}
              onClick={() => selecionado && onConfirmar(selecionado.veiculo.id)}
            >
              {conflitosPassageiro.length > 0
                ? "Resolva o conflito de horário"
                : selecionado
                  ? `Alocar em ${selecionado.veiculo.modelo} ${selecionado.veiculo.placa}`
                  : "Selecione um carro"}
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}
