import type { ViagemStatus } from "../types";

const rotulos: Record<ViagemStatus, string> = {
  ABERTA: "ABERTA",
  LOTADA: "LOTADA",
  EM_TRANSITO: "EM TRÂNSITO",
  CONCLUIDA: "CONCLUÍDA",
  CANCELADA: "CANCELADA",
};

export function StatusBadge({ status }: { status: ViagemStatus }) {
  return <span className={`badge badge--${status.toLowerCase()}`}>{rotulos[status]}</span>;
}
