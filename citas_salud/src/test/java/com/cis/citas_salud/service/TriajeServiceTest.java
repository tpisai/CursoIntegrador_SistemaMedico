package com.cis.citas_salud.service;

import com.cis.citas_salud.api.ApiException;
import com.cis.citas_salud.api.dto.TriajeDto.DetalleTriajeResponse;
import com.cis.citas_salud.api.dto.TriajeDto.Etapa;
import com.cis.citas_salud.api.dto.TriajeDto.PacienteDelDiaResponse;
import com.cis.citas_salud.api.dto.TriajeDto.RegistrarTriajeRequest;
import com.cis.citas_salud.api.dto.TriajeDto.SignosVitalesResponse;
import com.cis.citas_salud.api.seguridad.UsuarioSesion;
import com.cis.citas_salud.entity.Auditoria;
import com.cis.citas_salud.entity.Cita;
import com.cis.citas_salud.entity.Doctor;
import com.cis.citas_salud.entity.HistoriaClinica;
import com.cis.citas_salud.entity.Notificacion;
import com.cis.citas_salud.entity.Paciente;
import com.cis.citas_salud.entity.Triaje;
import com.cis.citas_salud.entity.Usuario;
import com.cis.citas_salud.repository.AuditoriaRepository;
import com.cis.citas_salud.repository.CitaRepository;
import com.cis.citas_salud.repository.HistoriaClinicaRepository;
import com.cis.citas_salud.repository.TriajeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.cis.citas_salud.service.DatosPrueba.exigeError;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.startsWith;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Triaje: agenda del día, signos vitales vigentes y registro con medidas mantenidas. */
@ExtendWith(MockitoExtension.class)
class TriajeServiceTest {

    private static final int ID_CITA = 33;
    private static final int ID_HISTORIA = 7;
    private static final LocalDate HOY = LocalDate.now();
    private static final LocalDateTime LLEGADA = HOY.atTime(8, 40);
    private static final LocalDateTime HACE_DOS_SEMANAS = HOY.minusDays(14).atTime(9, 5);
    private static final LocalDateTime HACE_UNA_SEMANA = HOY.minusDays(7).atTime(9, 10);

    @Mock
    private RecepcionService recepcionService;
    @Mock
    private CitaRepository citaRepository;
    @Mock
    private HistoriaClinicaRepository historiaRepository;
    @Mock
    private TriajeRepository triajeRepository;
    @Mock
    private AuditoriaRepository auditoriaRepository;
    @Mock
    private NotificacionService notificacionService;

    private TriajeService servicio;
    private final UsuarioSesion sesion = new UsuarioSesion(5, UsuarioSesion.TRIAJE);
    private Usuario enfermera;
    private Doctor doctor;
    private Paciente paciente;
    private HistoriaClinica historia;

    @BeforeEach
    void preparar() {
        servicio = new TriajeService(recepcionService, citaRepository, historiaRepository, triajeRepository,
                auditoriaRepository, notificacionService);
        enfermera = DatosPrueba.usuario(5, UsuarioSesion.TRIAJE, "44556688");
        doctor = DatosPrueba.doctor(3, DatosPrueba.usuario(20, UsuarioSesion.DOCTOR, "87654321"));
        paciente = DatosPrueba.paciente(1, DatosPrueba.usuario(10, UsuarioSesion.PACIENTE, "12345678"));
        paciente.setFechaNacimiento(HOY.minusYears(28));
        historia = new HistoriaClinica();
        historia.setIdHistoria(ID_HISTORIA);
        historia.setPaciente(paciente);
        historia.setNumeroHistoria("HC-000001");
        historia.setAlergias("Penicilina");
        lenient().when(recepcionService.personal(sesion)).thenReturn(enfermera);
    }

    private Cita citaDeHoy(String estado) {
        Cita cita = DatosPrueba.cita(ID_CITA, paciente, DatosPrueba.horario(5, doctor, HOY), estado);
        when(citaRepository.buscarConDetalle(ID_CITA)).thenReturn(Optional.of(cita));
        return cita;
    }

    private void llego() {
        when(recepcionService.llegada(any())).thenReturn(Optional.of(LLEGADA));
    }

    private void tieneHistoria() {
        when(historiaRepository.findByPaciente_IdPaciente(1)).thenReturn(Optional.of(historia));
    }

    private static Triaje triaje(int id, LocalDateTime fecha, String peso, String talla, String presion, String mantenidos) {
        Triaje triaje = new Triaje();
        triaje.setIdTriaje(id);
        triaje.setFechaTriaje(fecha);
        triaje.setPeso(new BigDecimal(peso));
        triaje.setTalla(new BigDecimal(talla));
        triaje.setPresionArterial(presion);
        triaje.setFrecuenciaCardiaca(76);
        triaje.setTemperatura(new BigDecimal("36.5"));
        triaje.setSaturacionOxigeno(new BigDecimal("97"));
        triaje.setValoresMantenidos(mantenidos);
        return triaje;
    }

    /** Dos triajes anteriores: el más reciente mantuvo la talla del de hace dos semanas. */
    private List<Triaje> triajesAnteriores() {
        List<Triaje> triajes = List.of(
                triaje(2, HACE_UNA_SEMANA, "62.50", "158.00", "118/76", "talla"),
                triaje(1, HACE_DOS_SEMANAS, "63.00", "158.00", "120/80", null));
        when(triajeRepository.findByHistoriaClinica_IdHistoriaOrderByFechaTriajeDescIdTriajeDesc(ID_HISTORIA))
                .thenReturn(triajes);
        return triajes;
    }

    private static RegistrarTriajeRequest todoMedido() {
        return new RegistrarTriajeRequest(new BigDecimal("61.8"), new BigDecimal("158"), "122/78", 80,
                new BigDecimal("36.7"), new BigDecimal("98"), null, "  Refiere cefalea leve.  ");
    }

    // ----- Agenda del día -----

    @Test
    void laAgendaDelDiaMuestraEnQueEtapaEstaCadaPaciente() {
        Paciente otro = DatosPrueba.paciente(2, DatosPrueba.usuario(11, UsuarioSesion.PACIENTE, "45879621"));
        Cita porLlegar = DatosPrueba.cita(40, otro, DatosPrueba.horario(5, doctor, HOY), Cita.RESERVADA);
        Cita enEspera = DatosPrueba.cita(41, paciente, DatosPrueba.horario(6, doctor, HOY), Cita.CONFIRMADA);
        Cita atendida = DatosPrueba.cita(42, otro, DatosPrueba.horario(7, doctor, HOY), Cita.ATENDIDA);
        List<Cita> citas = List.of(porLlegar, enEspera, atendida);
        when(citaRepository.delDia(anyList(), eq(HOY))).thenReturn(citas);
        when(recepcionService.llegadas(citas, HOY)).thenReturn(Map.of(41, LLEGADA, 42, HOY.atTime(8, 0)));
        when(triajeRepository.ultimosPorPaciente(any(), eq(HOY.atStartOfDay()), eq(HOY.plusDays(1).atStartOfDay())))
                .thenReturn(List.<Object[]>of(new Object[] {2, HOY.atTime(8, 10)}));

        List<PacienteDelDiaResponse> pacientes = servicio.pacientesDelDia(sesion, null);

        assertEquals(Etapa.POR_LLEGAR, pacientes.get(0).etapa());
        assertNull(pacientes.get(0).llegada());
        assertEquals(Etapa.EN_ESPERA, pacientes.get(1).etapa());
        assertEquals("08:40", pacientes.get(1).llegada());
        assertNull(pacientes.get(1).triaje());
        assertEquals(Etapa.ATENDIDO, pacientes.get(2).etapa());
        assertEquals("08:10", pacientes.get(2).triaje());
    }

    @Test
    void conTriajeDeHoyYaNoEstaEnEspera() {
        Cita cita = DatosPrueba.cita(41, paciente, DatosPrueba.horario(6, doctor, HOY), Cita.CONFIRMADA);
        when(citaRepository.delDia(anyList(), eq(HOY))).thenReturn(List.of(cita));
        when(recepcionService.llegadas(List.of(cita), HOY)).thenReturn(Map.of(41, LLEGADA));
        when(triajeRepository.ultimosPorPaciente(any(), any(), any()))
                .thenReturn(List.<Object[]>of(new Object[] {1, HOY.atTime(8, 52)}));

        PacienteDelDiaResponse respuesta = servicio.pacientesDelDia(sesion, HOY).get(0);

        assertEquals(Etapa.CON_TRIAJE, respuesta.etapa());
        assertEquals("08:52", respuesta.triaje());
    }

    @Test
    void sinCitasNoConsultaLlegadasNiTriajes() {
        when(citaRepository.delDia(anyList(), eq(HOY))).thenReturn(List.of());

        assertEquals(List.of(), servicio.pacientesDelDia(sesion, HOY));

        verify(recepcionService, never()).llegadas(any(), any());
        verifyNoInteractions(triajeRepository);
    }

    @Test
    void otroRolNoVeElTriaje() {
        UsuarioSesion admin = new UsuarioSesion(1, UsuarioSesion.ADMINISTRADOR);
        when(recepcionService.personal(admin)).thenThrow(ApiException.prohibido("Sin permiso."));

        exigeError(HttpStatus.FORBIDDEN, () -> servicio.pacientesDelDia(admin, HOY));
        exigeError(HttpStatus.FORBIDDEN, () -> servicio.registrar(admin, ID_CITA, todoMedido()));

        verifyNoInteractions(citaRepository, triajeRepository);
    }

    // ----- Detalle: signos vitales vigentes -----

    @Test
    void elDetalleIndicaCuandoSeMidioCadaValorAunqueSeHayaMantenido() {
        citaDeHoy(Cita.CONFIRMADA);
        tieneHistoria();
        llego();
        triajesAnteriores();

        DetalleTriajeResponse detalle = servicio.detalle(sesion, ID_CITA);

        assertTrue(detalle.puedeRegistrar());
        assertNull(detalle.motivo());
        assertEquals("08:40", detalle.llegada());
        assertEquals(28, detalle.paciente().edad());
        assertEquals("Penicilina", detalle.paciente().alergias());
        SignosVitalesResponse ultimo = detalle.ultimo();
        assertEquals("62.5", ultimo.peso().valor());
        assertFalse(ultimo.peso().mantenida());
        assertEquals(Formato.fechaHora(HACE_UNA_SEMANA), ultimo.peso().medidaEl());
        assertEquals("158", ultimo.talla().valor());
        assertTrue(ultimo.talla().mantenida());
        assertEquals(Formato.fechaHora(HACE_DOS_SEMANAS), ultimo.talla().medidaEl());
        assertEquals("25.0", ultimo.imc());
        assertEquals(2, detalle.anteriores().size());
        assertEquals("63", detalle.anteriores().get(1).peso().valor());
    }

    @Test
    void sinLlegadaNoSePuedeRegistrarTodavia() {
        citaDeHoy(Cita.RESERVADA);
        tieneHistoria();
        when(recepcionService.llegada(any())).thenReturn(Optional.empty());

        DetalleTriajeResponse detalle = servicio.detalle(sesion, ID_CITA);

        assertFalse(detalle.puedeRegistrar());
        assertEquals("Primero registra la llegada del paciente con su ticket.", detalle.motivo());
        assertNull(detalle.ultimo());
        assertEquals(List.of(), detalle.anteriores());
    }

    // ----- Registrar -----

    @Test
    void registrarGuardaTodasLasMedidasYAvisaAlDoctor() {
        citaDeHoy(Cita.CONFIRMADA);
        tieneHistoria();
        llego();

        SignosVitalesResponse respuesta = servicio.registrar(sesion, ID_CITA, todoMedido());

        ArgumentCaptor<Triaje> guardado = ArgumentCaptor.forClass(Triaje.class);
        verify(triajeRepository).save(guardado.capture());
        Triaje triaje = guardado.getValue();
        assertSame(historia, triaje.getHistoriaClinica());
        assertEquals(new BigDecimal("61.8"), triaje.getPeso());
        assertEquals("122/78", triaje.getPresionArterial());
        assertEquals(80, triaje.getFrecuenciaCardiaca());
        assertNull(triaje.getValoresMantenidos());
        assertEquals("Refiere cefalea leve.", triaje.getObservaciones());
        assertEquals("61.8", respuesta.peso().valor());
        assertFalse(respuesta.peso().mantenida());

        ArgumentCaptor<Auditoria> registro = ArgumentCaptor.forClass(Auditoria.class);
        verify(auditoriaRepository).save(registro.capture());
        assertSame(enfermera, registro.getValue().getUsuario());
        assertEquals(Auditoria.REGISTRAR_TRIAJE, registro.getValue().getAccion());
        assertEquals(Auditoria.ENTIDAD_TRIAJE, registro.getValue().getEntidad());
        verify(notificacionService).crear(eq(doctor.getUsuario()), eq(Notificacion.CITA),
                eq("Triaje listo · A-0154"), contains("ya pasó por triaje"));
    }

    @Test
    void mantenerCopiaElValorAnteriorYLoDejaAnotado() {
        citaDeHoy(Cita.CONFIRMADA);
        tieneHistoria();
        llego();
        triajesAnteriores();
        RegistrarTriajeRequest datos = new RegistrarTriajeRequest(null, null, "130/85", 88, new BigDecimal("37.2"),
                new BigDecimal("96"), List.of("peso", "talla"), null);

        SignosVitalesResponse respuesta = servicio.registrar(sesion, ID_CITA, datos);

        ArgumentCaptor<Triaje> guardado = ArgumentCaptor.forClass(Triaje.class);
        verify(triajeRepository).save(guardado.capture());
        assertEquals(new BigDecimal("62.50"), guardado.getValue().getPeso());
        assertEquals(new BigDecimal("158.00"), guardado.getValue().getTalla());
        assertEquals("peso,talla", guardado.getValue().getValoresMantenidos());
        assertEquals("130/85", guardado.getValue().getPresionArterial());
        assertTrue(respuesta.peso().mantenida());
        assertEquals(Formato.fechaHora(HACE_UNA_SEMANA), respuesta.peso().medidaEl());
        // La talla se mantuvo dos veces: se midió hace dos semanas.
        assertEquals(Formato.fechaHora(HACE_DOS_SEMANAS), respuesta.talla().medidaEl());
        assertFalse(respuesta.presionArterial().mantenida());
        verify(auditoriaRepository).save(any(Auditoria.class));
    }

    @Test
    void rehacerElTriajeDeHoyAvisaQueSeActualizo() {
        citaDeHoy(Cita.CONFIRMADA);
        tieneHistoria();
        llego();
        when(triajeRepository.findByHistoriaClinica_IdHistoriaOrderByFechaTriajeDescIdTriajeDesc(ID_HISTORIA))
                .thenReturn(List.of(triaje(3, HOY.atTime(8, 50), "62.00", "158.00", "120/80", null)));

        servicio.registrar(sesion, ID_CITA, todoMedido());

        verify(notificacionService).crear(eq(doctor.getUsuario()), eq(Notificacion.CITA),
                eq("Triaje actualizado · A-0154"), contains("de nuevo los signos vitales"));
        verify(notificacionService, never()).crear(any(), any(), startsWith("Triaje listo"), any());
    }

    @Test
    void unaMedidaSinValorNiMantenerResponde400() {
        citaDeHoy(Cita.CONFIRMADA);
        tieneHistoria();
        llego();
        RegistrarTriajeRequest datos = new RegistrarTriajeRequest(new BigDecimal("61"), new BigDecimal("158"), "120/80",
                80, null, new BigDecimal("98"), List.of(), null);

        ApiException error = exigeError(HttpStatus.BAD_REQUEST, () -> servicio.registrar(sesion, ID_CITA, datos));

        assertEquals("Registra la temperatura o elige mantener el valor anterior.", error.getMessage());
        verify(triajeRepository, never()).save(any());
    }

    @Test
    void mantenerSinTriajeAnteriorResponde409() {
        citaDeHoy(Cita.CONFIRMADA);
        tieneHistoria();
        llego();
        RegistrarTriajeRequest datos = new RegistrarTriajeRequest(null, new BigDecimal("158"), "120/80", 80,
                new BigDecimal("36.5"), new BigDecimal("98"), List.of("peso"), null);

        ApiException error = exigeError(HttpStatus.CONFLICT, () -> servicio.registrar(sesion, ID_CITA, datos));

        assertEquals("No hay un valor anterior que mantener para el peso.", error.getMessage());
        verify(triajeRepository, never()).save(any());
    }

    @Test
    void unaMedidaDesconocidaResponde400() {
        citaDeHoy(Cita.CONFIRMADA);
        tieneHistoria();
        llego();
        RegistrarTriajeRequest datos = new RegistrarTriajeRequest(new BigDecimal("61"), new BigDecimal("158"), "120/80",
                80, new BigDecimal("36.5"), new BigDecimal("98"), List.of("glucosa"), null);

        ApiException error = exigeError(HttpStatus.BAD_REQUEST, () -> servicio.registrar(sesion, ID_CITA, datos));

        assertEquals("No reconocemos la medida «glucosa».", error.getMessage());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "80/120 | En la presión arterial, la sistólica (el primer número) debe ser mayor que la diastólica.",
            "300/80 | La presión arterial está fuera de rango: la sistólica va de 60 a 260 y la diastólica de 30 a 160 mmHg.",
            "120/20 | La presión arterial está fuera de rango: la sistólica va de 60 a 260 y la diastólica de 30 a 160 mmHg."
    })
    void unaPresionImposibleResponde400(String presion, String mensaje) {
        citaDeHoy(Cita.CONFIRMADA);
        tieneHistoria();
        llego();
        RegistrarTriajeRequest datos = new RegistrarTriajeRequest(new BigDecimal("61"), new BigDecimal("158"), presion,
                80, new BigDecimal("36.5"), new BigDecimal("98"), null, null);

        ApiException error = exigeError(HttpStatus.BAD_REQUEST, () -> servicio.registrar(sesion, ID_CITA, datos));

        assertEquals(mensaje, error.getMessage());
        verify(triajeRepository, never()).save(any());
    }

    @Test
    void sinLlegadaNoSeRegistraElTriaje() {
        citaDeHoy(Cita.CONFIRMADA);
        tieneHistoria();
        when(recepcionService.llegada(any())).thenReturn(Optional.empty());

        ApiException error = exigeError(HttpStatus.CONFLICT, () -> servicio.registrar(sesion, ID_CITA, todoMedido()));

        assertEquals("Primero registra la llegada del paciente con su ticket.", error.getMessage());
        verifyNoInteractions(auditoriaRepository, notificacionService);
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "ATENDIDA   | El paciente ya fue atendido en esta cita.",
            "NO_ASISTIO | La cita quedó como inasistencia.",
            "CANCELADA  | La cita fue cancelada."
    })
    void unaCitaCerradaNoAdmiteTriaje(String estado, String mensaje) {
        citaDeHoy(estado);
        tieneHistoria();
        llego();

        ApiException error = exigeError(HttpStatus.CONFLICT, () -> servicio.registrar(sesion, ID_CITA, todoMedido()));

        assertEquals(mensaje, error.getMessage());
    }

    @Test
    void unaCitaDeOtroDiaNoAdmiteTriaje() {
        Cita cita = DatosPrueba.cita(ID_CITA, paciente, DatosPrueba.horario(5, doctor, HOY.plusDays(1)), Cita.CONFIRMADA);
        when(citaRepository.buscarConDetalle(ID_CITA)).thenReturn(Optional.of(cita));
        tieneHistoria();
        llego();

        ApiException error = exigeError(HttpStatus.CONFLICT, () -> servicio.registrar(sesion, ID_CITA, todoMedido()));

        assertEquals("Solo se registra el triaje de las citas de hoy.", error.getMessage());
    }

    @Test
    void citaInexistenteResponde404() {
        when(citaRepository.buscarConDetalle(anyInt())).thenReturn(Optional.empty());

        exigeError(HttpStatus.NOT_FOUND, () -> servicio.detalle(sesion, 999));
    }

    // ----- Cálculos -----

    @Test
    void elImcUsaLaTallaEnMetrosYUnDecimal() {
        assertEquals("25.0", SignosVitales.imc(new BigDecimal("62.5"), new BigDecimal("158")));
        assertEquals("22.9", SignosVitales.imc(new BigDecimal("70"), new BigDecimal("175")));
        assertNull(SignosVitales.imc(null, new BigDecimal("158")));
    }

    @Test
    void losNumerosSeMuestranSinCerosDeMas() {
        assertEquals("62.5", SignosVitales.texto(new BigDecimal("62.50")));
        assertEquals("158", SignosVitales.texto(new BigDecimal("158.00")));
        assertEquals("100", SignosVitales.texto(new BigDecimal("100.00")));
        assertEquals("120/80", SignosVitales.texto("120/80"));
    }

    @Test
    void lasMedidasMantenidasSeLeenDeLaColumna() {
        Triaje triaje = new Triaje();
        triaje.setValoresMantenidos("peso, presion_arterial");

        assertEquals(List.of(MedidaTriaje.PESO, MedidaTriaje.PRESION_ARTERIAL),
                new ArrayList<>(MedidaTriaje.mantenidas(triaje)));
        assertEquals("peso,talla", MedidaTriaje.columnas(MedidaTriaje.desdeClaves(List.of("talla", "peso"))));
    }

    private static <T> List<T> anyList() {
        return org.mockito.ArgumentMatchers.anyList();
    }
}
