"use client"

import { useState, useTransition } from "react"
import { CircleAlertIcon, StethoscopeIcon } from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { useEspecialidades } from "@/hooks/use-citas"
import { crearDoctor } from "@/lib/api/admin"
import { mensajeDeError } from "@/lib/api/http"
import { soloDigitos } from "@/lib/validation"

type Datos = {
  nombres: string
  apellidos: string
  dni: string
  correo: string
  pin: string
  confirmarPin: string
  idEspecialidad: string
  cmp: string
}
type Errores = Partial<Record<keyof Datos, string>>

const VACIO: Datos = {
  nombres: "",
  apellidos: "",
  dni: "",
  correo: "",
  pin: "",
  confirmarPin: "",
  idEspecialidad: "",
  cmp: "",
}

export function NuevoDoctorDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const especialidades = useEspecialidades()
  const [datos, setDatos] = useState<Datos>(VACIO)
  const [errores, setErrores] = useState<Errores>({})
  const [errorApi, setErrorApi] = useState<string | null>(null)
  const [creando, startTransition] = useTransition()

  function actualizar(cambios: Partial<Datos>) {
    setDatos((actual) => ({ ...actual, ...cambios }))
    setErrores((actual) => {
      const restantes = { ...actual }
      for (const campo of Object.keys(cambios) as (keyof Datos)[]) delete restantes[campo]
      return restantes
    })
  }

  function cambiarApertura(abierto: boolean) {
    if (!abierto) {
      setErrores({})
      setErrorApi(null)
    }
    onOpenChange(abierto)
  }

  function validar(): Errores {
    const nuevos: Errores = {}
    if (datos.nombres.trim().length < 2) nuevos.nombres = "Ingresa los nombres."
    if (datos.apellidos.trim().length < 2) nuevos.apellidos = "Ingresa los apellidos."
    if (!/^\d{8}$/.test(datos.dni)) nuevos.dni = "El DNI debe tener 8 dígitos."
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo.trim())) nuevos.correo = "Ingresa un correo electrónico válido."
    if (!/^\d{6}$/.test(datos.pin)) nuevos.pin = "El PIN debe tener 6 dígitos."
    else if (datos.pin !== datos.confirmarPin) nuevos.confirmarPin = "Los PIN no coinciden."
    if (!datos.idEspecialidad) nuevos.idEspecialidad = "Elige la especialidad."
    if (!/^\d{5,6}$/.test(datos.cmp)) nuevos.cmp = "El CMP debe tener 5 o 6 dígitos."
    return nuevos
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nuevos = validar()
    setErrores(nuevos)
    if (Object.keys(nuevos).length) return
    setErrorApi(null)
    startTransition(async () => {
      try {
        await crearDoctor({
          nombres: datos.nombres.trim(),
          apellidos: datos.apellidos.trim(),
          dni: datos.dni,
          correo: datos.correo.trim(),
          pin: datos.pin,
          idEspecialidad: Number(datos.idEspecialidad),
          cmp: datos.cmp,
        })
        toast.success("Cuenta de doctor creada correctamente.")
        setDatos(VACIO)
        cambiarApertura(false)
      } catch (error) {
        setErrorApi(mensajeDeError(error))
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={cambiarApertura}>
      <DialogContent className="max-h-[calc(100svh-2rem)] gap-5 overflow-y-auto sm:max-w-[520px] sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Agregar cuenta de doctor</DialogTitle>
          <DialogDescription>
            Crea el acceso del personal médico con su especialidad y colegiatura CMP.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate>
          <FieldGroup className="gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errores.nombres}>
                <FieldLabel htmlFor="doctor-nombres">Nombres</FieldLabel>
                <Input id="doctor-nombres" autoComplete="given-name" value={datos.nombres} onChange={(e) => actualizar({ nombres: e.target.value })} aria-invalid={!!errores.nombres} />
                <FieldError>{errores.nombres}</FieldError>
              </Field>
              <Field data-invalid={!!errores.apellidos}>
                <FieldLabel htmlFor="doctor-apellidos">Apellidos</FieldLabel>
                <Input id="doctor-apellidos" autoComplete="family-name" value={datos.apellidos} onChange={(e) => actualizar({ apellidos: e.target.value })} aria-invalid={!!errores.apellidos} />
                <FieldError>{errores.apellidos}</FieldError>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errores.dni}>
                <FieldLabel htmlFor="doctor-dni">DNI</FieldLabel>
                <Input id="doctor-dni" inputMode="numeric" autoComplete="username" value={datos.dni} onChange={(e) => actualizar({ dni: soloDigitos(e.target.value, 8) })} aria-invalid={!!errores.dni} />
                <FieldError>{errores.dni}</FieldError>
              </Field>
              <Field data-invalid={!!errores.cmp}>
                <FieldLabel htmlFor="doctor-cmp">N.° de CMP</FieldLabel>
                <Input id="doctor-cmp" inputMode="numeric" value={datos.cmp} onChange={(e) => actualizar({ cmp: soloDigitos(e.target.value, 6) })} aria-invalid={!!errores.cmp} />
                <FieldError>{errores.cmp}</FieldError>
              </Field>
            </div>
            <Field data-invalid={!!errores.correo}>
              <FieldLabel htmlFor="doctor-correo">Correo electrónico</FieldLabel>
              <Input id="doctor-correo" type="email" autoComplete="email" value={datos.correo} onChange={(e) => actualizar({ correo: e.target.value })} aria-invalid={!!errores.correo} />
              <FieldError>{errores.correo}</FieldError>
            </Field>
            <Field data-invalid={!!errores.idEspecialidad}>
              <FieldLabel>Especialidad</FieldLabel>
              <Select value={datos.idEspecialidad} onValueChange={(valor) => actualizar({ idEspecialidad: valor })}>
                <SelectTrigger className="w-full" aria-invalid={!!errores.idEspecialidad}>
                  <SelectValue placeholder={especialidades.data ? "Elige una especialidad" : "Cargando especialidades…"} />
                </SelectTrigger>
                <SelectContent>
                  {especialidades.data?.map((especialidad) => (
                    <SelectItem key={especialidad.idEspecialidad} value={String(especialidad.idEspecialidad)}>
                      {especialidad.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError>{errores.idEspecialidad}</FieldError>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errores.pin}>
                <FieldLabel htmlFor="doctor-pin">PIN (6 dígitos)</FieldLabel>
                <Input id="doctor-pin" type="password" inputMode="numeric" autoComplete="new-password" value={datos.pin} onChange={(e) => actualizar({ pin: soloDigitos(e.target.value, 6) })} aria-invalid={!!errores.pin} />
                <FieldError>{errores.pin}</FieldError>
              </Field>
              <Field data-invalid={!!errores.confirmarPin}>
                <FieldLabel htmlFor="doctor-confirmar-pin">Confirmar PIN</FieldLabel>
                <Input id="doctor-confirmar-pin" type="password" inputMode="numeric" autoComplete="new-password" value={datos.confirmarPin} onChange={(e) => actualizar({ confirmarPin: soloDigitos(e.target.value, 6) })} aria-invalid={!!errores.confirmarPin} />
                <FieldError>{errores.confirmarPin}</FieldError>
              </Field>
            </div>

            {errorApi ? (
              <Alert variant="destructive">
                <CircleAlertIcon />
                <AlertDescription>{errorApi}</AlertDescription>
              </Alert>
            ) : null}

            <Button type="submit" size="xl" className="w-full" disabled={creando}>
              {creando ? <Spinner data-icon="inline-start" /> : <StethoscopeIcon data-icon="inline-start" />}
              Agregar doctor
            </Button>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}
