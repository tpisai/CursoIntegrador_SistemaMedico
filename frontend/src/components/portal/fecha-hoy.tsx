"use client"

import { useState } from "react"

import { formatFechaLarga, toFechaISO } from "@/lib/format"

/** "martes 25 de noviembre", calculado en el navegador. */
export function FechaHoy() {
  const [hoy] = useState(() => toFechaISO(new Date()))
  return <>{formatFechaLarga(hoy).toLowerCase()}</>
}
