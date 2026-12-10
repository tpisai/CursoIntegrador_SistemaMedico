import type { Metadata } from "next"

import { SolicitudesAdmin } from "@/components/admin/solicitudes-admin"
import { ESTADOS_FILTRO, type FiltroEstado, type FiltroTipo, opcionDeFiltro, TIPOS_FILTRO } from "@/lib/admin/solicitudes"

export const metadata: Metadata = {
  title: "Solicitudes",
}

// /admin/solicitudes?estado=PENDIENTE&tipo=DERIVACION abre el historial con esos filtros.
export default async function SolicitudesPage({ searchParams }: PageProps<"/admin/solicitudes">) {
  const { estado, tipo } = await searchParams
  return (
    <SolicitudesAdmin
      estadoInicial={opcionDeFiltro<FiltroEstado>(estado, ESTADOS_FILTRO, "TODAS")}
      tipoInicial={opcionDeFiltro<FiltroTipo>(tipo, TIPOS_FILTRO, "TODOS")}
    />
  )
}
