"use client"

import { useMemo, useRef, useState } from "react"
import {
  CircleAlertIcon,
  EyeIcon,
  HeartPulseIcon,
  type LucideIcon,
  SearchIcon,
  TicketCheckIcon,
  UsersIcon,
} from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Paginacion } from "@/components/portal/paginacion"
import { usePacientesTriaje } from "@/hooks/use-triaje"
import { mensajeDeError } from "@/lib/api/http"
import type { EtapaTriaje, PacienteDelDia } from "@/lib/api/types"
import { normalizar } from "@/lib/format"

const POR_PAGINA = 10

// Los que no asistieron solo aparecen en "Todos".
type FiltroEtapa = Exclude<EtapaTriaje, "NO_ASISTIO"> | "TODOS"

const FILTROS: { valor: FiltroEtapa; texto: string; vacio: string }[] = [
  {
    valor: "EN_ESPERA",
    texto: "En espera",
    vacio: "Nadie espera triaje ahora. Cuando registres la llegada de un paciente, aparecerá aquí.",
  },
  { valor: "CON_TRIAJE", texto: "Con triaje", vacio: "Aún no hay pacientes con el triaje de hoy." },
  { valor: "POR_LLEGAR", texto: "Por llegar", vacio: "Ya llegaron todos los pacientes con cita hoy." },
  { valor: "ATENDIDO", texto: "Atendidos", vacio: "Los doctores aún no terminan ninguna consulta hoy." },
  { valor: "TODOS", texto: "Todos", vacio: "No hay citas para hoy." },
]

const ETAPAS: Record<
  EtapaTriaje,
  { texto: string; variant: "warning" | "success" | "outline" | "secondary" | "destructive" }
> = {
  EN_ESPERA: { texto: "Espera triaje", variant: "warning" },
  CON_TRIAJE: { texto: "Listo para la consulta", variant: "success" },
  POR_LLEGAR: { texto: "Por llegar", variant: "outline" },
  ATENDIDO: { texto: "Atendido", variant: "secondary" },
  NO_ASISTIO: { texto: "No asistió", variant: "destructive" },
}

const ACCIONES: Partial<Record<EtapaTriaje, { texto: string; Icono: LucideIcon; principal?: boolean }>> = {
  EN_ESPERA: { texto: "Tomar triaje", Icono: HeartPulseIcon, principal: true },
  CON_TRIAJE: { texto: "Ver o actualizar", Icono: HeartPulseIcon },
  POR_LLEGAR: { texto: "Registrar llegada", Icono: TicketCheckIcon },
  ATENDIDO: { texto: "Ver ficha", Icono: EyeIcon },
}

function PacienteItem({ paciente: p, onAbrir }: { paciente: PacienteDelDia; onAbrir: (idCita: number) => void }) {
  const etapa = ETAPAS[p.etapa]
  const accion = ACCIONES[p.etapa]
  const momentos = [p.llegada ? `llegó ${p.llegada}` : null, p.triaje ? `triaje ${p.triaje}` : null]
    .filter(Boolean)
    .join(" · ")

  return (
    <div className="@container">
      <div className="flex flex-col gap-3 py-4 @xl:flex-row @xl:items-center @xl:justify-between @xl:gap-6">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex w-[4.5rem] shrink-0 flex-col items-center gap-0.5 rounded-xl bg-secondary px-2 py-2 text-center">
            <span className="text-lg leading-tight font-bold tabular-nums">{p.horaInicio}</span>
            <span className="font-mono text-xs text-muted-foreground">{p.numeroTicket}</span>
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold">{p.paciente}</span>
              <Badge variant={etapa.variant}>{etapa.texto}</Badge>
            </div>
            <span className="text-sm text-muted-foreground">
              DNI {p.dniPaciente} · {p.especialidad} con {p.doctor}
            </span>
            <span className="text-sm text-muted-foreground">
              {p.consultorio}
              {momentos ? ` · ${momentos}` : ""}
            </span>
          </div>
        </div>
        {accion ? (
          <Button
            variant={accion.principal ? "default" : "outline"}
            className="h-11 w-full shrink-0 @xl:w-auto"
            onClick={() => onAbrir(p.idCita)}
          >
            <accion.Icono data-icon="inline-start" />
            {accion.texto}
            <span className="sr-only"> de {p.paciente}</span>
          </Button>
        ) : null}
      </div>
    </div>
  )
}

// Pacientes con cita hoy, en orden de hora: quién espera triaje, quién ya lo tiene y quién aún no llega.
export function PacientesTriajeCard({ onAbrir }: { onAbrir: (idCita: number) => void }) {
  const { data, error, isLoading } = usePacientesTriaje()
  const [filtro, setFiltro] = useState<FiltroEtapa>("EN_ESPERA")
  const [busqueda, setBusqueda] = useState("")
  const [pagina, setPagina] = useState(1)
  const lista = useRef<HTMLDivElement>(null)

  // La búsqueda acota la lista; los conteos de cada etapa salen de ese resultado.
  const acotados = useMemo(() => {
    const termino = normalizar(busqueda.trim())
    return (data ?? []).filter(
      (p) =>
        !termino ||
        normalizar(`${p.paciente} ${p.dniPaciente} ${p.numeroTicket} ${p.doctor} ${p.especialidad}`).includes(termino)
    )
  }, [data, busqueda])
  const filtrados = filtro === "TODOS" ? acotados : acotados.filter((p) => p.etapa === filtro)
  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const actual = Math.min(pagina, paginas)
  const desde = (actual - 1) * POR_PAGINA
  const visibles = filtrados.slice(desde, desde + POR_PAGINA)
  const vacio = busqueda.trim()
    ? "Ningún paciente de esta lista coincide con la búsqueda."
    : FILTROS.find((f) => f.valor === filtro)?.vacio

  function irAPagina(numero: number) {
    setPagina(numero)
    lista.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const resumen = isLoading
    ? "Cargando pacientes…"
    : filtrados.length === 0
      ? "Sin pacientes en esta lista."
      : `${filtrados.length} ${filtrados.length === 1 ? "paciente" : "pacientes"}${
          paginas > 1 ? ` · mostrando ${desde + 1}–${desde + visibles.length}` : ""
        }`

  return (
    <Card ref={lista} className="scroll-mt-32">
      <CardHeader>
        <CardTitle className="font-semibold">Pacientes con cita hoy</CardTitle>
        <CardDescription role="status">{resumen}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col gap-3">
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={2}
            aria-label="Etapa del paciente"
            className="flex-wrap justify-start"
            value={filtro}
            onValueChange={(valor) => {
              if (!valor) return
              setFiltro(valor as FiltroEtapa)
              setPagina(1)
            }}
          >
            {FILTROS.map(({ valor, texto }) => (
              <ToggleGroupItem key={valor} value={valor} className="h-11 px-4">
                {texto}
                <span className="text-muted-foreground tabular-nums">
                  {valor === "TODOS" ? acotados.length : acotados.filter((p) => p.etapa === valor).length}
                </span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          <Field>
            <FieldLabel htmlFor="buscar-paciente" className="sr-only">
              Buscar paciente
            </FieldLabel>
            <div className="relative">
              <SearchIcon
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="buscar-paciente"
                type="search"
                placeholder="Nombre, DNI, ticket o doctor"
                className="h-11 pl-9"
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value)
                  setPagina(1)
                }}
              />
            </div>
          </Field>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        ) : error ? (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertDescription>{mensajeDeError(error)}</AlertDescription>
          </Alert>
        ) : visibles.length === 0 ? (
          <Empty className="border border-dashed p-6">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <UsersIcon />
              </EmptyMedia>
              <EmptyTitle>Sin pacientes</EmptyTitle>
              <EmptyDescription>{vacio}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul aria-label="Pacientes" className="flex flex-col">
            {visibles.map((p, i) => (
              <li key={p.idCita} className="flex flex-col">
                {i > 0 ? <Separator /> : null}
                <PacienteItem paciente={p} onAbrir={onAbrir} />
              </li>
            ))}
          </ul>
        )}

        <Paginacion actual={actual} paginas={paginas} etiqueta="Páginas de pacientes" onCambiar={irAPagina} />
      </CardContent>
    </Card>
  )
}
