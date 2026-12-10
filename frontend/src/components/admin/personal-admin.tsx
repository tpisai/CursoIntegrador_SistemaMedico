"use client"

import { useState } from "react"
import { BadgeCheckIcon, ShieldCheckIcon, StethoscopeIcon, UserPlusIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { NuevoDoctorDialog } from "@/components/admin/nuevo-doctor-dialog"
import { DatoHero, HeroSeccion } from "@/components/portal/hero-seccion"

export function PersonalAdmin() {
  const [nuevoDoctor, setNuevoDoctor] = useState(false)

  return (
    <>
      <HeroSeccion
        etiqueta="Administración de personal"
        titulo="Personal médico"
        descripcion="Crea y administra las cuentas de los profesionales que atienden a los pacientes del centro de salud."
        Icono={StethoscopeIcon}
        pie={
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <DatoHero Icono={UserPlusIcon} valor="Alta" texto="Nueva cuenta controlada" />
            <DatoHero Icono={ShieldCheckIcon} valor="CMP" texto="Colegiatura única" />
            <DatoHero Icono={BadgeCheckIcon} valor="Activo" texto="Acceso médico inmediato" />
          </ul>
        }
      >
        <Button size="xl" variant="lime" className="rounded-full" onClick={() => setNuevoDoctor(true)}>
          <UserPlusIcon data-icon="inline-start" />
          Agregar doctor
        </Button>
      </HeroSeccion>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="rounded-2xl bg-card p-6 shadow-[0_6px_24px_rgb(14_60_90/0.06)] ring-1 ring-foreground/[0.07]">
          <h2 className="text-lg font-bold">Cuentas del personal médico</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Desde esta sección el personal administrativo puede dar de alta a un doctor para que tenga acceso a sus citas,
            consulte la agenda y registre las atenciones médicas.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-muted/50 p-4">
              <p className="font-semibold">Datos requeridos</p>
              <p className="mt-1 text-sm text-muted-foreground">Nombres, apellidos, DNI, correo, especialidad y CMP.</p>
            </div>
            <div className="rounded-xl bg-muted/50 p-4">
              <p className="font-semibold">Acceso inmediato</p>
              <p className="mt-1 text-sm text-muted-foreground">El doctor podrá iniciar sesión con su DNI y el PIN asignado.</p>
            </div>
          </div>
        </div>
        <aside className="rounded-2xl border border-primary/15 bg-primary/[0.04] p-6">
          <StethoscopeIcon className="size-6 text-primary" />
          <h2 className="mt-3 font-bold">Registrar personal</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Verifica antes de crear la cuenta que el CMP y los datos coincidan con el profesional autorizado.
          </p>
        </aside>
      </section>

      <NuevoDoctorDialog open={nuevoDoctor} onOpenChange={setNuevoDoctor} />
    </>
  )
}
