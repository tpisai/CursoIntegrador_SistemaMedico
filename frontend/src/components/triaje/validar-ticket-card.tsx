"use client"

import { useState, useTransition } from "react"
import {
  CircleAlertIcon,
  CircleCheckIcon,
  HeartPulseIcon,
  SearchIcon,
  TicketCheckIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { toast } from "sonner"
import { useSWRConfig } from "swr"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { EstadoCitaBadge } from "@/components/citas/estado-cita-badge"
import { mensajeDeError } from "@/lib/api/http"
import { consultarTicket, esClaveDeTriaje, validarTicket } from "@/lib/api/triaje"
import type { ResultadoTicket, TicketRecepcion } from "@/lib/api/types"
import { formatDiaHora } from "@/lib/format"

const AVISOS: Record<ResultadoTicket, { titulo: string; variant: "brand" | "warning" | "destructive" }> = {
  VALIDO: { titulo: "Ticket válido", variant: "brand" },
  YA_VALIDADO: { titulo: "Llegada registrada", variant: "brand" },
  OTRO_DIA: { titulo: "No le corresponde el turno", variant: "warning" },
  NO_ACTIVA: { titulo: "Cita no vigente", variant: "destructive" },
}

// RF-12: triaje busca el número que presenta el paciente, registra su llegada y después le toma el triaje.
export function ValidarTicketCard({ onTomarTriaje }: { onTomarTriaje: (idCita: number) => void }) {
  const { mutate } = useSWRConfig()
  const [numero, setNumero] = useState("")
  const [errorCampo, setErrorCampo] = useState<string | null>(null)
  const [errorApi, setErrorApi] = useState<string | null>(null)
  const [ticket, setTicket] = useState<TicketRecepcion | null>(null)
  // La llegada se registró recién desde esta tarjeta (no en una visita anterior).
  const [recien, setRecien] = useState(false)
  const [buscando, startBuscar] = useTransition()
  const [validando, startValidar] = useTransition()

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const valor = numero.trim()
    if (!valor) {
      setErrorCampo("Escribe el número de ticket, por ejemplo A-0154.")
      return
    }
    setErrorApi(null)
    setTicket(null)
    setRecien(false)
    startBuscar(async () => {
      try {
        setTicket(await consultarTicket(valor))
      } catch (error) {
        setErrorApi(mensajeDeError(error))
      }
    })
  }

  function validar() {
    if (!ticket) return
    startValidar(async () => {
      try {
        const validado = await validarTicket(ticket.numeroTicket)
        setTicket(validado)
        setRecien(true)
        toast.success(`Llegada de ${validado.paciente} registrada. Se avisó a ${validado.doctor}.`)
        void mutate(esClaveDeTriaje)
      } catch (error) {
        setErrorApi(mensajeDeError(error))
      }
    })
  }

  const aviso = ticket ? AVISOS[ticket.resultado] : null
  const mensaje =
    ticket && recien && ticket.validadoEn
      ? `Llegada registrada a las ${ticket.validadoEn.slice(11, 16)}. Toma su triaje; después pasa a ${ticket.consultorio}.`
      : ticket?.mensaje

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-semibold">Validar ticket</CardTitle>
        <CardDescription>
          Escribe el número que presenta el paciente al llegar. Con la llegada registrada pasa a la lista de espera del
          triaje.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup className="gap-4">
          <form onSubmit={onSubmit} noValidate className="flex items-start gap-2">
            <Field data-invalid={!!errorCampo} className="flex-1">
              <FieldLabel htmlFor="ticket-numero" className="sr-only">
                Número de ticket
              </FieldLabel>
              <Input
                id="ticket-numero"
                placeholder="A-0154"
                autoComplete="off"
                className="h-11 font-mono uppercase"
                aria-invalid={!!errorCampo}
                value={numero}
                onChange={(e) => {
                  setNumero(e.target.value)
                  setErrorCampo(null)
                }}
              />
              <FieldError>{errorCampo}</FieldError>
            </Field>
            <Button type="submit" size="lg" className="h-11" disabled={buscando}>
              {buscando ? <Spinner data-icon="inline-start" /> : <SearchIcon data-icon="inline-start" />}
              Buscar
            </Button>
          </form>

          {errorApi ? (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertDescription>{errorApi}</AlertDescription>
            </Alert>
          ) : null}

          {ticket && aviso ? (
            <>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 rounded-lg border p-4 text-sm">
                <dt className="text-muted-foreground">Ticket</dt>
                <dd className="flex items-center gap-2 font-mono font-semibold">
                  {ticket.numeroTicket}
                  <EstadoCitaBadge estado={ticket.estado} />
                </dd>
                <dt className="text-muted-foreground">Paciente</dt>
                <dd>
                  {ticket.paciente} · DNI {ticket.dniPaciente}
                </dd>
                <dt className="text-muted-foreground">Cita</dt>
                <dd>
                  {ticket.especialidad} · {ticket.doctor}
                </dd>
                <dt className="text-muted-foreground">Fecha</dt>
                <dd>{formatDiaHora(ticket.fecha, ticket.horaInicio)}</dd>
                <dt className="text-muted-foreground">Lugar</dt>
                <dd>{ticket.consultorio}</dd>
              </dl>

              <Alert variant={aviso.variant} role="status">
                {ticket.resultado === "VALIDO" || ticket.resultado === "YA_VALIDADO" ? (
                  <CircleCheckIcon />
                ) : (
                  <TriangleAlertIcon />
                )}
                <AlertTitle>{aviso.titulo}</AlertTitle>
                <AlertDescription>{mensaje}</AlertDescription>
              </Alert>

              {ticket.resultado === "VALIDO" ? (
                <Button size="xl" className="w-full" onClick={validar} disabled={validando}>
                  {validando ? <Spinner data-icon="inline-start" /> : <TicketCheckIcon data-icon="inline-start" />}
                  Registrar llegada
                </Button>
              ) : ticket.resultado === "YA_VALIDADO" ? (
                <Button size="xl" className="w-full" onClick={() => onTomarTriaje(ticket.idCita)}>
                  <HeartPulseIcon data-icon="inline-start" />
                  Tomar triaje
                </Button>
              ) : null}
            </>
          ) : null}
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
