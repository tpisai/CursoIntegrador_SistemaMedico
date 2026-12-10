"use client"

import { useMemo, useRef, useState } from "react"
import {
  CalendarCheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  CircleXIcon,
  ClipboardListIcon,
  HourglassIcon,
  InboxIcon,
  SearchIcon,
} from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { type Respuesta, ResponderSolicitudDialog } from "@/components/admin/responder-solicitud-dialog"
import { SolicitudAdminItem } from "@/components/admin/solicitud-admin-item"
import { DatoHero, HeroSeccion } from "@/components/portal/hero-seccion"
import { useSolicitudesAdmin } from "@/hooks/use-admin"
import { mensajeDeError } from "@/lib/api/http"
import { ESTADOS_FILTRO, type FiltroEstado, type FiltroTipo, TIPOS_FILTRO } from "@/lib/admin/solicitudes"
import type { EstadoSolicitud, SolicitudAdmin } from "@/lib/api/types"

const POR_PAGINA = 10

/** Minúsculas y sin tildes, para que "quispe" encuentre a "Quispe" y "jose" a "José". */
function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
}

function contar(solicitudes: SolicitudAdmin[] | undefined, estado: EstadoSolicitud) {
  return solicitudes ? solicitudes.filter((s) => s.estado === estado).length : "…"
}

// RF-17 y RF-18: todas las solicitudes del personal médico, con filtros e historial de respuestas.
export function SolicitudesAdmin({
  estadoInicial,
  tipoInicial,
}: {
  estadoInicial: FiltroEstado
  tipoInicial: FiltroTipo
}) {
  const { data, error, isLoading } = useSolicitudesAdmin()
  const [estado, setEstado] = useState(estadoInicial)
  const [tipo, setTipo] = useState(tipoInicial)
  const [busqueda, setBusqueda] = useState("")
  const [pagina, setPagina] = useState(1)
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null)
  const lista = useRef<HTMLDivElement>(null)

  // El tipo y la búsqueda acotan la lista; los conteos de cada estado salen de ese resultado.
  const acotadas = useMemo(() => {
    const termino = normalizar(busqueda.trim())
    return (data ?? []).filter(
      (s) =>
        (tipo === "TODOS" || s.tipo === tipo) &&
        (!termino || normalizar(`${s.paciente} ${s.dniPaciente} ${s.doctor} ${s.especialidad}`).includes(termino))
    )
  }, [data, tipo, busqueda])
  const filtradas = estado === "TODAS" ? acotadas : acotadas.filter((s) => s.estado === estado)
  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA))
  const actual = Math.min(pagina, paginas)
  const desde = (actual - 1) * POR_PAGINA
  const visibles = filtradas.slice(desde, desde + POR_PAGINA)

  function irAPagina(numero: number) {
    setPagina(numero)
    lista.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const resumen = isLoading
    ? "Cargando solicitudes…"
    : filtradas.length === 0
      ? "Sin solicitudes con estos filtros."
      : `${filtradas.length} ${filtradas.length === 1 ? "solicitud" : "solicitudes"} · mostrando ${desde + 1}–${desde + visibles.length}`

  return (
    <>
      <HeroSeccion
        etiqueta="Administración"
        titulo="Solicitudes del personal médico"
        descripcion="Responde los cambios de fecha y las derivaciones que piden los doctores y revisa el historial de las que ya se respondieron."
        Icono={ClipboardListIcon}
        pie={
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <DatoHero Icono={HourglassIcon} valor={contar(data, "PENDIENTE")} texto="Pendientes" />
            <DatoHero Icono={CircleCheckIcon} valor={contar(data, "APROBADA")} texto="Aprobadas" />
            <DatoHero Icono={CircleXIcon} valor={contar(data, "RECHAZADA")} texto="Rechazadas" />
            <DatoHero Icono={CalendarCheckIcon} valor={contar(data, "RESUELTA")} texto="Resueltas por el paciente" />
          </ul>
        }
      />

      <Card ref={lista} className="scroll-mt-32">
        <CardHeader>
          <CardTitle className="font-semibold">Historial de solicitudes</CardTitle>
          <CardDescription role="status">{resumen}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-3">
            <ToggleGroup
              type="single"
              variant="outline"
              spacing={2}
              aria-label="Estado de la solicitud"
              className="flex-wrap justify-start"
              value={estado}
              onValueChange={(valor) => {
                if (!valor) return
                setEstado(valor as FiltroEstado)
                setPagina(1)
              }}
            >
              {ESTADOS_FILTRO.map(({ valor, texto }) => (
                <ToggleGroupItem key={valor} value={valor} className="h-11 px-4">
                  {texto}
                  <span className="text-muted-foreground tabular-nums">
                    {valor === "TODAS" ? acotadas.length : acotadas.filter((s) => s.estado === valor).length}
                  </span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <ToggleGroup
                type="single"
                variant="outline"
                spacing={2}
                aria-label="Tipo de solicitud"
                className="flex-wrap justify-start"
                value={tipo}
                onValueChange={(valor) => {
                  if (!valor) return
                  setTipo(valor as FiltroTipo)
                  setPagina(1)
                }}
              >
                {TIPOS_FILTRO.map(({ valor, texto }) => (
                  <ToggleGroupItem key={valor} value={valor} className="h-11 px-4">
                    {texto}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>

              <Field className="lg:ml-auto lg:w-80">
                <FieldLabel htmlFor="buscar-solicitud" className="sr-only">
                  Buscar solicitud
                </FieldLabel>
                <div className="relative">
                  <SearchIcon
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="buscar-solicitud"
                    type="search"
                    placeholder="Buscar por paciente, DNI o doctor"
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
          </div>

          {isLoading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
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
                  <InboxIcon />
                </EmptyMedia>
                <EmptyTitle>Sin solicitudes</EmptyTitle>
                <EmptyDescription>No hay solicitudes con estos filtros. Prueba con otro estado o tipo.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul aria-label="Solicitudes" className="flex flex-col">
              {visibles.map((s, i) => (
                <li key={s.idSolicitud} className="flex flex-col">
                  {i > 0 ? <Separator /> : null}
                  <SolicitudAdminItem
                    solicitud={s}
                    mostrarTipo={tipo === "TODOS"}
                    onResponder={(decision) => setRespuesta({ solicitud: s, decision, abierto: true })}
                  />
                </li>
              ))}
            </ul>
          )}

          {paginas > 1 ? (
            <nav aria-label="Páginas del historial" className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-muted-foreground">
                Página {actual} de {paginas}
              </span>
              <div className="flex gap-2">
                <Button variant="outline" className="h-11" disabled={actual === 1} onClick={() => irAPagina(actual - 1)}>
                  <ChevronLeftIcon data-icon="inline-start" />
                  Anterior
                </Button>
                <Button
                  variant="outline"
                  className="h-11"
                  disabled={actual === paginas}
                  onClick={() => irAPagina(actual + 1)}
                >
                  Siguiente
                  <ChevronRightIcon data-icon="inline-end" />
                </Button>
              </div>
            </nav>
          ) : null}
        </CardContent>
      </Card>

      <ResponderSolicitudDialog
        respuesta={respuesta}
        onCerrar={() => setRespuesta((r) => r && { ...r, abierto: false })}
      />
    </>
  )
}
