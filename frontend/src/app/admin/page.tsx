import type { Metadata } from "next"
import Link from "next/link"
import {
  CalendarClockIcon,
  CalendarPlusIcon,
  ClipboardListIcon,
  GalleryHorizontalEndIcon,
  LayoutDashboardIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { AccesosAdmin } from "@/components/admin/accesos-admin"
import { CarruselResumenCard } from "@/components/admin/carrusel-resumen-card"
import { CrearHorariosCard } from "@/components/admin/crear-horarios-card"
import { ResumenKpis } from "@/components/admin/resumen-kpis"
import { SolicitudesAdminCard } from "@/components/admin/solicitudes-admin-card"
import { FechaHoy } from "@/components/portal/fecha-hoy"
import { HeroSeccion } from "@/components/portal/hero-seccion"
import { Saludo } from "@/components/portal/saludo"
import { TituloSeccion } from "@/components/portal/titulo-seccion"

export const metadata: Metadata = {
  title: "Panel de administración",
}

// Pantalla 04 · Panel de Administración del prototipo de Figma.
export default function PanelAdminPage() {
  return (
    <>
      <HeroSeccion
        etiqueta="Panel de administración"
        titulo={<Saludo />}
        descripcion={
          <>
            Hoy es <FechaHoy />. Gestiona los horarios, responde las solicitudes del personal médico y mantén
            informados a los pacientes.
          </>
        }
        Icono={LayoutDashboardIcon}
        pie={<ResumenKpis />}
      >
        <Button asChild size="xl" variant="lime" className="rounded-full">
          <Link href="#horarios">
            <CalendarPlusIcon data-icon="inline-start" />
            Crear horarios
          </Link>
        </Button>
        <Button
          asChild
          size="xl"
          variant="outline"
          className="rounded-full border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
        >
          <Link href="/admin/anuncios">
            <GalleryHorizontalEndIcon data-icon="inline-start" />
            Publicar banner
          </Link>
        </Button>
      </HeroSeccion>

      <AccesosAdmin />

      <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_440px]">
        <section aria-labelledby="titulo-solicitudes" className="flex flex-col gap-5">
          <TituloSeccion
            id="titulo-solicitudes"
            Icono={ClipboardListIcon}
            titulo="Solicitudes por responder"
            texto="Solo las pendientes. Las ya respondidas están en el historial de Solicitudes."
          />
          <SolicitudesAdminCard tipo="CAMBIO_HORARIO" />
          <SolicitudesAdminCard tipo="DERIVACION" />
        </section>
        <section aria-labelledby="titulo-agenda" className="flex flex-col gap-5">
          <TituloSeccion
            id="titulo-agenda"
            Icono={CalendarClockIcon}
            titulo="Agenda y comunicación"
            texto="Turnos disponibles y eventos del carrusel."
          />
          <div id="horarios" className="scroll-mt-32">
            <CrearHorariosCard />
          </div>
          <CarruselResumenCard />
        </section>
      </div>
    </>
  )
}
