"use client"

import useSWR from "swr"

import { rutasTriaje } from "@/lib/api/triaje"
import type { DetalleTriaje, PacienteDelDia } from "@/lib/api/types"

// Los pacientes llegan durante toda la mañana: la lista se refresca sola.
export function usePacientesTriaje() {
  return useSWR<PacienteDelDia[]>(rutasTriaje.pacientes, { refreshInterval: 30_000, revalidateOnFocus: true })
}

export function useDetalleTriaje(idCita: number | null) {
  return useSWR<DetalleTriaje>(idCita !== null ? rutasTriaje.detalle(idCita) : null)
}
