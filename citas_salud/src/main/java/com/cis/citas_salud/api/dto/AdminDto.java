package com.cis.citas_salud.api.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/** Panel de administración y recepción (pantalla 04 del prototipo). */
public final class AdminDto {

    private AdminDto() {
    }

    // Reporte de control (EDT 4.8).
    public record FilaReporte(
            Integer idEspecialidad,
            Integer idDoctor,
            String nombre,
            // Especialidad del doctor; vacío en las demás filas.
            String detalle,
            long total,
            long atendidas,
            long noAsistio,
            long canceladas,
            long pendientes,
            // % de citas cerradas a las que el paciente no asistió.
            int ausentismo) {
    }

    public record ReporteResponse(
            String desde,
            String hasta,
            FilaReporte totales,
            List<FilaReporte> porEspecialidad,
            List<FilaReporte> porDoctor) {
    }

    public record OpcionReporte(Integer id, String nombre, String detalle) {
    }

    public record FiltrosReporteResponse(
            List<OpcionReporte> especialidades,
            List<OpcionReporte> doctores) {
    }

    public record PuntoEvolucionCitas(String periodo, long programadas, long activas, long atendidas, long noAsistio, long canceladas) { }

    public record FilaEstadoCitas(String estado, long cantidad) { }

    public record FilaEspecialidadIntegral(String especialidad, String estado, long cantidad) { }

    public record FilaDetalleCita(Integer idCita, String fecha, String hora, String especialidad, String doctor, String estado) { }

    public record ReporteIntegralCitasResponse(String desde, String hasta, String granularidad,
            long totalProgramadas, long activas, long atendidas, long noAsistio, long canceladas,
            int tasaAsistencia, List<PuntoEvolucionCitas> evolucion, List<FilaEstadoCitas> porEstado,
            List<FilaEspecialidadIntegral> porEspecialidad, List<FilaDetalleCita> detalle) { }

    // Consulta administrativa de capacidad y ocupación de horarios ofertados.
    public record FilaOcupacion(
            String nombre,
            String detalle,
            long ofertados,
            long ocupados,
            long disponibles,
            long cancelados,
            // % de turnos ofertados que fueron reservados o finalizados.
            int porcentajeOcupacion) {
    }

    public record ReporteOcupacionResponse(
            String desde,
            String hasta,
            FilaOcupacion totales,
            List<FilaOcupacion> porEspecialidad,
            List<FilaOcupacion> porDoctor) {
    }

    public record ResumenResponse(
            long citasHoy,
            long solicitudesPendientes,
            long campaniasVigentes,
            // % de citas del mes en curso a las que el paciente no asistió.
            int ausentismoMes) {
    }

    public record SolicitudAdminResponse(
            Integer idSolicitud,
            String tipo,
            String estado,
            String fechaSolicitud,
            String doctor,
            String especialidad,
            String paciente,
            String dniPaciente,
            String fechaCita,
            String horaCita,
            // Nueva fecha propuesta o establecimiento de destino, ya en texto.
            String detalle,
            String motivo,
            String respuestaAdmin,
            // "YYYY-MM-DDTHH:mm:ss" de la respuesta; null mientras está pendiente.
            String fechaRespuesta,
            // "Andrea Meza": quien respondió; null mientras está pendiente.
            String revisor,
            Integer idAtencion) {
    }

    public enum Decision { APROBAR, RECHAZAR }

    public record ResponderSolicitudRequest(
            @NotNull(message = "Elige si apruebas o rechazas la solicitud.") Decision decision,
            @Size(max = 500, message = "La respuesta es demasiado larga.") String respuesta) {
    }

    // RF-14: el personal administrativo crea cuentas de doctor.
    public record CrearDoctorRequest(
            @NotBlank(message = "Ingresa los nombres.") @Size(max = 100, message = "Los nombres son demasiado largos.") String nombres,
            @NotBlank(message = "Ingresa los apellidos.") @Size(max = 100, message = "Los apellidos son demasiado largos.") String apellidos,
            @NotBlank(message = "Ingresa el DNI.") @Pattern(regexp = "\\d{8}", message = "El DNI debe tener 8 dígitos.") String dni,
            @NotBlank(message = "Ingresa el correo.") @Email(message = "Ingresa un correo electrónico válido.") @Size(max = 150) String correo,
            @NotBlank(message = "Ingresa el PIN.") @Pattern(regexp = "\\d{6}", message = "El PIN debe tener 6 dígitos numéricos.") String pin,
            @NotNull(message = "Elige la especialidad.") Integer idEspecialidad,
            @NotBlank(message = "Ingresa el número de CMP.") @Pattern(regexp = "\\d{5,6}", message = "El CMP debe tener 5 o 6 dígitos.") String cmp) {
    }

    // RF-13: el personal define los turnos de un doctor para un día.
    public record CrearHorariosRequest(
            @NotNull(message = "Elige al doctor.") Integer idDoctor,
            @NotNull(message = "Elige el consultorio.") Integer idConsultorio,
            @NotNull(message = "Elige la fecha.") LocalDate fecha,
            @NotNull(message = "Indica la hora de inicio.") LocalTime horaInicio,
            @NotNull(message = "Indica la hora de fin.") LocalTime horaFin,
            @NotNull(message = "Elige la duración de cada turno.")
            @Min(value = 10, message = "Cada turno dura al menos 10 minutos.")
            @Max(value = 120, message = "Cada turno dura como máximo 120 minutos.") Integer duracionMinutos) {
    }

    public record CrearHorariosResponse(
            int creados,
            // Turnos que se cruzaban con otros ya existentes de ese doctor.
            int omitidos,
            String fecha,
            String doctor,
            String consultorio) {
    }

    // RF-12: resultado de buscar o validar un ticket en recepción.
    public enum ResultadoTicket {
        // Cita activa de hoy, aún sin validar: el paciente puede pasar.
        VALIDO,
        // Recepción ya registró la llegada del paciente.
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
            // Indicación para recepción, lista para mostrar.
            String mensaje,
            // "YYYY-MM-DDTHH:mm:ss" de la validación; null si aún no se valida.
            String validadoEn) {
    }

    // RF-20: nueva campaña médica.
    public record CrearCampaniaRequest(
            @NotBlank(message = "Escribe el título de la campaña.") @Size(max = 150, message = "El título es demasiado largo.") String titulo,
            @Size(max = 2000, message = "La descripción es demasiado larga.") String descripcion,
            @NotNull(message = "Indica la fecha de inicio.") LocalDate fechaInicio,
            @NotNull(message = "Indica la fecha de fin.") LocalDate fechaFin,
            LocalTime hora,
            @Size(max = 255, message = "El lugar es demasiado largo.") String lugar,
            @NotNull(message = "Indica la cantidad de cupos.")
            @Min(value = 1, message = "La campaña necesita al menos 1 cupo.")
            @Max(value = 10000, message = "El máximo es 10 000 cupos.") Integer cupos) {
    }

    public record CampaniaAdminResponse(
            Integer idCampania,
            String titulo,
            String descripcion,
            String fechaInicio,
            String fechaFin,
            String hora,
            String lugar,
            String estado,
            int cupos,
            int cuposDisponibles,
            long inscritos) {
    }
}
