"use client"

import { useState, useTransition } from "react"
import { CircleAlertIcon, HeartPulseIcon, HistoryIcon, InfoIcon, TicketCheckIcon, TriangleAlertIcon } from "lucide-react"
import { toast } from "sonner"
import { useSWRConfig } from "swr"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { useDetalleTriaje } from "@/hooks/use-triaje"
import { mensajeDeError } from "@/lib/api/http"
import { esClaveDeTriaje, registrarTriaje, validarTicket } from "@/lib/api/triaje"
import type { DetalleTriaje, MedidaTriaje, RegistrarTriajeRequest } from "@/lib/api/types"
import { formatFecha, tieneAlergias, toFechaISO } from "@/lib/format"
import { aNumero, calcularImc, cuandoSeMidio, errorDeMedida, MEDIDAS } from "@/lib/triaje"
import { cn } from "@/lib/utils"

const SIN_VALORES: Record<MedidaTriaje, string> = {
  peso: "",
  talla: "",
  presionArterial: "",
  frecuenciaCardiaca: "",
  temperatura: "",
  saturacionOxigeno: "",
}

const SEXOS: Record<string, string> = { FEMENINO: "Femenino", MASCULINO: "Masculino" }

function UltimosTriajes({ detalle }: { detalle: DetalleTriaje }) {
  return (
    <section aria-labelledby="titulo-ultimos-triajes" className="flex flex-col gap-2">
      <h3 id="titulo-ultimos-triajes" className="text-sm font-semibold">
        Últimos triajes
      </h3>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Fecha</TableHead>
            {MEDIDAS.map((m) => (
              <TableHead key={m.clave} className="h-auto py-2 text-right leading-tight">
                {m.corta}
                <span className="block text-xs font-normal text-muted-foreground">{m.unidad}</span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {detalle.anteriores.map((t) => (
            <TableRow key={t.idTriaje}>
              <TableCell className="leading-tight">
                {formatFecha(t.fecha.slice(0, 10))}
                <span className="block text-xs text-muted-foreground">{t.fecha.slice(11, 16)}</span>
              </TableCell>
              {MEDIDAS.map((m) => (
                <TableCell
                  key={m.clave}
                  className={cn("text-right tabular-nums", t[m.clave].mantenida && "text-muted-foreground")}
                >
                  {t[m.clave].valor ?? "—"}
                  {t[m.clave].mantenida ? <span className="sr-only"> (se mantuvo)</span> : null}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="text-xs text-muted-foreground">En gris, los valores que se mantuvieron del triaje anterior.</p>
    </section>
  )
}

/** Datos del paciente, avisos y el formulario de signos vitales de una cita. */
function FichaTriaje({ detalle, onGuardado }: { detalle: DetalleTriaje; onGuardado: () => void }) {
  const { mutate } = useSWRConfig()
  const [valores, setValores] = useState(SIN_VALORES)
  const [mantener, setMantener] = useState<MedidaTriaje[]>([])
  const [errores, setErrores] = useState<Partial<Record<MedidaTriaje, string>>>({})
  // Al rehacer el triaje del mismo día se conservan las observaciones que ya se anotaron.
  const [observaciones, setObservaciones] = useState(() =>
    detalle.ultimo?.fecha.startsWith(toFechaISO(new Date())) ? (detalle.ultimo.observaciones ?? "") : ""
  )
  const [errorApi, setErrorApi] = useState<string | null>(null)
  const [guardando, startGuardar] = useTransition()
  const [llegando, startLlegada] = useTransition()
  const { paciente, ultimo } = detalle

  const hoy = toFechaISO(new Date())
  // Si el paciente olvidó su ticket, triaje puede registrar la llegada desde aquí tras verificar su DNI.
  const puedeLlegar =
    detalle.llegada === null &&
    detalle.fecha === hoy &&
    (detalle.estadoCita === "RESERVADA" || detalle.estadoCita === "CONFIRMADA")
  const triajeDeHoy = ultimo?.fecha.startsWith(hoy) ? ultimo.fecha.slice(11, 16) : null

  const anterior = (clave: MedidaTriaje) => ultimo?.[clave].valor ?? null
  const mantiene = (clave: MedidaTriaje) => mantener.includes(clave)

  function escribir(clave: MedidaTriaje, texto: string) {
    setValores((v) => ({ ...v, [clave]: texto }))
    setErrores((e) => ({ ...e, [clave]: undefined }))
  }

  function alternarMantener(clave: MedidaTriaje, marcar: boolean) {
    setMantener((m) => (marcar ? [...m, clave] : m.filter((c) => c !== clave)))
    setErrores((e) => ({ ...e, [clave]: undefined }))
  }

  // Marca Mantener en cada medida que quedó vacía y tiene un valor anterior.
  function mantenerVacias() {
    const vacias = MEDIDAS.map((m) => m.clave).filter(
      (clave) => !valores[clave].trim() && anterior(clave) !== null && !mantiene(clave)
    )
    setMantener((m) => [...m, ...vacias])
    setErrores((e) => Object.fromEntries(Object.entries(e).filter(([clave]) => !vacias.includes(clave as MedidaTriaje))))
  }

  // El IMC se calcula con lo que se ve en pantalla: lo escrito o lo que se mantiene.
  const numero = (clave: "peso" | "talla") =>
    mantiene(clave) ? Number(anterior(clave)) : errorDeMedida(clave, valores[clave]) ? NaN : aNumero(valores[clave])
  const imc = calcularImc(numero("peso"), numero("talla"))

  function registrarLlegada() {
    setErrorApi(null)
    startLlegada(async () => {
      try {
        const ticket = await validarTicket(detalle.numeroTicket)
        toast.success(`Llegada de ${ticket.paciente} registrada. Se avisó a ${ticket.doctor}.`)
        await mutate(esClaveDeTriaje)
      } catch (error) {
        setErrorApi(mensajeDeError(error))
      }
    })
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nuevos: Partial<Record<MedidaTriaje, string>> = {}
    const datos: RegistrarTriajeRequest = { mantener: MEDIDAS.map((m) => m.clave).filter(mantiene) }
    for (const m of MEDIDAS) {
      if (mantiene(m.clave)) continue
      const texto = valores[m.clave].trim()
      const error = texto
        ? errorDeMedida(m.clave, texto)
        : anterior(m.clave) !== null
          ? `Registra ${m.nombre} o marca «Mantener».`
          : `Registra ${m.nombre}.`
      if (error) nuevos[m.clave] = error
      else if (m.clave === "presionArterial") datos.presionArterial = texto
      else datos[m.clave] = aNumero(texto)
    }
    setErrores(nuevos)
    const primera = MEDIDAS.find((m) => nuevos[m.clave])
    if (primera) {
      document.getElementById(`triaje-${primera.clave}`)?.focus()
      return
    }

    setErrorApi(null)
    startGuardar(async () => {
      try {
        await registrarTriaje(detalle.idCita, { ...datos, observaciones: observaciones.trim() || undefined })
        toast.success(`Triaje de ${paciente.nombreCompleto} guardado. Se avisó a ${detalle.doctor}.`)
        void mutate(esClaveDeTriaje)
        onGuardado()
      } catch (error) {
        setErrorApi(mensajeDeError(error))
      }
    })
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-lg font-bold">Triaje de {paciente.nombreCompleto}</DialogTitle>
        <DialogDescription>
          {`Ticket ${detalle.numeroTicket} · cita de las ${detalle.horaInicio} con ${detalle.doctor} (${detalle.especialidad}), ${detalle.consultorio}.`}
        </DialogDescription>
      </DialogHeader>

      <ul aria-label="Datos del paciente" className="flex flex-wrap gap-2 text-sm">
        <li className="rounded-full bg-secondary px-3 py-1">DNI {paciente.dni}</li>
        {paciente.edad !== null ? (
          <li className="rounded-full bg-secondary px-3 py-1">
            {paciente.edad} {paciente.edad === 1 ? "año" : "años"}
          </li>
        ) : null}
        {paciente.sexo ? (
          <li className="rounded-full bg-secondary px-3 py-1">{SEXOS[paciente.sexo] ?? paciente.sexo}</li>
        ) : null}
        {paciente.numeroHistoria ? (
          <li className="rounded-full bg-secondary px-3 py-1">Historia {paciente.numeroHistoria}</li>
        ) : null}
        {detalle.llegada ? (
          <li className="rounded-full bg-secondary px-3 py-1">Llegó a las {detalle.llegada}</li>
        ) : null}
      </ul>

      {tieneAlergias(paciente.alergias) ? (
        <Alert variant="warning">
          <TriangleAlertIcon />
          <AlertTitle>Alergias</AlertTitle>
          <AlertDescription>{paciente.alergias}</AlertDescription>
        </Alert>
      ) : null}

      {detalle.motivo ? (
        <Alert variant="warning">
          <InfoIcon />
          <AlertTitle>Aún no se puede registrar el triaje</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <span>{detalle.motivo}</span>
            {puedeLlegar ? (
              <>
                <span>Si no trae su ticket, verifica su DNI y registra la llegada desde aquí.</span>
                <Button className="h-11 w-fit" onClick={registrarLlegada} disabled={llegando}>
                  {llegando ? <Spinner data-icon="inline-start" /> : <TicketCheckIcon data-icon="inline-start" />}
                  Registrar llegada
                </Button>
              </>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : triajeDeHoy ? (
        <Alert variant="brand">
          <InfoIcon />
          <AlertDescription>
            Ya tiene un triaje de hoy, de las {triajeDeHoy}. Si guardas otro, el doctor verá el más reciente.
          </AlertDescription>
        </Alert>
      ) : null}

      <form id="form-triaje" onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <FieldSet disabled={!detalle.puedeRegistrar} className="gap-4">
          <FieldLegend>Signos vitales</FieldLegend>
          <FieldDescription>
            Registra cada medida o marca «Mantener» para copiar la del último triaje, por ejemplo el peso y la talla
            que se toman cada una o dos semanas.
          </FieldDescription>
          {ultimo && detalle.puedeRegistrar ? (
            <Button type="button" variant="outline" className="h-11 w-full sm:w-fit" onClick={mantenerVacias}>
              <HistoryIcon data-icon="inline-start" />
              Mantener lo anterior en las vacías
            </Button>
          ) : null}

          <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
            {MEDIDAS.map((m) => {
              const previo = anterior(m.clave)
              const marcado = mantiene(m.clave)
              const error = errores[m.clave]
              return (
                <Field key={m.clave} data-invalid={!!error} className="gap-2">
                  <FieldLabel htmlFor={`triaje-${m.clave}`}>
                    {m.etiqueta} <span className="font-normal text-muted-foreground">({m.unidad})</span>
                  </FieldLabel>
                  <div className="relative">
                    <Input
                      id={`triaje-${m.clave}`}
                      inputMode={m.inputMode}
                      autoComplete="off"
                      placeholder={m.ejemplo}
                      className="h-11 pr-16 tabular-nums"
                      value={marcado ? (previo ?? "") : valores[m.clave]}
                      disabled={marcado}
                      aria-invalid={!!error}
                      onChange={(e) => escribir(m.clave, e.target.value)}
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground"
                    >
                      {m.unidad}
                    </span>
                  </div>
                  {previo !== null && ultimo ? (
                    <div className="flex items-start gap-2.5">
                      <Checkbox
                        id={`mantener-${m.clave}`}
                        className="mt-0.5"
                        checked={marcado}
                        onCheckedChange={(valor) => alternarMantener(m.clave, valor === true)}
                      />
                      <Label htmlFor={`mantener-${m.clave}`} className="flex-wrap gap-x-1.5 gap-y-0 leading-snug font-normal">
                        Mantener {previo} {m.unidad}
                        <span className="text-muted-foreground">({cuandoSeMidio(ultimo[m.clave].medidaEl)})</span>
                      </Label>
                    </div>
                  ) : (
                    <FieldDescription>Sin medida anterior.</FieldDescription>
                  )}
                  <FieldError>{error}</FieldError>
                </Field>
              )
            })}
          </div>

          {imc ? (
            <p className="text-sm text-muted-foreground">
              Índice de masa corporal (IMC):{" "}
              <span className="font-semibold text-foreground tabular-nums">{imc}</span>
            </p>
          ) : null}
        </FieldSet>

        <Field>
          <FieldLabel htmlFor="triaje-observaciones">Observaciones (opcional)</FieldLabel>
          <Textarea
            id="triaje-observaciones"
            rows={3}
            maxLength={1000}
            placeholder="Ej. Refiere dolor de cabeza desde ayer."
            disabled={!detalle.puedeRegistrar}
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
          />
          <FieldDescription>El doctor las verá junto con los signos vitales.</FieldDescription>
        </Field>

        {errorApi ? (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertDescription>{errorApi}</AlertDescription>
          </Alert>
        ) : null}
      </form>

      {detalle.anteriores.length > 0 ? <UltimosTriajes detalle={detalle} /> : null}

      {/* Fijo abajo: el contenido del diálogo tiene p-4, por eso -bottom-4. */}
      <DialogFooter className="sticky -bottom-4 z-10 bg-muted">
        <DialogClose asChild>
          <Button variant="outline" className="h-11">
            Cerrar
          </Button>
        </DialogClose>
        {detalle.puedeRegistrar ? (
          <Button type="submit" form="form-triaje" className="h-11" disabled={guardando}>
            {guardando ? <Spinner data-icon="inline-start" /> : <HeartPulseIcon data-icon="inline-start" />}
            Guardar triaje
          </Button>
        ) : null}
      </DialogFooter>
    </>
  )
}

/**
 * Triaje de una cita. Cada apertura empieza con el formulario limpio: `vez` cambia al abrirlo de nuevo.
 */
export function TriajeDialog({
  idCita,
  vez,
  abierto,
  onOpenChange,
}: {
  idCita: number
  vez: number
  abierto: boolean
  onOpenChange: (abierto: boolean) => void
}) {
  const { data: detalle, error } = useDetalleTriaje(idCita)

  return (
    <Dialog open={abierto} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto sm:max-w-2xl">
        {detalle && detalle.idCita === idCita ? (
          <FichaTriaje key={`${idCita}-${vez}`} detalle={detalle} onGuardado={() => onOpenChange(false)} />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">Triaje del paciente</DialogTitle>
              <DialogDescription>{error ? "No se pudo abrir la ficha." : "Cargando la ficha del paciente…"}</DialogDescription>
            </DialogHeader>
            {error ? (
              <Alert variant="destructive">
                <CircleAlertIcon />
                <AlertDescription>{mensajeDeError(error)}</AlertDescription>
              </Alert>
            ) : (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-8 w-2/3" />
                <Skeleton className="h-40" />
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
