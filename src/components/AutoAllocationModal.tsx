import type { FilaItem, Passageiro } from "../types";
import type { FalhaAlocacao, PassoAlocacao } from "../utils/alocacao";
import { descreverDestino } from "../utils/alocacao";

interface Props {
  aberto: boolean;
  passos: PassoAlocacao[];
  falhas: FalhaAlocacao[];
  passageiros: Passageiro[];
  onFechar: () => void;
  onConfirmar: () => void;
}

function nomeDoItem(item: FilaItem, passageiros: Passageiro[]) {
  return passageiros.find((p) => p.id === item.passageiroId)?.nome ?? "Passageiro";
}

export function AutoAllocationModal({
  aberto,
  passos,
  falhas,
  passageiros,
  onFechar,
  onConfirmar,
}: Props) {
  if (!aberto) return null;
  const total = passos.length + falhas.length;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Resultado da alocação automática">
      <div className="modal modal--veiculos">
        <header className="modal__cabecalho">
          <div>
            <h2>Resultado da alocação automática</h2>
            <p>Confira a sugestão antes de confirmar. Nada foi alterado ainda.</p>
          </div>
          <button className="icon-btn" onClick={onFechar} aria-label="Fechar">×</button>
        </header>

        <div className="modal__corpo">
          <div className="previa-resumo">
            <div className="previa-resumo__item previa-resumo__item--ok">
              <strong>{passos.length}</strong>
              <span>serão alocados</span>
            </div>
            <div className="previa-resumo__item previa-resumo__item--falha">
              <strong>{falhas.length}</strong>
              <span>não puderam ser alocados</span>
            </div>
            <div className="previa-resumo__item">
              <strong>{total}</strong>
              <span>passageiro(s) analisado(s)</span>
            </div>
          </div>

          {passos.length > 0 && (
            <section>
              <h3 className="previa__titulo">Alocações sugeridas</h3>
              <div className="previa-lista">
                {passos.map((passo, indice) => (
                  <div key={`${passo.item.id}-${indice}`} className="previa-item previa-item--ok">
                    <div>
                      <strong>{nomeDoItem(passo.item, passageiros)}</strong>
                      <small>
                        {passo.veiculo.modelo} {passo.veiculo.placa} ·{" "}
                        {descreverDestino({
                          destino: passo.viagem.destino,
                          uf: passo.viagem.uf,
                          tipoDestino: passo.viagem.tipoDestino,
                          hospital: passo.viagem.hospital,
                        })}{" "}
                        · {passo.viagem.horario}
                      </small>
                    </div>
                    <div className="previa-item__lado">
                      {passo.criada && <span className="tag tag--nova">nova viagem</span>}
                      <span className="previa-item__ocupacao">
                        {passo.ocupadas}/{passo.viagem.capacidadeMaxima}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {falhas.length > 0 && (
            <section>
              <h3 className="previa__titulo">Não puderam ser alocados</h3>
              <div className="previa-lista">
                {falhas.map((falha, indice) => (
                  <div key={`${falha.item.id}-${indice}`} className="previa-item previa-item--falha">
                    <div>
                      <strong>{nomeDoItem(falha.item, passageiros)}</strong>
                      <small>{descreverDestino(falha.item)}</small>
                    </div>
                    <span className="previa-item__motivo">{falha.motivo}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {total === 0 && (
            <p className="vazio">Nenhum passageiro foi informado para a alocação.</p>
          )}

          <footer className="modal__rodape">
            <button type="button" className="btn btn--ghost" onClick={onFechar}>
              {passos.length > 0 ? "Cancelar" : "Fechar"}
            </button>
            {passos.length > 0 && (
              <button type="button" className="btn btn--primary" onClick={onConfirmar}>
                Confirmar alocação ({passos.length})
              </button>
            )}
          </footer>
        </div>
      </div>
    </div>
  );
}
