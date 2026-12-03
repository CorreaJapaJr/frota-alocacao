import type { Alerta } from "../types";

interface Props {
  alertas: Alerta[];
  onAbrirViagem: (viagemId: string) => void;
  onMarcarComoLido: (id: string) => void;
  onMarcarTodos: () => void;
}

function horario(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function AlertsPanel({ alertas, onAbrirViagem, onMarcarComoLido, onMarcarTodos }: Props) {
  return (
    <section className="painel painel--alertas">
      <header className="painel__cabecalho">
        <h2>Alertas recentes</h2>
        {alertas.some((a) => !a.lido) && (
          <button className="link-btn" onClick={onMarcarTodos}>Marcar todos como lidos</button>
        )}
      </header>
      <div className="alerta-lista">
        {alertas.slice(0, 6).map((alerta) => (
          <button
            key={alerta.id}
            className={`alerta-item ${alerta.lido ? "alerta-item--lido" : ""}`}
            onClick={() => {
              onMarcarComoLido(alerta.id);
              if (alerta.viagemId) onAbrirViagem(alerta.viagemId);
            }}
            disabled={!alerta.viagemId}
          >
            <span className={`alerta-ponto alerta-ponto--${alerta.nivel.toLowerCase()}`} aria-hidden="true" />
            <span>
              <small>{horario(alerta.criadoEm)}</small>
              <span>{alerta.mensagem}</span>
            </span>
            {alerta.viagemId && <span className="alerta-setinha" aria-hidden="true">→</span>}
          </button>
        ))}
        {alertas.length === 0 && <p className="vazio">Sem alertas recentes.</p>}
      </div>
    </section>
  );
}
