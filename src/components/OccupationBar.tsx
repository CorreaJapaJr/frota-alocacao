interface Props {
  ocupadas: number;
  capacidade: number;
}

export function OccupationBar({ ocupadas, capacidade }: Props) {
  const percentual = capacidade === 0 ? 0 : Math.round((ocupadas / capacidade) * 100);
  const faixa =
    percentual >= 100 ? "critico" : percentual >= 90 ? "alto" : percentual >= 60 ? "medio" : "baixo";

  return (
    <div className="ocupacao">
      <div className="ocupacao__linha">
        <span>
          <strong>{ocupadas}</strong>/{capacidade} vagas
        </span>
        <span>{percentual}%</span>
      </div>
      <div
        className="ocupacao__trilha"
        role="progressbar"
        aria-valuenow={ocupadas}
        aria-valuemin={0}
        aria-valuemax={capacidade}
        aria-label={`Ocupação: ${ocupadas} de ${capacidade} vagas`}
      >
        <div className={`ocupacao__preenchimento ocupacao__preenchimento--${faixa}`} style={{ width: `${Math.min(percentual, 100)}%` }} />
      </div>
    </div>
  );
}
