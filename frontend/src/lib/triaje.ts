import type { MedidaTriaje } from "@/lib/api/types"
import { tiempoRelativo, toFechaISO } from "@/lib/format"

export interface Medida {
  clave: MedidaTriaje
  etiqueta: string
  // Encabezado de tabla, sin la unidad: "P. A.".
  corta: string
  // Con artículo, para los mensajes: "el peso".
  nombre: string
  unidad: string
  ejemplo: string
  inputMode: "decimal" | "numeric" | "text"
}

/** Las seis medidas obligatorias del triaje, en el orden del formulario. */
export const MEDIDAS: Medida[] = [
  { clave: "peso", etiqueta: "Peso", corta: "Peso", nombre: "el peso", unidad: "kg", ejemplo: "Ej. 62.5", inputMode: "decimal" },
  { clave: "talla", etiqueta: "Talla", corta: "Talla", nombre: "la talla", unidad: "cm", ejemplo: "Ej. 158", inputMode: "decimal" },
  {
    clave: "presionArterial",
    etiqueta: "Presión arterial",
    corta: "P. A.",
    nombre: "la presión arterial",
    unidad: "mmHg",
    ejemplo: "Ej. 120/80",
    inputMode: "text",
  },
  {
    clave: "frecuenciaCardiaca",
    etiqueta: "Pulso",
    corta: "Pulso",
    nombre: "el pulso",
    unidad: "lpm",
    ejemplo: "Ej. 78",
    inputMode: "numeric",
  },
  {
    clave: "temperatura",
    etiqueta: "Temperatura",
    corta: "Temp.",
    nombre: "la temperatura",
    unidad: "°C",
    ejemplo: "Ej. 36.6",
    inputMode: "decimal",
  },
  {
    clave: "saturacionOxigeno",
    etiqueta: "Saturación de oxígeno",
    corta: "SpO₂",
    nombre: "la saturación de oxígeno",
    unidad: "%",
    ejemplo: "Ej. 98",
    inputMode: "numeric",
  },
]

type Rango = { min: number; max: number; decimales: number; mensaje: string }

// Los mismos rangos que valida la API.
const RANGOS: Record<Exclude<MedidaTriaje, "presionArterial">, Rango> = {
  peso: { min: 0.5, max: 300, decimales: 2, mensaje: "El peso va de 0.5 a 300 kg." },
  talla: { min: 30, max: 250, decimales: 1, mensaje: "La talla va de 30 a 250 cm." },
  frecuenciaCardiaca: { min: 30, max: 220, decimales: 0, mensaje: "El pulso va de 30 a 220 lpm." },
  temperatura: { min: 34, max: 42, decimales: 1, mensaje: "La temperatura va de 34 a 42 °C." },
  saturacionOxigeno: { min: 50, max: 100, decimales: 0, mensaje: "La saturación de oxígeno va de 50 a 100 %." },
}

/** Acepta coma o punto decimal: "62,5" y "62.5" valen lo mismo. */
export function aNumero(texto: string): number {
  return Number(texto.trim().replace(",", "."))
}

/** Error de una medida escrita a mano; null si está bien. */
export function errorDeMedida(clave: MedidaTriaje, texto: string): string | null {
  const valor = texto.trim()
  if (clave === "presionArterial") {
    const partes = /^(\d{2,3})\/(\d{2,3})$/.exec(valor)
    if (!partes) return "Escribe la presión arterial como 120/80."
    const [sistolica, diastolica] = [Number(partes[1]), Number(partes[2])]
    if (sistolica < 60 || sistolica > 260 || diastolica < 30 || diastolica > 160) {
      return "La sistólica va de 60 a 260 y la diastólica de 30 a 160 mmHg."
    }
    if (sistolica <= diastolica) return "La sistólica (el primer número) debe ser mayor que la diastólica."
    return null
  }
  const { min, max, decimales, mensaje } = RANGOS[clave]
  const numero = aNumero(valor)
  if (!valor || Number.isNaN(numero)) return "Escribe un número."
  if (numero < min || numero > max) return mensaje
  const parteDecimal = valor.replace(",", ".").split(".")[1] ?? ""
  if (parteDecimal.length > decimales) {
    return decimales === 0 ? "Escribe un número entero." : `Usa como máximo ${decimales} ${decimales === 1 ? "decimal" : "decimales"}.`
  }
  return null
}

/** "medido hoy, 08:20", "medido ayer", "medido hace 3 días", "medido el 2 dic 2026". */
export function cuandoSeMidio(medidaEl: string | null, ahora = new Date()): string {
  if (!medidaEl) return ""
  const [fecha, hora = ""] = medidaEl.split("T")
  if (fecha === toFechaISO(ahora)) return `medido hoy, ${hora.slice(0, 5)}`
  const relativo = tiempoRelativo(medidaEl, ahora)
  return /^\d/.test(relativo) ? `medido el ${relativo}` : `medido ${relativo}`
}

/** Índice de masa corporal con un decimal; null si falta el peso o la talla. */
export function calcularImc(peso: number, talla: number): string | null {
  if (!(peso > 0) || !(talla > 0)) return null
  const metros = talla / 100
  return (peso / (metros * metros)).toFixed(1)
}
