import type { Veiculo, Viagem } from "../types";
import { OccupationBar } from "./OccupationBar";
import { StatusBadge } from "./StatusBadge";

interface Props {
  veiculos: Veiculo[];
  viagens: Viagem[];
  data: string;
  titulo?: string;
  onVerPassageiros?: (viagem: Viagem) => void;
  onEditar?: (viagem: Viagem) => void;
  onRemanejar?: (viagem: Viagem) => void;
  onImprimir?: (viagem: Viagem) => void;
}

function viagemDoDia(veiculoId: string, viagens: Viagem[], data: string) {
  return viagens
    .filter(
      (v) =>
        v.veiculoId === veiculoId &&
        v.data === data &&
        v.status !== "CONCLUIDA" &&
        v.status !== "CANCELADA",
    )
    .sort((a, b) => {
      if (a.status === "EM_TRANSITO" && b.status !== "EM_TRANSITO") return -1;
      if (b.status === "EM_TRANSITO" && a.status !== "EM_TRANSITO") return 1;
      return a.horario.localeCompare(b.horario);
    })[0];
}

export function FleetPanel({
  veiculos,
  viagens,
  data,
  titulo = "Frota da data",
  onVerPassageiros,
  onEditar,
  onRemanejar,
  onImprimir,
}: Props) {
  const emOperacao = veiculos.filter((v) => viagemDoDia(v.id, viagens, data)).length;
  const lotados = veiculos.filter((v) => viagemDoDia(v.id, viagens, data)?.status === "LOTADA").length;
  const livres = veiculos.length - emOperacao;

  return (
    <section className="frota">
      <header className="frota__cabecalho">
        <div>
          <h2>{titulo}</h2>
          <p>
            {emOperacao} em operação · {livres} livre(s) · {lotados} lotado(s)
          </p>
        </div>
        <span className="frota__total">Capacidade: {veiculos.reduce((s, v) => s + v.capacidade, 0)} assentos</span>
      </header>
      <div className="frota__grid">
        {veiculos.map((veiculo) => {
          const viagem = viagemDoDia(veiculo.id, viagens, data);
          return (
            <article
              key={veiculo.id}
              className={`frota-card ${
                viagem
                  ? `frota-card--${viagem.status.toLowerCase()}`
                  : veiculo.ativo
                    ? "frota-card--livre"
                    : "frota-card--indisponivel"
              }`}
            >
              <div className="frota-card__topo">
                <span className={`chip chip--${veiculo.tipo.toLowerCase()}`}>{veiculo.tipo}</span>
                <span className="placa">{veiculo.placa}</span>
              </div>
              <strong className="frota-card__modelo">{veiculo.modelo}</strong>
              {viagem ? (
                <>
                  <span className="frota-card__destino">
                    {viagem.destino}/{viagem.uf} · {viagem.horario}
                  </span>
                  {viagem.tipoDestino === "HOSPITAL" && viagem.hospital ? (
                    <span className="frota-card__hospital">🏥 {viagem.hospital}</span>
                  ) : viagem.enderecoDestino ? (
                    <span className="frota-card__hospital">📍 {viagem.enderecoDestino}</span>
                  ) : null}
                  <OccupationBar ocupadas={viagem.vagasOcupadas} capacidade={viagem.capacidadeMaxima} />
                  <StatusBadge status={viagem.status} />
                </>
              ) : (
                <>
                  <span className="frota-card__destino frota-card__destino--livre">
                    {veiculo.ativo ? "Sem viagem atribuída" : "Veículo indisponível"}
                  </span>
                  <OccupationBar ocupadas={0} capacidade={veiculo.capacidade} />
                  {veiculo.ativo ? (
                    <span className="badge badge--livre">LIVRE · {veiculo.capacidade} vagas</span>
                  ) : (
                    <span className="badge badge--indisponivel">INDISPONÍVEL</span>
                  )}
                </>
              )}
              {viagem && (onVerPassageiros || onEditar || onRemanejar || onImprimir) && (
                <div className="frota-card__acoes">
                  {onVerPassageiros && (
                    <button
                      type="button"
                      className="frota-card__acao"
                      onClick={() => onVerPassageiros(viagem)}
                    >
                      Passageiros
                    </button>
                  )}
                  {onEditar && (
                    <button
                      type="button"
                      className="frota-card__acao"
                      onClick={() => onEditar(viagem)}
                      disabled={["EM_TRANSITO", "CONCLUIDA", "CANCELADA"].includes(viagem.status)}
                    >
                      Editar
                    </button>
                  )}
                  {onRemanejar && ["ABERTA", "LOTADA"].includes(viagem.status) && (
                    <button
                      type="button"
                      className="frota-card__acao"
                      onClick={() => onRemanejar(viagem)}
                    >
                      Remanejar
                    </button>
                  )}
                  {onImprimir && (
                    <button
                      type="button"
                      className="frota-card__acao"
                      onClick={() => onImprimir(viagem)}
                    >
                      Imprimir
                    </button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
