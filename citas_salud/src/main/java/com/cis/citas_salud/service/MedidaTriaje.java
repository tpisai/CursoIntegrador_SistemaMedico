package com.cis.citas_salud.service;

import com.cis.citas_salud.api.ApiException;
import com.cis.citas_salud.api.dto.TriajeDto.RegistrarTriajeRequest;
import com.cis.citas_salud.entity.Triaje;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.function.BiConsumer;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Las seis medidas obligatorias del triaje, con cómo se leen, se escriben y se piden. */
public enum MedidaTriaje {

    PESO("peso", "peso", "el peso",
            Triaje::getPeso, (t, v) -> t.setPeso((BigDecimal) v), RegistrarTriajeRequest::peso),
    TALLA("talla", "talla", "la talla",
            Triaje::getTalla, (t, v) -> t.setTalla((BigDecimal) v), RegistrarTriajeRequest::talla),
    PRESION_ARTERIAL("presionArterial", "presion_arterial", "la presión arterial",
            Triaje::getPresionArterial, (t, v) -> t.setPresionArterial((String) v), RegistrarTriajeRequest::presionArterial),
    FRECUENCIA_CARDIACA("frecuenciaCardiaca", "frecuencia_cardiaca", "la frecuencia cardiaca",
            Triaje::getFrecuenciaCardiaca, (t, v) -> t.setFrecuenciaCardiaca((Integer) v),
            RegistrarTriajeRequest::frecuenciaCardiaca),
    TEMPERATURA("temperatura", "temperatura", "la temperatura",
            Triaje::getTemperatura, (t, v) -> t.setTemperatura((BigDecimal) v), RegistrarTriajeRequest::temperatura),
    SATURACION_OXIGENO("saturacionOxigeno", "saturacion_oxigeno", "la saturación de oxígeno",
            Triaje::getSaturacionOxigeno, (t, v) -> t.setSaturacionOxigeno((BigDecimal) v),
            RegistrarTriajeRequest::saturacionOxigeno);

    // Nombre en el JSON del formulario.
    private final String clave;
    // Nombre de la columna, que es como queda anotada en triaje.valores_mantenidos.
    private final String columna;
    // Con artículo, para los mensajes: "el peso", "la talla".
    private final String nombre;
    private final Function<Triaje, Object> lector;
    private final BiConsumer<Triaje, Object> escritor;
    private final Function<RegistrarTriajeRequest, Object> solicitado;

    MedidaTriaje(String clave, String columna, String nombre, Function<Triaje, Object> lector,
                 BiConsumer<Triaje, Object> escritor, Function<RegistrarTriajeRequest, Object> solicitado) {
        this.clave = clave;
        this.columna = columna;
        this.nombre = nombre;
        this.lector = lector;
        this.escritor = escritor;
        this.solicitado = solicitado;
    }

    public String nombre() {
        return nombre;
    }

    Object leer(Triaje triaje) {
        return lector.apply(triaje);
    }

    void escribir(Triaje triaje, Object valor) {
        escritor.accept(triaje, valor);
    }

    Object solicitado(RegistrarTriajeRequest datos) {
        return solicitado.apply(datos);
    }

    /** Las medidas que el formulario pide mantener; 400 si alguna no existe. */
    static Set<MedidaTriaje> desdeClaves(List<String> claves) {
        Set<MedidaTriaje> medidas = EnumSet.noneOf(MedidaTriaje.class);
        if (claves == null) return medidas;
        for (String clave : claves) {
            MedidaTriaje medida = Arrays.stream(values())
                    .filter(m -> m.clave.equals(clave))
                    .findFirst()
                    .orElseThrow(() -> ApiException.datosInvalidos("No reconocemos la medida «" + clave + "»."));
            medidas.add(medida);
        }
        return medidas;
    }

    /** Medidas que un triaje copió del anterior, leídas de valores_mantenidos. */
    static Set<MedidaTriaje> mantenidas(Triaje triaje) {
        Set<MedidaTriaje> medidas = EnumSet.noneOf(MedidaTriaje.class);
        String texto = triaje.getValoresMantenidos();
        if (texto == null || texto.isBlank()) return medidas;
        Set<String> columnas = Arrays.stream(texto.split(",")).map(String::trim).collect(Collectors.toSet());
        for (MedidaTriaje medida : values()) {
            if (columnas.contains(medida.columna)) medidas.add(medida);
        }
        return medidas;
    }

    /** "peso,talla" para guardar en valores_mantenidos; null si no se mantuvo ninguna. */
    static String columnas(Set<MedidaTriaje> medidas) {
        if (medidas.isEmpty()) return null;
        return medidas.stream().map(m -> m.columna).collect(Collectors.joining(","));
    }
}
