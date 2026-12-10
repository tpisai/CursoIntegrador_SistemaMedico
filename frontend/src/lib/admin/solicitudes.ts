import type { EstadoSolicitud, TipoSolicitud } from "@/lib/api/types"

// Filtros del historial de solicitudes (/admin/solicitudes). Viven aquí y no en el componente cliente
// porque la página del servidor también los usa para leer la URL.

export type FiltroEstado = EstadoSolicitud | "TODAS"
export type FiltroTipo = TipoSolicitud | "TODOS"

export const ESTADOS_FILTRO: { valor: FiltroEstado; texto: string }[] = [
  { valor: "TODAS", texto: "Todas" },
  { valor: "PENDIENTE", texto: "Pendientes" },
  { valor: "APROBADA", texto: "Aprobadas" },
  { valor: "RECHAZADA", texto: "Rechazadas" },
  { valor: "RESUELTA", texto: "Resueltas" },
]

export const TIPOS_FILTRO: { valor: FiltroTipo; texto: string }[] = [
  { valor: "TODOS", texto: "Todos los tipos" },
  { valor: "CAMBIO_HORARIO", texto: "Cambios de fecha" },
  { valor: "DERIVACION", texto: "Derivaciones" },
]

/** Valor de la URL si es una de las opciones; si no, la opción por defecto. */
export function opcionDeFiltro<T extends string>(
  valor: string | string[] | undefined,
  opciones: { valor: T }[],
  porDefecto: T
): T {
  return opciones.find((o) => o.valor === valor)?.valor ?? porDefecto
}
