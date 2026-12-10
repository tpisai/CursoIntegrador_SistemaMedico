import type { Metadata } from "next"
import Link from "next/link"
import { HeartPulseIcon, TicketCheckIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { FechaHoy } from "@/components/portal/fecha-hoy"
import { HeroSeccion } from "@/components/portal/hero-seccion"
import { Saludo } from "@/components/portal/saludo"
import { PanelTriaje } from "@/components/triaje/panel-triaje"
import { ResumenTriaje } from "@/components/triaje/resumen-triaje"

export const metadata: Metadata = {
  title: "Triaje",
}

// Portal del personal de triaje: valida el ticket del paciente (RF-12) y registra sus signos vitales.
export default function TriajePage() {
  return (
    <>
      <HeroSeccion
        etiqueta="Triaje"
        titulo={<Saludo />}
        descripcion={
          <>
            Hoy es <FechaHoy />. Valida el ticket de cada paciente que llega y toma sus signos vitales: el doctor los
            verá al iniciar la consulta.
          </>
        }
        Icono={HeartPulseIcon}
        pie={<ResumenTriaje />}
      >
        <Button asChild size="xl" variant="lime" className="rounded-full xl:hidden">
          <Link href="#validar-ticket">
            <TicketCheckIcon data-icon="inline-start" />
            Validar ticket
          </Link>
        </Button>
      </HeroSeccion>

      <PanelTriaje />
    </>
  )
}
