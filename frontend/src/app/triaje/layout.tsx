import { PortalShell } from "@/components/portal/portal-shell"

const ENLACES = [{ href: "/triaje", texto: "Inicio", exacto: true }]

export default function TriajeLayout({ children }: LayoutProps<"/triaje">) {
  return (
    <PortalShell rol="TRIAJE" enlaces={ENLACES} etiquetaRol="Triaje">
      {children}
    </PortalShell>
  )
}
