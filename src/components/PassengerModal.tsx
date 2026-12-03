import { useEffect, useState } from "react";
import type { Hospital, Passageiro, TipoDestino, Turno, Viagem } from "../types";
import { dataAmanha } from "../utils/datas";

export interface PedidoPassageiro {
  passageiroId: string;
  nomeNovo: string;
  documentoNovo: string;
  telefoneNovo: string;
  cidadeOrigem: string;
  acompanhante: boolean;
  destino: string;
  destinoUf: string;
  tipoDestino: TipoDestino;
  hospital: string;
  /** Campo auxiliar do formulário quando o hospital é novo. */
  hospitalNovo: string;
  enderecoDestino: string;
  data: string;
  horario: string;
  turno: Turno | "";
  assentos: number;
  observacoes: string;
  modo: "MANUAL" | "AUTOMATICO";
}

interface Props {
  aberto: boolean;
  passageiros: Passageiro[];
  hospitais: Hospital[];
  viagemPreSelecionada?: Viagem;
  pedidoInicial?: Partial<PedidoPassageiro>;
  onFechar: () => void;
  onConfirmar: (pedido: PedidoPassageiro, manterAberto?: boolean) => void;
}

const pedidoVazio: PedidoPassageiro = {
  passageiroId: "",
  nomeNovo: "",
  documentoNovo: "",
  telefoneNovo: "",
  cidadeOrigem: "",
  acompanhante: false,
  destino: "Criciúma",
  destinoUf: "SC",
  tipoDestino: "HOSPITAL",
  hospital: "",
  hospitalNovo: "",
  enderecoDestino: "",
  data: dataAmanha(),
  horario: "",
  turno: "MANHA",
  assentos: 1,
  observacoes: "",
  modo: "AUTOMATICO",
};

export function PassengerModal({
  aberto,
  passageiros,
  hospitais,
  viagemPreSelecionada,
  pedidoInicial,
  onFechar,
  onConfirmar,
}: Props) {
  const [pedido, setPedido] = useState<PedidoPassageiro>(pedidoVazio);

  useEffect(() => {
    if (!aberto) return;
    const hospitalSelecionado =
      viagemPreSelecionada?.hospital ?? pedidoInicial?.hospital ?? hospitais[0]?.nome ?? "";
    const dadosHospital = hospitais.find((hospital) => hospital.nome === hospitalSelecionado);
    setPedido({
      ...pedidoVazio,
      ...pedidoInicial,
      destino: viagemPreSelecionada?.destino ?? pedidoInicial?.destino ?? "Criciúma",
      destinoUf: viagemPreSelecionada?.uf ?? pedidoInicial?.destinoUf ?? "SC",
      tipoDestino: "HOSPITAL",
      hospital: dadosHospital?.nome ?? hospitalSelecionado,
      enderecoDestino:
        viagemPreSelecionada?.enderecoDestino ?? pedidoInicial?.enderecoDestino ?? "",
      data: viagemPreSelecionada?.data ?? pedidoInicial?.data ?? dataAmanha(),
      horario: viagemPreSelecionada?.horario ?? pedidoInicial?.horario ?? "",
      turno: viagemPreSelecionada?.turno ?? pedidoInicial?.turno ?? "MANHA",
    });
  }, [aberto, viagemPreSelecionada, pedidoInicial, hospitais]);

  if (!aberto) return null;

  const ehNovo = pedido.passageiroId === "__novo";
  // Os cinco primeiros registros formam os destinos operacionais padrao.
  const hospitaisPadrao = hospitais.slice(0, 5);
  const hospitalFinal = pedido.hospital.trim();

  const podeEnviar =
    (ehNovo ? pedido.nomeNovo.trim().length > 0 : pedido.passageiroId.length > 0) &&
    hospitalFinal.length > 0;

  function trocarHospital(nome: string) {
    const hospital = hospitais.find((item) => item.nome === nome);
    setPedido({
      ...pedido,
      hospital: nome,
      destino: hospital?.cidade ?? pedido.destino,
      destinoUf: hospital?.uf ?? pedido.destinoUf,
      tipoDestino: "HOSPITAL",
    });
  }

  function enviar(manterAberto = false) {
    if (!podeEnviar) return;
    onConfirmar({ ...pedido, hospital: hospitalFinal }, manterAberto);
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Cadastrar passageiro">
      <div className="modal">
        <header className="modal__cabecalho">
          <div>
            <h2>Cadastrar passageiro</h2>
            <p>Cadastre o nome primeiro; você decide se já aloca ou escolhe o carro depois.</p>
          </div>
          <button className="icon-btn" onClick={onFechar} aria-label="Fechar">×</button>
        </header>

        <form
          className="modal__corpo"
          onSubmit={(event) => {
            event.preventDefault();
            enviar(false);
          }}
        >
          <div className="campo">
            <label htmlFor="passageiro">Passageiro</label>
            <select
              id="passageiro"
              value={pedido.passageiroId}
              onChange={(e) => setPedido({ ...pedido, passageiroId: e.target.value })}
              required
            >
              <option value="">Selecione...</option>
              {passageiros.map((p) => (
                <option key={p.id} value={p.id}>{p.nome}</option>
              ))}
              <option value="__novo">+ Criar novo passageiro</option>
            </select>
          </div>

          {ehNovo && (
            <div className="grupo-linhas">
              <div className="campo">
                <label htmlFor="nome">Nome completo</label>
                <input
                  id="nome"
                  value={pedido.nomeNovo}
                  onChange={(e) => setPedido({ ...pedido, nomeNovo: e.target.value })}
                  placeholder="Nome do passageiro"
                  required
                />
              </div>
              <div className="campo">
                <label htmlFor="documento">CPF/RG</label>
                <input
                  id="documento"
                  value={pedido.documentoNovo}
                  onChange={(e) => setPedido({ ...pedido, documentoNovo: e.target.value })}
                  placeholder="000.000.000-00"
                />
              </div>
              <div className="campo">
                <label htmlFor="telefone">Telefone</label>
                <input
                  id="telefone"
                  value={pedido.telefoneNovo}
                  onChange={(e) => setPedido({ ...pedido, telefoneNovo: e.target.value })}
                  placeholder="(48) 99999-0000"
                />
              </div>
              <div className="campo">
                <label htmlFor="origem">Cidade de origem</label>
                <input
                  id="origem"
                  value={pedido.cidadeOrigem}
                  onChange={(e) => setPedido({ ...pedido, cidadeOrigem: e.target.value })}
                  placeholder="Ex.: Araranguá"
                />
              </div>
            </div>
          )}

          {ehNovo && (
            <label className="campo campo--check">
              <input
                type="checkbox"
                checked={pedido.acompanhante}
                onChange={(e) => setPedido({ ...pedido, acompanhante: e.target.checked })}
              />
              Necessita de acompanhante
            </label>
          )}

          <div className="campo">
            <label>O que fazer com o passageiro?</label>
            <div className="modo-alocacao" role="radiogroup" aria-label="Modo de alocação">
              <button
                type="button"
                role="radio"
                aria-checked={pedido.modo === "MANUAL"}
                className={`modo-alocacao__opcao ${pedido.modo === "MANUAL" ? "modo-alocacao__opcao--ativa" : ""}`}
                onClick={() => setPedido({ ...pedido, modo: "MANUAL" })}
              >
                <strong>Deixar na lista</strong>
                <span>Você escolhe o carro depois, com calma.</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={pedido.modo === "AUTOMATICO"}
                className={`modo-alocacao__opcao ${pedido.modo === "AUTOMATICO" ? "modo-alocacao__opcao--ativa" : ""}`}
                onClick={() => setPedido({ ...pedido, modo: "AUTOMATICO" })}
              >
                <strong>Alocar automaticamente</strong>
                <span>O sistema sugere o carro e mostra o resultado antes de confirmar.</span>
              </button>
            </div>
          </div>

          <div className="grupo-linhas grupo-linhas--3">
            <div className="campo">
              <label htmlFor="destino">Cidade de destino</label>
              <input
                id="destino"
                value={pedido.destino}
                readOnly
                required
              />
            </div>
            <div className="campo">
              <label htmlFor="uf">UF</label>
              <input
                id="uf"
                value={pedido.destinoUf}
                maxLength={2}
                readOnly
                required
              />
            </div>
            <div className="campo">
              <label htmlFor="data">Data desejada</label>
              <input
                id="data"
                type="date"
                min={dataAmanha()}
                value={pedido.data}
                onChange={(e) => setPedido({ ...pedido, data: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grupo-linhas">
            <div className="campo">
              <label htmlFor="tipo-destino">Tipo de destino</label>
              <select
                id="tipo-destino"
                value={pedido.tipoDestino}
                disabled
              >
                <option value="HOSPITAL">Hospital</option>
              </select>
            </div>
            <div className="campo">
              <label htmlFor="assentos">Assentos</label>
              <input
                id="assentos"
                type="number"
                min={1}
                max={14}
                value={pedido.assentos}
                onChange={(e) => setPedido({ ...pedido, assentos: Number(e.target.value) })}
                required
              />
            </div>
          </div>

          {pedido.tipoDestino === "HOSPITAL" ? (
            <div className="grupo-linhas">
              <div className="campo">
                <label htmlFor="hospital">Hospital de destino</label>
                <select
                  id="hospital"
                  value={pedido.hospital}
                  onChange={(e) => trocarHospital(e.target.value)}
                  required
                >
                  <option value="">Selecione o hospital...</option>
                  {hospitaisPadrao.map((h) => (
                    <option key={h.id} value={h.nome}>{h.nome}</option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label htmlFor="endereco-destino">Endereço ou referência</label>
                <input
                  id="endereco-destino"
                  value={pedido.enderecoDestino}
                  onChange={(e) => setPedido({ ...pedido, enderecoDestino: e.target.value })}
                  placeholder="Ex.: Rua da Unidade, portaria 2"
                />
              </div>
            </div>
          ) : (
            <div className="campo">
              <label htmlFor="endereco-destino">Endereço ou referência</label>
              <input
                id="endereco-destino"
                value={pedido.enderecoDestino}
                onChange={(e) => setPedido({ ...pedido, enderecoDestino: e.target.value })}
                placeholder="Ex.: Centro, terminal rodoviário"
              />
            </div>
          )}

          {pedido.tipoDestino === "HOSPITAL" && pedido.hospital === "__novo" && (
            <div className="campo">
              <label htmlFor="hospital-novo">Nome do novo hospital</label>
              <input
                id="hospital-novo"
                value={pedido.hospitalNovo}
                onChange={(e) => setPedido({ ...pedido, hospitalNovo: e.target.value })}
                placeholder="Informe o nome real do hospital"
                required
              />
            </div>
          )}

          <div className="grupo-linhas">
            <div className="campo">
              <label htmlFor="horario">Horário exato (opcional)</label>
              <input
                id="horario"
                type="time"
                value={pedido.horario}
                onChange={(e) => setPedido({ ...pedido, horario: e.target.value, turno: "" })}
              />
            </div>
            <div className="campo">
              <label htmlFor="turno">Ou turno desejado</label>
              <select
                id="turno"
                value={pedido.turno}
                onChange={(e) => setPedido({ ...pedido, turno: e.target.value as Turno | "", horario: "" })}
              >
                <option value="">Sem preferência</option>
                <option value="MANHA">Manhã</option>
                <option value="TARDE">Tarde</option>
                <option value="NOITE">Noite</option>
              </select>
            </div>
          </div>

          <div className="campo">
            <label htmlFor="obs">Observação / ponto de embarque</label>
            <textarea
              id="obs"
              rows={2}
              value={pedido.observacoes}
              onChange={(e) => setPedido({ ...pedido, observacoes: e.target.value })}
              placeholder="Ex.: Terminal Rodoviária, necessidade especial..."
            />
          </div>

          <footer className="modal__rodape">
            <button type="button" className="btn btn--ghost" onClick={onFechar}>Cancelar</button>
            {pedido.modo === "MANUAL" && (
              <button
                type="button"
                className="btn btn--ghost"
                disabled={!podeEnviar}
                onClick={() => enviar(true)}
                title="Salva este passageiro e mantém o mesmo destino e turno para cadastrar o próximo"
              >
                Salvar e adicionar outro
              </button>
            )}
            <button type="submit" className="btn btn--primary" disabled={!podeEnviar}>
              {pedido.modo === "MANUAL" ? "Adicionar à lista de passageiros" : "Calcular alocação automática"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
