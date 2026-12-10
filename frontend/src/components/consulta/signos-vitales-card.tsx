import { Badge } from "@/components/ui/badge"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { SignosVitales } from "@/lib/api/types"
import { formatMomento } from "@/lib/format"
import { cuandoSeMidio, MEDIDAS } from "@/lib/triaje"

function Dato({ titulo, children, nota }: { titulo: string; children: React.ReactNode; nota?: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl bg-secondary/60 px-3 py-2.5">
      <dt className="text-xs text-muted-foreground">{titulo}</dt>
      <dd className="text-lg leading-tight font-semibold tabular-nums">{children}</dd>
      {nota ? <dd className="text-xs text-muted-foreground">{nota}</dd> : null}
    </div>
  )
}

/** Signos vitales que tomó triaje, para que el doctor los tenga a la vista al atender. */
export function SignosVitalesCard({ triaje, fechaCita }: { triaje: SignosVitales | null; fechaCita: string }) {
  const deOtraFecha = triaje !== null && !triaje.fecha.startsWith(fechaCita)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-semibold">Signos vitales</CardTitle>
        <CardDescription>
          {triaje ? `Triaje del ${formatMomento(triaje.fecha)}.` : "El paciente aún no pasa por triaje."}
        </CardDescription>
        {deOtraFecha ? (
          <CardAction>
            <Badge variant="warning">De otra fecha</Badge>
          </CardAction>
        ) : null}
      </CardHeader>
      {triaje ? (
        <CardContent className="flex flex-col gap-4">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {MEDIDAS.map((m) => {
              const medida = triaje[m.clave]
              return (
                <Dato
                  key={m.clave}
                  titulo={m.etiqueta}
                  nota={medida.mantenida ? `Se mantuvo: ${cuandoSeMidio(medida.medidaEl)}` : undefined}
                >
                  {medida.valor ? (
                    <>
                      {medida.valor} <span className="text-sm font-normal text-muted-foreground">{m.unidad}</span>
                    </>
                  ) : (
                    "—"
                  )}
                </Dato>
              )
            })}
            {triaje.imc ? <Dato titulo="IMC">{triaje.imc}</Dato> : null}
          </dl>
          {triaje.observaciones ? (
            <p className="text-sm">
              <span className="font-medium">Observaciones de triaje:</span> {triaje.observaciones}
            </p>
          ) : null}
        </CardContent>
      ) : null}
    </Card>
  )
}
