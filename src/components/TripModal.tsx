import { useEffect, useState } from "react";
import type { Hospital, TipoDestino, Turno, Veiculo, Viagem } from "../types";
import { normalizarTexto } from "../utils/alocacao";
import { dataAmanha } from "../utils/datas";

export interface DadosNovaViagem {
  destino: string;
  uf: string;
  tipoDestino: TipoDestino;
  hospital: string;
  enderecoDestino: string;
  data: string;
  horario: string;
  veiculoId: string;
  observacoes: string;
}

interface Props {
  aberto: boolean;
  veiculos: Veiculo[];
  viagens: Viagem[];
  hospitais: Hospital[];
  preenchimento?: Partial<DadosNovaViagem>;
  edicao?: Viagem;
  onFechar: () => void;
  onConfirmar: (dados: DadosNovaViagem) => void;
}

function turnoDoHorario(horario: string): Turno {
  const hora = Number(horario.slice(0, 2));
  return hora < 12 ? "MANHA" : hora < 18 ? "TARDE" : "NOITE";
}

export function TripModal({
  aberto,
  veiculos,
  viagens,
  hospitais,
  preenchimento,
  edicao,
  onFechar,
  onConfirmar,
}: Props) {
  const [dados, setDados] = useState<DadosNovaViagem>({
    destino: "",
    uf: "SC",
    tipoDestino: "OUTRO",
    hospital: "",
    enderecoDestino: "",
    data: dataAmanha(),
    horario: "08:00",
    veiculoId: "",
    observacoes: "",
  });
  const [hospitalNovo, setHospitalNovo] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!aberto) return;
    setErro("");
    setHospitalNovo("");
    setDados({
      destino: edicao?.destino ?? preenchimento?.destino ?? "",
      uf: edicao?.uf ?? preenchimento?.uf ?? "SC",
      tipoDestino: edicao?.tipoDestino ?? preenchimento?.tipoDestino ?? "OUTRO",
      hospital: edicao?.hospital ?? preenchimento?.hospital ?? "",
      enderecoDestino: edicao?.enderecoDestino ?? preenchimento?.enderecoDestino ?? "",
      data: edicao?.data ?? preenchimento?.data ?? dataAmanha(),
      horario: edicao?.horario ?? preenchimento?.horario ?? "08:00",
      veiculoId: edicao?.veiculoId ?? preenchimento?.veiculoId ?? "",
      observacoes: edicao?.observacoes ?? "",
    });
  }, [aberto, edicao, preenchimento]);

  if (!aberto) return null;

  const hospitaisDaCidade = hospitais.filter(
    (h) => normalizarTexto(h.cidade) === normalizarTexto(dados.destino),
  );
  const hospitalFinal =
    dados.hospital === "__novo" ? hospitalNovo.trim() : dados.hospital.trim();

  function trocarDestino(cidade: string) {
    const aindaExiste = hospitais.some(
      (h) =>
        normalizarTexto(h.cidade) === normalizarTexto(cidade) &&
        normalizarTexto(h.nome) === normalizarTexto(dados.hospital),
    );
    setDados({
      ...dados,
      destino: cidade,
      hospital: aindaExiste ? dados.hospital : "",
    });
    if (!aindaExiste) setHospitalNovo("");
  }

  function trocarTipoDestino(tipo: TipoDestino) {
    setDados({
      ...dados,
      tipoDestino: tipo,
      hospital: tipo === "OUTRO" ? "" : dados.hospital,
    });
    if (tipo === "OUTRO") setHospitalNovo("");
  }

  function confirmar() {
    if (!dados.destino.trim() || !dados.veiculoId) {
      setErro("Informe destino e veículo.");
      return;
    }
    if (dados.tipoDestino === "HOSPITAL" && !hospitalFinal) {
      setErro("Informe o nome do hospital de destino.");
      return;
    }
    const conflito = viagens.find(
      (v) =>
        v.veiculoId === dados.veiculoId &&
        v.data === dados.data &&
        v.horario === dados.horario &&
        v.id !== edicao?.id &&
        v.status !== "CANCELADA",
    );
    if (conflito) {
      setErro("Este veículo já está alocado em outra viagem na mesma data/horário.");
      return;
    }
    onConfirmar({
      ...dados,
      destino: dados.destino.trim(),
      uf: (dados.uf || "SC").toUpperCase(),
      hospital: hospitalFinal,
      enderecoDestino: dados.enderecoDestino.trim(),
    });
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Nova viagem">
      <div className="modal modal--pequeno">
        <header className="modal__cabecalho">
          <div>
            <h2>{edicao ? "Editar viagem" : "Nova viagem"}</h2>
            <p>Turno derivado do horário: {turnoDoHorario(dados.horario)}</p>
          </div>
          <button className="icon-btn" onClick={onFechar} aria-label="Fechar">×</button>
        </header>

        <div className="modal__corpo">
          <div className="grupo-linhas">
            <div className="campo">
              <label htmlFor="destino-viagem">Cidade de destino</label>
              <input
                id="destino-viagem"
                value={dados.destino}
                onChange={(e) => trocarDestino(e.target.value)}
                placeholder="Ex.: Criciúma"
              />
            </div>
            <div className="campo">
              <label htmlFor="uf-viagem">UF</label>
              <input
                id="uf-viagem"
                value={dados.uf}
                maxLength={2}
                onChange={(e) => setDados({ ...dados, uf: e.target.value.toUpperCase() })}
              />
            </div>
          </div>

          <div className="grupo-linhas">
            <div className="campo">
              <label htmlFor="tipo-viagem">Tipo de destino</label>
              <select
                id="tipo-viagem"
                value={dados.tipoDestino}
                onChange={(e) => trocarTipoDestino(e.target.value as TipoDestino)}
              >
                <option value="OUTRO">Outro</option>
                <option value="HOSPITAL">Hospital</option>
              </select>
            </div>
            <div className="campo">
              <label htmlFor="data-viagem">Data de saída</label>
              <input
                id="data-viagem"
                type="date"
                min={edicao ? undefined : dataAmanha()}
                value={dados.data}
                onChange={(e) => setDados({ ...dados, data: e.target.value })}
              />
            </div>
          </div>

          {dados.tipoDestino === "HOSPITAL" && (
            <div className="grupo-linhas">
              <div className="campo">
                <label htmlFor="hospital-viagem">Hospital de destino</label>
                <select
                  id="hospital-viagem"
                  value={dados.hospital}
                  onChange={(e) => setDados({ ...dados, hospital: e.target.value })}
                >
                  <option value="">Selecione o hospital...</option>
                  {hospitaisDaCidade.map((h) => (
                    <option key={h.id} value={h.nome}>{h.nome}</option>
                  ))}
                  <option value="__novo">+ Cadastrar novo hospital</option>
                </select>
              </div>
              <div className="campo">
                <label htmlFor="endereco-viagem">Endereço ou referência</label>
                <input
                  id="endereco-viagem"
                  value={dados.enderecoDestino}
                  onChange={(e) => setDados({ ...dados, enderecoDestino: e.target.value })}
                  placeholder="Ex.: Rua da Unidade, portaria 2"
                />
              </div>
            </div>
          )}

          {dados.tipoDestino === "HOSPITAL" && dados.hospital === "__novo" && (
            <div className="campo">
              <label htmlFor="hospital-viagem-novo">Nome do novo hospital</label>
              <input
                id="hospital-viagem-novo"
                value={hospitalNovo}
                onChange={(e) => setHospitalNovo(e.target.value)}
                placeholder="Informe o nome real do hospital"
              />
            </div>
          )}

          {dados.tipoDestino === "OUTRO" && (
            <div className="campo">
              <label htmlFor="endereco-viagem">Endereço ou referência</label>
              <input
                id="endereco-viagem"
                value={dados.enderecoDestino}
                onChange={(e) => setDados({ ...dados, enderecoDestino: e.target.value })}
                placeholder="Ex.: Centro, terminal rodoviário"
              />
            </div>
          )}

          <div className="grupo-linhas">
            <div className="campo">
              <label htmlFor="horario-viagem">Horário de saída</label>
              <input
                id="horario-viagem"
                type="time"
                value={dados.horario}
                onChange={(e) => setDados({ ...dados, horario: e.target.value })}
              />
            </div>
            <div className="campo">
              <label htmlFor="veiculo-viagem">Veículo</label>
              <select
                id="veiculo-viagem"
                value={dados.veiculoId}
                onChange={(e) => setDados({ ...dados, veiculoId: e.target.value })}
              >
                <option value="">Selecione...</option>
                {veiculos.filter((v) => v.ativo).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.modelo} · {v.placa} · {v.capacidade} vagas
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="campo">
            <label htmlFor="obs-viagem">Observações operacionais</label>
            <textarea
              id="obs-viagem"
              rows={2}
              value={dados.observacoes}
              onChange={(e) => setDados({ ...dados, observacoes: e.target.value })}
            />
          </div>

          {erro && <p className="erro-inline" role="alert">⚠ {erro}</p>}

          <footer className="modal__rodape">
            <button type="button" className="btn btn--ghost" onClick={onFechar}>Cancelar</button>
            <button type="button" className="btn btn--primary" onClick={confirmar}>
              {edicao ? "Salvar alterações" : "Criar viagem"}
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}
