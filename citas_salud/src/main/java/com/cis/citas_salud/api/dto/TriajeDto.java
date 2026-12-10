package com.cis.citas_salud.api.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

/** Portal de triaje: llegada del paciente (RF-12) y registro de sus signos vitales. */
public final class TriajeDto {

    private TriajeDto() {
    }

    // RF-12: resultado de buscar o validar un ticket en triaje.
    public enum ResultadoTicket {
        // Cita activa de hoy, aún sin validar: el paciente puede pasar.
        VALIDO,
        // Triaje ya registró la llegada del paciente.
        YA_VALIDADO,
        // La cita es de otro día.
        OTRO_DIA,
        // La cita fue cancelada, atendida o marcada como inasistencia.
        NO_ACTIVA
    }

    public record TicketResponse(
            Integer idCita,
            String numeroTicket,
            String estado,
            String paciente,
            String dniPaciente,
            String especialidad,
            String doctor,
            String fecha,
            String horaInicio,
            String consultorio,
            ResultadoTicket resultado,
            // Indicación para triaje, lista para mostrar.
            String mensaje,
            // "YYYY-MM-DDTHH:mm:ss" de la validación; null si aún no se valida.
            String validadoEn) {
    }

    /** En qué punto del día está el paciente: llega, pasa por triaje y después a la consulta. */
    public enum Etapa {
        // Aún no presenta su ticket.
        POR_LLEGAR,
        // Ya llegó y espera el triaje.
        EN_ESPERA,
        // Tiene el triaje de hoy y espera la consulta.
        CON_TRIAJE,
        ATENDIDO,
        NO_ASISTIO
    }

    public record PacienteDelDiaResponse(
            Integer idCita,
            String numeroTicket,
            String horaInicio,
            String estadoCita,
            // "Luis Ramírez H."
            String paciente,
            String dniPaciente,
            String especialidad,
            String doctor,
            String consultorio,
            // "HH:mm" en que se validó el ticket; null si aún no llega.
            String llegada,
            // "HH:mm" del triaje de hoy; null si aún no lo tiene.
            String triaje,
            Etapa etapa) {
    }

    /** Una medida con su valor vigente y la fecha en que se tomó de verdad (pudo mantenerse después). */
    public record MedidaResponse(
            // "62.5", "120/80"; null si nunca se registró.
            String valor,
            // "YYYY-MM-DDTHH:mm:ss" del triaje en que se midió.
            String medidaEl,
            // El triaje copió el valor del anterior en vez de medirlo.
            boolean mantenida) {
    }

    public record SignosVitalesResponse(
            Integer idTriaje,
            // "YYYY-MM-DDTHH:mm:ss" del triaje.
            String fecha,
            MedidaResponse peso,
            MedidaResponse talla,
            MedidaResponse presionArterial,
            MedidaResponse frecuenciaCardiaca,
            MedidaResponse temperatura,
            MedidaResponse saturacionOxigeno,
            // Índice de masa corporal con el peso y la talla; null si falta alguno.
            String imc,
            String observaciones) {
    }

    public record PacienteTriajeResponse(
            String nombreCompleto,
            String dni,
            // null si no se registró la fecha de nacimiento.
            Integer edad,
            String sexo,
            String numeroHistoria,
            String alergias) {
    }

    public record DetalleTriajeResponse(
            Integer idCita,
            String numeroTicket,
            String fecha,
            String horaInicio,
            String estadoCita,
            String especialidad,
            String doctor,
            String consultorio,
            PacienteTriajeResponse paciente,
            // "HH:mm" en que se validó el ticket; null si aún no llega.
            String llegada,
            boolean puedeRegistrar,
            // Por qué aún no se puede registrar el triaje; null si se puede.
            String motivo,
            // Signos vitales vigentes; null si el paciente nunca pasó por triaje.
            SignosVitalesResponse ultimo,
            // Hasta cinco triajes, del más reciente al más antiguo.
            List<SignosVitalesResponse> anteriores) {
    }

    // Cada medida es obligatoria salvo que se pida mantener el valor del triaje anterior.
    public record RegistrarTriajeRequest(
            @DecimalMin(value = "0.5", message = "El peso va de 0.5 a 300 kg.")
            @DecimalMax(value = "300", message = "El peso va de 0.5 a 300 kg.")
            @Digits(integer = 3, fraction = 2, message = "El peso admite hasta dos decimales.") BigDecimal peso,
            @DecimalMin(value = "30", message = "La talla va de 30 a 250 cm.")
            @DecimalMax(value = "250", message = "La talla va de 30 a 250 cm.")
            @Digits(integer = 3, fraction = 1, message = "La talla admite un decimal.") BigDecimal talla,
            @Pattern(regexp = "\\d{2,3}/\\d{2,3}", message = "Escribe la presión arterial como 120/80.") String presionArterial,
            @Min(value = 30, message = "La frecuencia cardiaca va de 30 a 220 lpm.")
            @Max(value = 220, message = "La frecuencia cardiaca va de 30 a 220 lpm.") Integer frecuenciaCardiaca,
            @DecimalMin(value = "34", message = "La temperatura va de 34 a 42 °C.")
            @DecimalMax(value = "42", message = "La temperatura va de 34 a 42 °C.")
            @Digits(integer = 2, fraction = 1, message = "La temperatura admite un decimal.") BigDecimal temperatura,
            @DecimalMin(value = "50", message = "La saturación de oxígeno va de 50 a 100 %.")
            @DecimalMax(value = "100", message = "La saturación de oxígeno va de 50 a 100 %.")
            @Digits(integer = 3, fraction = 0, message = "La saturación de oxígeno es un número entero.") BigDecimal saturacionOxigeno,
            // Medidas que se copian del triaje anterior: "peso", "talla", "presionArterial",
            // "frecuenciaCardiaca", "temperatura" o "saturacionOxigeno".
            @Size(max = 6, message = "Hay más medidas para mantener de las que existen.") List<String> mantener,
            @Size(max = 1000, message = "Las observaciones son demasiado largas.") String observaciones) {
    }
}
