import { useState } from "react";
import type { FilaItem, Passageiro, TipoDestino } from "../types";

interface Props {
  itens: FilaItem[];
  passageiros: Passageiro[];
  onEscolherCarro: (itens: FilaItem[]) => void;
  onAlocarAutomatico: (itens: FilaItem[]) => void;
}

interface GrupoFila {
  chave: string;
  destino: string;
  uf: string;
  tipoDestino: TipoDestino;
  hospital?: string;
  data: string;
  periodo: string;
  itens: FilaItem[];
}

function agrupar(itens: FilaItem[]) {
  const grupos = new Map<string, GrupoFila>();
  itens
    .filter((i) => i.status === "AGUARDANDO")
    .forEach((item) => {
      const periodo = item.turno
        ? `Turno ${item.turno.toLowerCase()}`
        : item.horario ?? "Horário flexível";
      const tipoDestino = item.tipoDestino ?? "OUTRO";
      const chave = `${item.destino}|${item.uf}|${tipoDestino}|${item.hospital ?? ""}|${item.data}|${periodo}`;
      const atual = grupos.get(chave) ?? {
        chave,
        destino: item.destino,
        uf: item.uf,
        tipoDestino,
        hospital: item.hospital,
        data: item.data,
        periodo,
        itens: [],
      };
      atual.itens.push(item);
      grupos.set(chave, atual);
    });
  return [...grupos.values()].sort(
    (a, b) =>
      a.data.localeCompare(b.data) ||
      a.itens[0].prioridade - b.itens[0].prioridade ||
      a.itens[0].criadoEm.localeCompare(b.itens[0].criadoEm),
  );
}

export function QueuePanel({ itens, passageiros, onEscolherCarro, onAlocarAutomatico }: Props) {
  const grupos = agrupar(itens);
  const [selecionados, setSelecionados] = useState<Record<string, boolean>>({});

  function alternar(id: string) {
    setSelecionados((atual) => ({ ...atual, [id]: !atual[id] }));
  }

  function alternarGrupo(grupo: GrupoFila) {
    const todosMarcados = grupo.itens.every((i) => selecionados[i.id]);
    setSelecionados((atual) => {
      const proximo = { ...atual };
      grupo.itens.forEach((i) => {
        proximo[i.id] = !todosMarcados;
      });
      return proximo;
    });
  }

  function limparGrupo(grupo: GrupoFila) {
    setSelecionados((atual) => {
      const proximo = { ...atual };
      grupo.itens.forEach((i) => {
        delete proximo[i.id];
      });
      return proximo;
    });
  }

  return (
    <section className="painel">
      <header className="painel__cabecalho">
        <h2>Passageiros aguardando carro</h2>
        <span className="contador contador--amarelo">
          {grupos.reduce((total, g) => total + g.itens.length, 0)} passageiro(s)
        </span>
      </header>

      {grupos.length === 0 ? (
        <p className="vazio">Nenhum passageiro aguardando carro no momento.</p>
      ) : (
        <div className="fila-lista">
          {grupos.map((grupo) => {
            const totalAssentos = grupo.itens.reduce((soma, i) => soma + i.assentos, 0);
            const escolhidos = grupo.itens.filter((i) => selecionados[i.id]);
            const alvo = escolhidos.length > 0 ? escolhidos : grupo.itens;
            const todosMarcados = grupo.itens.every((i) => selecionados[i.id]);
            const titulo =
              grupo.tipoDestino === "HOSPITAL" && grupo.hospital
                ? grupo.hospital
                : grupo.destino;
            return (
              <article key={grupo.chave} className="fila-card">
                <div className="fila-card__titulo">
                  <div>
                    <strong>{titulo}</strong>
                    <small>
                      {grupo.destino}/{grupo.uf} ·{" "}
                      {new Date(`${grupo.data}T12:00:00`).toLocaleDateString("pt-BR")} ·{" "}
                      {grupo.periodo}
                    </small>
                  </div>
                  <span>{grupo.itens.length} passageiro(s) · {totalAssentos} assento(s)</span>
                </div>

                <div className="fila-passageiros">
                  <label className="fila-passageiro fila-passageiro--todos">
                    <input
                      type="checkbox"
                      checked={todosMarcados}
                      onChange={() => alternarGrupo(grupo)}
                    />
                    <span>{todosMarcados ? "Desmarcar todos" : "Selecionar todos"}</span>
                  </label>
                  {grupo.itens.map((item) => {
                    const passageiro = passageiros.find((p) => p.id === item.passageiroId);
                    return (
                      <label
                        key={item.id}
                        className={`fila-passageiro ${selecionados[item.id] ? "fila-passageiro--selecionado" : ""}`}
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(selecionados[item.id])}
                          onChange={() => alternar(item.id)}
                        />
                        <span className="fila-passageiro__nome">
                          {passageiro?.nome ?? "Passageiro"}
                          {passageiro?.acompanhante ? " · acompanhante" : ""}
                        </span>
                        <span className="fila-passageiro__meta">
                          {item.assentos} assento(s)
                          {passageiro?.cidadeOrigem ? ` · origem ${passageiro.cidadeOrigem}` : ""}
                        </span>
                        {item.observacoes && (
                          <span className="fila-passageiro__obs">{item.observacoes}</span>
                        )}
                      </label>
                    );
                  })}
                </div>

                <div className="fila-card__acoes">
                  <button
                    className="btn btn--primary btn--pequeno"
                    onClick={() => onEscolherCarro(alvo)}
                  >
                    Escolher carro
                    {escolhidos.length > 0 ? ` (${alvo.length})` : ""}
                  </button>
                  <button
                    className="btn btn--ghost btn--pequeno"
                    onClick={() => onAlocarAutomatico(alvo)}
                  >
                    Alocar automático
                    {escolhidos.length > 0 ? ` (${alvo.length})` : ""}
                  </button>
                  {escolhidos.length > 0 && (
                    <button
                      className="btn btn--ghost btn--pequeno"
                      onClick={() => limparGrupo(grupo)}
                    >
                      Limpar seleção
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
