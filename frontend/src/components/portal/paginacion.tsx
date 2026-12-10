import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

/** Anterior y Siguiente para las listas largas; no se muestra si todo cabe en una página. */
export function Paginacion({
  actual,
  paginas,
  etiqueta,
  onCambiar,
}: {
  actual: number
  paginas: number
  // Nombre del bloque para lectores de pantalla: "Páginas del historial".
  etiqueta: string
  onCambiar: (pagina: number) => void
}) {
  if (paginas <= 1) return null
  return (
    <nav aria-label={etiqueta} className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-sm text-muted-foreground">
        Página {actual} de {paginas}
      </span>
      <div className="flex gap-2">
        <Button variant="outline" className="h-11" disabled={actual === 1} onClick={() => onCambiar(actual - 1)}>
          <ChevronLeftIcon data-icon="inline-start" />
          Anterior
        </Button>
        <Button variant="outline" className="h-11" disabled={actual === paginas} onClick={() => onCambiar(actual + 1)}>
          Siguiente
          <ChevronRightIcon data-icon="inline-end" />
        </Button>
      </div>
    </nav>
  )
}
