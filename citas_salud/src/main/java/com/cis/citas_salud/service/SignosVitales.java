package com.cis.citas_salud.service;

import com.cis.citas_salud.api.dto.TriajeDto.MedidaResponse;
import com.cis.citas_salud.api.dto.TriajeDto.SignosVitalesResponse;
import com.cis.citas_salud.entity.Triaje;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Signos vitales vigentes de un paciente a partir de sus triajes. Cada triaje guarda todas las medidas;
 * las que se mantuvieron son copia del anterior, así que la fecha real de una medida es la del último
 * triaje en que se tomó.
 */
public final class SignosVitales {

    private SignosVitales() {
    }

    /** Triajes del paciente del más reciente al más antiguo; null si no tiene ninguno. */
    public static SignosVitalesResponse vigentes(List<Triaje> triajes) {
        if (triajes.isEmpty()) return null;
        Triaje ultimo = triajes.get(0);
        return new SignosVitalesResponse(
                ultimo.getIdTriaje(),
                Formato.fechaHora(ultimo.getFechaTriaje()),
                medida(MedidaTriaje.PESO, triajes),
                medida(MedidaTriaje.TALLA, triajes),
                medida(MedidaTriaje.PRESION_ARTERIAL, triajes),
                medida(MedidaTriaje.FRECUENCIA_CARDIACA, triajes),
                medida(MedidaTriaje.TEMPERATURA, triajes),
                medida(MedidaTriaje.SATURACION_OXIGENO, triajes),
                imc(ultimo.getPeso(), ultimo.getTalla()),
                ultimo.getObservaciones());
    }

    private static MedidaResponse medida(MedidaTriaje medida, List<Triaje> triajes) {
        Triaje ultimo = triajes.get(0);
        Object valor = medida.leer(ultimo);
        if (valor == null) return new MedidaResponse(null, null, false);
        // Se busca hacia atrás el primer triaje que no copió esta medida: ahí se tomó.
        LocalDateTime medidaEl = triajes.get(triajes.size() - 1).getFechaTriaje();
        for (Triaje triaje : triajes) {
            if (!MedidaTriaje.mantenidas(triaje).contains(medida)) {
                medidaEl = triaje.getFechaTriaje();
                break;
            }
        }
        return new MedidaResponse(texto(valor), Formato.fechaHora(medidaEl),
                MedidaTriaje.mantenidas(ultimo).contains(medida));
    }

    /** 62.50 → "62.5", 158.00 → "158", "120/80" igual. */
    static String texto(Object valor) {
        return valor instanceof BigDecimal numero ? numero.stripTrailingZeros().toPlainString() : String.valueOf(valor);
    }

    /** Índice de masa corporal con un decimal: peso (kg) / talla (m)². */
    static String imc(BigDecimal peso, BigDecimal talla) {
        if (peso == null || talla == null || talla.signum() <= 0) return null;
        BigDecimal metros = talla.movePointLeft(2);
        return peso.divide(metros.multiply(metros), 1, RoundingMode.HALF_UP).toPlainString();
    }
}
