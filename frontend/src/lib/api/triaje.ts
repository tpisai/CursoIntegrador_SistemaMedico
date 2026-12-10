import { request } from "./http"
import type { RegistrarTriajeRequest, SignosVitales, TicketRecepcion } from "./types"

// Rutas GET usadas como claves de SWR (ver src/hooks/use-triaje.ts).
export const rutasTriaje = {
  pacientes: "/triaje/pacientes",
  detalle: (idCita: number) => `/triaje/citas/${idCita}`,
}

/** Al validar un ticket o registrar un triaje se actualizan juntas la lista del día y el detalle abierto. */
export const esClaveDeTriaje = (clave: unknown) => typeof clave === "string" && clave.startsWith("/triaje/")

// RF-12: el personal de triaje busca el ticket que presenta el paciente y registra su llegada.
export function consultarTicket(numeroTicket: string) {
  return request<TicketRecepcion>("GET", `/triaje/tickets/${encodeURIComponent(numeroTicket)}`)
}

export function validarTicket(numeroTicket: string) {
  return request<TicketRecepcion>("POST", `/triaje/tickets/${encodeURIComponent(numeroTicket)}/validacion`)
}

export function registrarTriaje(idCita: number, datos: RegistrarTriajeRequest) {
  return request<SignosVitales>("POST", `/triaje/citas/${idCita}`, datos)
}
