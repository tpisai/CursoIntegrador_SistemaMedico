"use client"

import { useState } from "react"
import { DownloadIcon } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { BotonConstanciaCambio, tieneConstanciaCambio } from "@/components/citas/boton-constancia-cambio"
import { EstadoSolicitudBadge } from "@/components/citas/estado-cita-badge"
import { descargarReferenciaSolicitud } from "@/lib/api/admin"
import { mensajeDeError } from "@/lib/api/http"
import type { ResponderSolicitudRequest, SolicitudAdmin, TipoSolicitud } from "@/lib/api/types"
import { guardarArchivo } from "@/lib/descargar"
import { formatDiaHora, formatMomento } from "@/lib/format"

export const NOMBRE_TIPO_SOLICITUD: Record<TipoSolicitud, string> = {
  CAMBIO_HORARIO: "Cambio de fecha",
  DERIVACION: "Derivación",
}

const TEXTO_APROBAR: Record<TipoSolicitud, string> = {
  CAMBIO_HORARIO: "Aprobar y avisar al paciente",
  DERIVACION: "Aprobar y notificar",
}

/** Una solicitud del personal médico: sus datos, la respuesta de administración si ya la tiene y sus acciones. */
export function SolicitudAdminItem({
  solicitud: s,
  mostrarTipo = false,
  onResponder,
}: {
  solicitud: SolicitudAdmin
  // El historial mezcla los dos tipos; en el inicio cada tarjeta ya es de un solo tipo.
  mostrarTipo?: boolean
  onResponder: (decision: ResponderSolicitudRequest["decision"]) => void
}) {
  const [descargando, setDescargando] = useState(false)
  const respondida = s.estado !== "PENDIENTE" && (s.fechaRespuesta !== null || s.respuestaAdmin !== null)

  async function descargarReferencia(idAtencion: number) {
    setDescargando(true)
    try {
      guardarArchivo(await descargarReferenciaSolicitud(s.idSolicitud), `referencia-${idAtencion}.pdf`)
    } catch (error) {
      toast.error(mensajeDeError(error))
    } finally {
      setDescargando(false)
    }
  }

  // En una tarjeta angosta (el inicio) los botones van debajo del texto; en el historial, a la derecha.
  return (
    <div className="@container">
      <div className="flex flex-col gap-3 py-4 @3xl:flex-row @3xl:items-center @3xl:justify-between">
        <div className="flex min-w-0 flex-col gap-1 text-sm">
          <span className="flex flex-wrap items-center gap-2 font-semibold">
            {s.doctor} · {s.especialidad}
            {mostrarTipo ? <Badge variant="outline">{NOMBRE_TIPO_SOLICITUD[s.tipo]}</Badge> : null}
            <EstadoSolicitudBadge estado={s.estado} />
          </span>
          <span className="text-muted-foreground">
            {s.paciente} (DNI {s.dniPaciente}) · {formatDiaHora(s.fechaCita, s.horaCita)}
          </span>
          {s.detalle ? <span className="text-xs text-muted-foreground">{s.detalle}</span> : null}
          <span className="text-xs text-muted-foreground">Motivo: {s.motivo}</span>
          <span className="text-xs text-muted-foreground">Solicitada el {formatMomento(s.fechaSolicitud)}</span>
          {s.tipo === "DERIVACION" && s.idAtencion === null && s.estado !== "RECHAZADA" ? (
            <span className="text-xs text-muted-foreground">
              La referencia en PDF estará disponible cuando se registre la atención.
            </span>
          ) : null}
          {respondida ? (
            <p className="mt-1 flex flex-col gap-0.5 rounded-lg bg-muted/60 px-3 py-2 text-xs">
              <span className="font-medium">
                Respondida{s.revisor ? ` por ${s.revisor}` : ""}
                {s.fechaRespuesta ? ` el ${formatMomento(s.fechaRespuesta)}` : ""}
              </span>
              {s.respuestaAdmin ? <span className="text-muted-foreground">{s.respuestaAdmin}</span> : null}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {s.estado === "PENDIENTE" ? (
            <>
              <Button size="sm" onClick={() => onResponder("APROBAR")}>
                {TEXTO_APROBAR[s.tipo]}
              </Button>
              <Button size="sm" variant="destructive" onClick={() => onResponder("RECHAZAR")}>
                Rechazar
              </Button>
            </>
          ) : tieneConstanciaCambio(s.tipo, s.estado) ? (
            <BotonConstanciaCambio idSolicitud={s.idSolicitud} />
          ) : null}
          {s.tipo === "DERIVACION" && s.idAtencion !== null ? (
            <Button
              size="sm"
              variant="outline"
              disabled={descargando}
              onClick={() => {
                if (s.idAtencion !== null) void descargarReferencia(s.idAtencion)
              }}
            >
              {descargando ? <Spinner className="mr-1.5 size-4" /> : <DownloadIcon className="mr-1.5 size-4" />}
              Descargar referencia PDF
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
