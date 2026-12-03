import type { Passageiro, Reserva, Veiculo, Viagem } from "../types";
import { formatarData } from "../utils/datas";

export interface DadosImpressao {
  titulo: string;
  viagens: Viagem[];
  data: string;
  cidade: string;
}

interface Props {
  dados: DadosImpressao | null;
  veiculos: Veiculo[];
  reservas: Reserva[];
  passageiros: Passageiro[];
}

function textoOuTraco(valor?: string) {
  return valor?.trim() ? valor : "—";
}

function rotuloOrigem(origem: Reserva["origem"]) {
  switch (origem) {
    case "MANUAL":
      return "Manual";
    case "AUTOMATICA":
      return "Automática";
    case "REMANEJAMENTO":
      return "Remanejamento";
    case "FILA_ESPERA":
      return "Fila de espera";
  }
}

export function PrintView({ dados, veiculos, reservas, passageiros }: Props) {
  if (!dados) return null;

  const totalCapacidade = dados.viagens.reduce(
    (soma, viagem) => soma + viagem.capacidadeMaxima,
    0,
  );
  const totalOcupado = dados.viagens.reduce(
    (soma, viagem) => soma + viagem.vagasOcupadas,
    0,
  );
  const geradoEm = new Date().toLocaleString("pt-BR");

  return (
    <section className="impressao" aria-hidden="true">
      <header className="impressao__cabecalho">
        <div>
          <h1>{dados.titulo}</h1>
          <p>
            Data da operação: <strong>{formatarData(dados.data)}</strong>
            {" · "}Cidade: <strong>{dados.cidade === "Todas" ? "Todas" : dados.cidade}</strong>
          </p>
          <p>
            {dados.viagens.length} viagem(ns) ·{" "}
            {totalOcupado}/{totalCapacidade} assento(s) ocupado(s)
          </p>
        </div>
        <div className="impressao__emissao">
          <span>Emitido em</span>
          <strong>{geradoEm}</strong>
        </div>
      </header>

      {dados.viagens.length === 0 ? (
        <p className="impressao__vazio">Nenhuma viagem encontrada para os filtros selecionados.</p>
      ) : (
        dados.viagens.map((viagem) => {
          const veiculo = veiculos.find((v) => v.id === viagem.veiculoId);
          const ativas = reservas.filter(
            (reserva) => reserva.viagemId === viagem.id && !reserva.canceladaEm,
          );

          return (
            <article key={viagem.id} className="impressao__viagem">
              <header className="impressao__viagem-topo">
                <div>
                  <h2>
                    {viagem.destino}/{viagem.uf} · {viagem.horario}
                  </h2>
                  <p>
                    {formatarData(viagem.data)} · Turno {viagem.turno.toLowerCase()} ·{" "}
                    Status {viagem.status.replace(/_/g, " ").toLowerCase()}
                  </p>
                </div>
                <div className="impressao__ocupacao">
                  <strong>
                    {viagem.vagasOcupadas}/{viagem.capacidadeMaxima}
                  </strong>
                  <span>assentos</span>
                </div>
              </header>

              <dl className="impressao__dados">
                <div>
                  <dt>Hospital</dt>
                  <dd>{textoOuTraco(viagem.hospital)}</dd>
                </div>
                <div>
                  <dt>Endereço/referência</dt>
                  <dd>{textoOuTraco(viagem.enderecoDestino)}</dd>
                </div>
                <div>
                  <dt>Veículo</dt>
                  <dd>
                    {veiculo ? `${veiculo.modelo} · ${veiculo.placa} · ${veiculo.tipo}` : "Veículo não encontrado"}
                  </dd>
                </div>
                <div>
                  <dt>Observações</dt>
                  <dd>{textoOuTraco(viagem.observacoes)}</dd>
                </div>
              </dl>

              <table className="impressao__tabela">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Passageiro</th>
                    <th>Documento</th>
                    <th>Telefone</th>
                    <th>Origem</th>
                    <th>Assentos</th>
                    <th>Acompanhante</th>
                    <th>Reserva</th>
                  </tr>
                </thead>
                <tbody>
                  {ativas.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="impressao__sem-passageiros">
                        Nenhum passageiro ativo nesta viagem.
                      </td>
                    </tr>
                  ) : (
                    ativas.map((reserva, indice) => {
                      const passageiro = passageiros.find(
                        (p) => p.id === reserva.passageiroId,
                      );
                      return (
                        <tr key={reserva.id}>
                          <td>{indice + 1}</td>
                          <td>{passageiro?.nome ?? "Passageiro removido"}</td>
                          <td>{textoOuTraco(passageiro?.documento)}</td>
                          <td>{textoOuTraco(passageiro?.telefone)}</td>
                          <td>{textoOuTraco(passageiro?.cidadeOrigem)}</td>
                          <td>{reserva.assentos}</td>
                          <td>{passageiro?.acompanhante ? "Sim" : "Não"}</td>
                          <td>{rotuloOrigem(reserva.origem)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </article>
          );
        })
      )}

      <footer className="impressao__rodape">
        Documento gerado pelo módulo de alocação de frota · {geradoEm}
      </footer>
    </section>
  );
}
