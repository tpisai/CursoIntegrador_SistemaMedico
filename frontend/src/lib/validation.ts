import { z } from "zod"

const dni = z.string().trim().regex(/^\d{8}$/, "El DNI debe tener 8 dígitos.")
const pin = z.string().regex(/^\d{6}$/, "El PIN debe tener 6 dígitos numéricos.")
const correo = z.string().trim().pipe(z.email("Ingresa un correo electrónico válido."))
const nombre = (campo: string) =>
  z.string().trim().min(2, `Ingresa tus ${campo}.`).max(100, `Tus ${campo} son demasiado largos.`)

export const loginSchema = z.object({ dni, pin })

export const registroSchema = z
  .object({
    tipoCuenta: z.literal("PACIENTE"),
    nombres: nombre("nombres"),
    apellidos: nombre("apellidos"),
    dni,
    correo,
    pin,
    confirmarPin: z.string(),
    terminosAceptados: z.literal(true, {
      error: "Debes aceptar los términos y condiciones para continuar.",
    }),
  })
  .refine((datos) => datos.pin === datos.confirmarPin, {
    path: ["confirmarPin"],
    message: "Los PIN no coinciden.",
  })

export const recuperarPinSchema = z.object({ correo })

export const restablecerPinSchema = z
  .object({
    codigo: z.string().regex(/^\d{6}$/, "El código tiene 6 dígitos."),
    pinNuevo: pin,
    confirmarPin: z.string(),
  })
  .refine((datos) => datos.pinNuevo === datos.confirmarPin, {
    path: ["confirmarPin"],
    message: "Los PIN no coinciden.",
  })

export type ErroresDeCampo<T> = Partial<Record<keyof T, string>>

/** Primer mensaje de error por campo, listo para mostrar debajo de cada input. */
export function erroresPorCampo<T>(error: z.ZodError<T>): ErroresDeCampo<T> {
  const errores: ErroresDeCampo<T> = {}
  for (const issue of error.issues) {
    const campo = issue.path[0] as keyof T | undefined
    if (campo !== undefined && !errores[campo]) errores[campo] = issue.message
  }
  return errores
}

/** Deja solo dígitos y corta al largo máximo (para inputs de DNI y PIN). */
export function soloDigitos(valor: string, max: number): string {
  return valor.replace(/\D/g, "").slice(0, max)
}
