import type { Passageiro, Reserva, Veiculo, Viagem } from "../types";

interface Props {
  viagem: Viagem;
  veiculo: Veiculo;
  reservas: Reserva[];
  passageiros: Passageiro[];
  onFechar: () => void;
  onCancelarReserva: (reserva: Reserva) => void;
}

export function PassengersDrawer({ viagem, veiculo, reservas, passageiros, onFechar, onCancelarReserva }: Props) {
  const daViagem = reservas.filter((r) => r.viagemId === viagem.id);

  return (
    <div className="overlay overlay--direita" role="dialog" aria-modal="true" aria-label="Passageiros da viagem">
      <aside className="drawer">
        <header className="modal__cabecalho">
          <div>
            <h2>Passageiros da viagem</h2>
            <p>
              {viagem.destino}/{viagem.uf} · {viagem.horario} · {veiculo.modelo} {veiculo.placa}
            </p>
            {viagem.tipoDestino === "HOSPITAL" && viagem.hospital && (
              <p>🏥 {viagem.hospital}</p>
            )}
            {viagem.enderecoDestino && <p>📍 {viagem.enderecoDestino}</p>}
          </div>
          <button className="icon-btn" onClick={onFechar} aria-label="Fechar">×</button>
        </header>

        <div className="drawer__corpo">
          {daViagem.length === 0 && <p className="vazio">Nenhuma reserva nesta viagem.</p>}
          {daViagem.map((reserva) => {
            const passageiro = passageiros.find((p) => p.id === reserva.passageiroId);
            const cancelada = Boolean(reserva.canceladaEm);
            return (
              <div key={reserva.id} className={`passageiro-item ${cancelada ? "passageiro-item--cancelado" : ""}`}>
                <div>
                  <strong>{passageiro?.nome ?? "Passageiro removido"}</strong>
                  <small>
                    {reserva.assentos} assento(s) · origem {reserva.origem.toLowerCase()}
                  </small>
                  {passageiro?.cidadeOrigem && (
                    <small>Origem: {passageiro.cidadeOrigem}{passageiro.acompanhante ? " · acompanhante" : ""}</small>
                  )}
                  {!passageiro?.cidadeOrigem && passageiro?.acompanhante && (
                    <small>Acompanhante</small>
                  )}
                  {passageiro?.documento && <small>{passageiro.documento} · {passageiro.telefone}</small>}
                  {cancelada && <small>Cancelada: {reserva.motivoCancelamento ?? "sem motivo informado"}</small>}
                </div>
                {!cancelada && !["EM_TRANSITO", "CONCLUIDA", "CANCELADA"].includes(viagem.status) && (
                  <button className="btn btn--ghost btn--pequeno" onClick={() => onCancelarReserva(reserva)}>
                    Cancelar reserva
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
