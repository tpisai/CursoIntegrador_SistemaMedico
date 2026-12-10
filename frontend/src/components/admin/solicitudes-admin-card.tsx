"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRightIcon, CircleAlertIcon, InboxIcon } from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { type Respuesta, ResponderSolicitudDialog } from "@/components/admin/responder-solicitud-dialog"
import { SolicitudAdminItem } from "@/components/admin/solicitud-admin-item"
import { useSolicitudesAdmin } from "@/hooks/use-admin"
import { mensajeDeError } from "@/lib/api/http"
import type { TipoSolicitud } from "@/lib/api/types"

const TEXTOS: Record<TipoSolicitud, { titulo: string; descripcion: string; vacio: string }> = {
  CAMBIO_HORARIO: {
    titulo: "Cambios de fecha por responder",
    descripcion:
      "Al aprobar, el paciente elige el nuevo horario en su portal; la constancia queda disponible para descargar.",
    vacio: "No hay cambios de fecha por revisar.",
  },
  DERIVACION: {
    titulo: "Derivaciones por responder",
    descripcion: "Aprueba o rechaza las derivaciones solicitadas por los doctores hacia otros centros hospitalarios.",
    vacio: "No hay derivaciones por revisar.",
  },
}

/** Panel de inicio: solo las solicitudes pendientes de un tipo. El historial completo está en Solicitudes. */
export function SolicitudesAdminCard({ tipo }: { tipo: TipoSolicitud }) {
  const { data, error, isLoading } = useSolicitudesAdmin({ soloPendientes: true })
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null)
  const solicitudes = data?.filter((s) => s.tipo === tipo)
  const textos = TEXTOS[tipo]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 font-semibold">
          {textos.titulo}
          {solicitudes?.length ? <Badge variant="warning">{solicitudes.length}</Badge> : null}
        </CardTitle>
        <CardDescription>{textos.descripcion}</CardDescription>
        <CardAction>
          <Button asChild variant="ghost" className="h-11 text-primary sm:h-8">
            <Link href={`/admin/solicitudes?tipo=${tipo}`}>
              Ver historial
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-24" />
        ) : error ? (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertDescription>{mensajeDeError(error)}</AlertDescription>
          </Alert>
        ) : !solicitudes?.length ? (
          <Empty className="border border-dashed p-6">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <InboxIcon />
              </EmptyMedia>
              <EmptyTitle>Todo al día</EmptyTitle>
              <EmptyDescription>{textos.vacio}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col">
            {solicitudes.map((s, i) => (
              <li key={s.idSolicitud} className="flex flex-col">
                {i > 0 ? <Separator /> : null}
                <SolicitudAdminItem
                  solicitud={s}
                  onResponder={(decision) => setRespuesta({ solicitud: s, decision, abierto: true })}
                />
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <ResponderSolicitudDialog
        respuesta={respuesta}
        onCerrar={() => setRespuesta((r) => r && { ...r, abierto: false })}
      />
    </Card>
  )
}
