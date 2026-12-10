"use client"

import { CircleCheckIcon, HeartPulseIcon, HourglassIcon, UsersIcon } from "lucide-react"

import { DatoHero } from "@/components/portal/hero-seccion"
import { usePacientesTriaje } from "@/hooks/use-triaje"
import type { EtapaTriaje } from "@/lib/api/types"

// Indicadores de la cabecera del portal de triaje: cómo va el día.
export function ResumenTriaje() {
  const { data } = usePacientesTriaje()
  const contar = (etapa: EtapaTriaje) => (data ? data.filter((p) => p.etapa === etapa).length : "…")

  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <DatoHero Icono={HourglassIcon} valor={contar("EN_ESPERA")} texto="Esperan triaje" />
      <DatoHero Icono={HeartPulseIcon} valor={contar("CON_TRIAJE")} texto="Con triaje" />
      <DatoHero Icono={UsersIcon} valor={contar("POR_LLEGAR")} texto="Por llegar" />
      <DatoHero Icono={CircleCheckIcon} valor={contar("ATENDIDO")} texto="Atendidos hoy" />
    </ul>
  )
}
