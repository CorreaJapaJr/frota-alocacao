import type { Reserva, Veiculo, Viagem } from "../types";
import { OccupationBar } from "./OccupationBar";
import { StatusBadge } from "./StatusBadge";

interface Props {
  viagem: Viagem;
  veiculo: Veiculo;
  reservas: Reserva[];
  onVerPassageiros: (viagem: Viagem) => void;
  onEditar: (viagem: Viagem) => void;
  onMudarStatus: (viagem: Viagem) => void;
  onAdicionarPassageiro: (viagem: Viagem) => void;
  onRemanejar: (viagem: Viagem) => void;
  onImprimir: (viagem: Viagem) => void;
}

export function TripCard({
  viagem,
  veiculo,
  reservas,
  onVerPassageiros,
  onEditar,
  onMudarStatus,
  onAdicionarPassageiro,
  onRemanejar,
  onImprimir,
}: Props) {
  const lotada = viagem.status === "LOTADA";
  const bloqueada = ["EM_TRANSITO", "CONCLUIDA", "CANCELADA"].includes(viagem.status);
  const ativas = reservas.filter((r) => r.viagemId === viagem.id && !r.canceladaEm);

  return (
    <article className="viagem-card">
      <div className="viagem-card__topo">
        <div className="viagem-card__identidade">
          <span className="viagem-card__hora" title="Horário de saída">{viagem.horario}</span>
          <div>
            <h3>{viagem.destino}/{viagem.uf}</h3>
            <p className="viagem-card__data">
              {new Date(`${viagem.data}T12:00:00`).toLocaleDateString("pt-BR")} · Turno {viagem.turno.toLowerCase()}
            </p>
          </div>
        </div>
        <StatusBadge status={viagem.status} />
      </div>

      {(viagem.hospital || viagem.enderecoDestino) && (
        <div className="viagem-card__local">
          {viagem.tipoDestino === "HOSPITAL" && viagem.hospital && (
            <p className="viagem-card__hospital">🏥 {viagem.hospital}</p>
          )}
          {viagem.enderecoDestino && (
            <p className="viagem-card__endereco">📍 {viagem.enderecoDestino}</p>
          )}
        </div>
      )}

      <div className="viagem-card__veiculo">
        <span className={`chip chip--${veiculo.tipo.toLowerCase()}`}>{veiculo.tipo}</span>
        <strong>{veiculo.modelo}</strong>
        <span className="placa">{veiculo.placa}</span>
      </div>

      <OccupationBar ocupadas={viagem.vagasOcupadas} capacidade={viagem.capacidadeMaxima} />

      <p className="viagem-card__vagas">
        {lotada ? "Sem vagas disponíveis" : `${viagem.capacidadeMaxima - viagem.vagasOcupadas} vaga(s) disponível(is)`}
        {" · "}{ativas.length} reserva(s) ativa(s)
      </p>

      {viagem.observacoes && <p className="viagem-card__obs">⟳ {viagem.observacoes}</p>}

      <div className="viagem-card__acoes">
        <button className="btn btn--ghost" onClick={() => onVerPassageiros(viagem)}>
          Ver passageiros
        </button>
        <button
          className="btn btn--primary"
          onClick={() => onAdicionarPassageiro(viagem)}
          disabled={lotada || bloqueada}
          title={lotada ? "Viagem lotada. Use remanejamento manual" : bloqueada ? "Viagem não aceita alocação" : "Alocar passageiro"}
        >
          Adicionar passageiro
        </button>
        <button className="btn btn--ghost" onClick={() => onEditar(viagem)} disabled={bloqueada}>
          Editar
        </button>
        <button className="btn btn--ghost" onClick={() => onImprimir(viagem)}>
          Imprimir
        </button>
        {viagem.status === "ABERTA" || viagem.status === "LOTADA" ? (
          <button className="btn btn--ghost" onClick={() => onMudarStatus(viagem)}>
            Em trânsito
          </button>
        ) : viagem.status === "EM_TRANSITO" ? (
          <button className="btn btn--ghost" onClick={() => onMudarStatus(viagem)}>
            Concluir
          </button>
        ) : null}
        {ativas.length > 0 && (viagem.status === "ABERTA" || viagem.status === "LOTADA") && (
          <button className="btn btn--ghost" onClick={() => onRemanejar(viagem)}>
            Remanejar
          </button>
        )}
      </div>
    </article>
  );
}
