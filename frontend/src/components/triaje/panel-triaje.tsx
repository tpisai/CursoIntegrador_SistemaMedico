"use client"

import { useState } from "react"
import { TicketCheckIcon, UsersIcon } from "lucide-react"

import { PacientesTriajeCard } from "@/components/triaje/pacientes-triaje-card"
import { TriajeDialog } from "@/components/triaje/triaje-dialog"
import { ValidarTicketCard } from "@/components/triaje/validar-ticket-card"
import { TituloSeccion } from "@/components/portal/titulo-seccion"

// El paciente llega con su ticket, espera en la lista y pasa al triaje; la ficha se abre en un diálogo.
export function PanelTriaje() {
  const [ficha, setFicha] = useState<{ idCita: number; vez: number; abierto: boolean } | null>(null)

  function abrir(idCita: number) {
    setFicha((f) => ({ idCita, vez: (f?.vez ?? 0) + 1, abierto: true }))
  }

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-[400px_minmax(0,1fr)]">
        <section aria-labelledby="titulo-llegada" className="flex flex-col gap-5">
          <TituloSeccion
            id="titulo-llegada"
            Icono={TicketCheckIcon}
            titulo="Llegada del paciente"
            texto="Valida el ticket que presenta al llegar."
          />
          <div id="validar-ticket" className="scroll-mt-32">
            <ValidarTicketCard onTomarTriaje={abrir} />
          </div>
        </section>
        <section aria-labelledby="titulo-pacientes" className="flex flex-col gap-5">
          <TituloSeccion
            id="titulo-pacientes"
            Icono={UsersIcon}
            titulo="Pacientes de hoy"
            texto="En orden de cita. La lista se actualiza sola."
          />
          <PacientesTriajeCard onAbrir={abrir} />
        </section>
      </div>

      {ficha ? (
        <TriajeDialog
          idCita={ficha.idCita}
          vez={ficha.vez}
          abierto={ficha.abierto}
          onOpenChange={(abierto) => setFicha((f) => f && { ...f, abierto })}
        />
      ) : null}
    </>
  )
}
