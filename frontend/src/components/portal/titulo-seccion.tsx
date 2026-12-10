import type { LucideIcon } from "lucide-react"

/** Título de una sección del panel, con su icono y una línea que explica qué contiene. */
export function TituloSeccion({
  id,
  Icono,
  titulo,
  texto,
}: {
  id: string
  Icono: LucideIcon
  titulo: string
  texto: string
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
        <Icono className="size-5" aria-hidden="true" />
      </span>
      <div className="flex flex-col">
        <h2 id={id} className="text-xl font-bold tracking-tight">
          {titulo}
        </h2>
        <p className="text-sm text-muted-foreground">{texto}</p>
      </div>
    </div>
  )
}
