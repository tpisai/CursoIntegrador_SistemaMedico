package com.cis.citas_salud.service;

import com.cis.citas_salud.api.ApiException;
import com.cis.citas_salud.api.dto.TriajeDto.DetalleTriajeResponse;
import com.cis.citas_salud.api.dto.TriajeDto.Etapa;
import com.cis.citas_salud.api.dto.TriajeDto.PacienteDelDiaResponse;
import com.cis.citas_salud.api.dto.TriajeDto.PacienteTriajeResponse;
import com.cis.citas_salud.api.dto.TriajeDto.RegistrarTriajeRequest;
import com.cis.citas_salud.api.dto.TriajeDto.SignosVitalesResponse;
import com.cis.citas_salud.api.seguridad.UsuarioSesion;
import com.cis.citas_salud.entity.Auditoria;
import com.cis.citas_salud.entity.Cita;
import com.cis.citas_salud.entity.HistoriaClinica;
import com.cis.citas_salud.entity.Horario;
import com.cis.citas_salud.entity.Notificacion;
import com.cis.citas_salud.entity.Paciente;
import com.cis.citas_salud.entity.Triaje;
import com.cis.citas_salud.entity.Usuario;
import com.cis.citas_salud.repository.AuditoriaRepository;
import com.cis.citas_salud.repository.CitaRepository;
import com.cis.citas_salud.repository.HistoriaClinicaRepository;
import com.cis.citas_salud.repository.TriajeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

/**
 * Triaje: el personal registra los signos vitales del paciente que ya llegó, antes de su consulta.
 * Cada medida se toma de nuevo o se mantiene la del triaje anterior (el peso y la talla, por ejemplo,
 * se actualizan cada semana o cada dos, según la enfermera).
 */
@Service
@Transactional
public class TriajeService {

    private static final int TRIAJES_ANTERIORES = 5;
    // La agenda del día muestra lo pendiente y lo ya cerrado; las citas canceladas no llegan.
    private static final List<String> EN_AGENDA = List.of(Cita.RESERVADA, Cita.CONFIRMADA, Cita.ATENDIDA, Cita.NO_ASISTIO);
    private static final Pattern PRESION = Pattern.compile("^(\\d{2,3})/(\\d{2,3})$");

    private final RecepcionService recepcionService;
    private final CitaRepository citaRepository;
    private final HistoriaClinicaRepository historiaRepository;
    private final TriajeRepository triajeRepository;
    private final AuditoriaRepository auditoriaRepository;
    private final NotificacionService notificacionService;

    public TriajeService(RecepcionService recepcionService, CitaRepository citaRepository,
                         HistoriaClinicaRepository historiaRepository, TriajeRepository triajeRepository,
                         AuditoriaRepository auditoriaRepository, NotificacionService notificacionService) {
        this.recepcionService = recepcionService;
        this.citaRepository = citaRepository;
        this.historiaRepository = historiaRepository;
        this.triajeRepository = triajeRepository;
        this.auditoriaRepository = auditoriaRepository;
        this.notificacionService = notificacionService;
    }

    /** Pacientes citados ese día (por defecto hoy) con su llegada y su triaje. */
    @Transactional(readOnly = true)
    public List<PacienteDelDiaResponse> pacientesDelDia(UsuarioSesion sesion, LocalDate fecha) {
        recepcionService.personal(sesion);
        LocalDate dia = fecha != null ? fecha : LocalDate.now();
        List<Cita> citas = citaRepository.delDia(EN_AGENDA, dia);
        if (citas.isEmpty()) return List.of();
        Map<Integer, LocalDateTime> llegadas = recepcionService.llegadas(citas, dia);
        Set<Integer> pacientes = citas.stream().map(c -> c.getPaciente().getIdPaciente()).collect(Collectors.toSet());
        Map<Integer, LocalDateTime> triajes = triajeRepository
                .ultimosPorPaciente(pacientes, dia.atStartOfDay(), dia.plusDays(1).atStartOfDay()).stream()
                .collect(Collectors.toMap(f -> (Integer) f[0], f -> (LocalDateTime) f[1]));
        return citas.stream()
                .map(c -> respuesta(c, llegadas.get(c.getIdCita()), triajes.get(c.getPaciente().getIdPaciente())))
                .toList();
    }

    /** Lo que ve la enfermera al abrir el triaje de una cita: el paciente y sus signos vitales vigentes. */
    @Transactional(readOnly = true)
    public DetalleTriajeResponse detalle(UsuarioSesion sesion, Integer idCita) {
        recepcionService.personal(sesion);
        Cita cita = cita(idCita);
        Optional<HistoriaClinica> historia = historiaRepository.findByPaciente_IdPaciente(cita.getPaciente().getIdPaciente());
        Optional<LocalDateTime> llegada = recepcionService.llegada(cita);
        List<Triaje> triajes = historia.map(this::triajes).orElse(List.of());
        String motivo = impedimento(cita, llegada, historia);
        List<SignosVitalesResponse> anteriores = IntStream.range(0, Math.min(TRIAJES_ANTERIORES, triajes.size()))
                .mapToObj(i -> SignosVitales.vigentes(triajes.subList(i, triajes.size())))
                .toList();
        Horario h = cita.getHorario();
        return new DetalleTriajeResponse(
                cita.getIdCita(),
                cita.getNumeroTicket(),
                Formato.fecha(h.getFecha()),
                Formato.hora(h.getHoraInicio()),
                cita.getEstado(),
                h.getDoctor().getEspecialidad().getNombre(),
                h.getDoctor().getUsuario().getNombreCorto(),
                h.getConsultorio().getUbicacion(),
                paciente(cita.getPaciente(), historia.orElse(null)),
                llegada.map(l -> Formato.hora(l.toLocalTime())).orElse(null),
                motivo == null,
                motivo,
                SignosVitales.vigentes(triajes),
                anteriores);
    }

    /** Registra el triaje de hoy: cada medida se toma de nuevo o se mantiene la anterior. */
    public SignosVitalesResponse registrar(UsuarioSesion sesion, Integer idCita, RegistrarTriajeRequest datos) {
        Usuario enfermera = recepcionService.personal(sesion);
        Cita cita = cita(idCita);
        Optional<HistoriaClinica> historia = historiaRepository.findByPaciente_IdPaciente(cita.getPaciente().getIdPaciente());
        String motivo = impedimento(cita, recepcionService.llegada(cita), historia);
        if (motivo != null) throw ApiException.conflicto(motivo);

        Set<MedidaTriaje> mantener = MedidaTriaje.desdeClaves(datos.mantener());
        List<Triaje> triajes = triajes(historia.orElseThrow());
        Triaje anterior = triajes.isEmpty() ? null : triajes.get(0);
        // Ya tenía triaje hoy: la enfermera corrige o vuelve a medir.
        boolean actualiza = anterior != null && anterior.getFechaTriaje().toLocalDate().equals(LocalDate.now());
        Triaje nuevo = new Triaje();
        nuevo.setHistoriaClinica(historia.get());
        nuevo.setFechaTriaje(LocalDateTime.now());
        for (MedidaTriaje medida : MedidaTriaje.values()) {
            Object valor;
            if (mantener.contains(medida)) {
                valor = anterior == null ? null : medida.leer(anterior);
                if (valor == null) {
                    throw ApiException.conflicto("No hay un valor anterior que mantener para " + medida.nombre() + ".");
                }
            } else {
                valor = medida.solicitado(datos);
                if (valor == null) {
                    throw ApiException.datosInvalidos("Registra " + medida.nombre() + " o elige mantener el valor anterior.");
                }
            }
            medida.escribir(nuevo, valor);
        }
        if (!mantener.contains(MedidaTriaje.PRESION_ARTERIAL)) validarPresion(nuevo.getPresionArterial());
        nuevo.setValoresMantenidos(MedidaTriaje.columnas(mantener));
        nuevo.setObservaciones(textoOpcional(datos.observaciones()));
        triajeRepository.save(nuevo);

        String paciente = Formato.nombrePaciente(cita.getPaciente().getUsuario());
        auditoriaRepository.save(new Auditoria(enfermera, Auditoria.REGISTRAR_TRIAJE, Auditoria.ENTIDAD_TRIAJE,
                nuevo.getIdTriaje(), "Triaje de " + paciente + " (ticket " + cita.getNumeroTicket() + ")."
                + (mantener.isEmpty() ? "" : " Se mantuvieron: " + mantener.stream().map(MedidaTriaje::nombre)
                        .collect(Collectors.joining(", ")) + ".")));
        Horario h = cita.getHorario();
        if (actualiza) {
            notificacionService.crear(h.getDoctor().getUsuario(), Notificacion.CITA,
                    "Triaje actualizado · " + cita.getNumeroTicket(),
                    "Triaje tomó de nuevo los signos vitales de " + paciente + " para su cita de las "
                            + Formato.hora(h.getHoraInicio()) + ".");
        } else {
            notificacionService.crear(h.getDoctor().getUsuario(), Notificacion.CITA,
                    "Triaje listo · " + cita.getNumeroTicket(),
                    paciente + " ya pasó por triaje y espera su cita de las " + Formato.hora(h.getHoraInicio()) + ".");
        }

        List<Triaje> conElNuevo = new ArrayList<>(triajes.size() + 1);
        conElNuevo.add(nuevo);
        conElNuevo.addAll(triajes);
        return SignosVitales.vigentes(conElNuevo);
    }

    private List<Triaje> triajes(HistoriaClinica historia) {
        return triajeRepository.findByHistoriaClinica_IdHistoriaOrderByFechaTriajeDescIdTriajeDesc(historia.getIdHistoria());
    }

    private Cita cita(Integer idCita) {
        return citaRepository.buscarConDetalle(idCita)
                .orElseThrow(() -> ApiException.noEncontrado("No encontramos esa cita."));
    }

    /** Por qué todavía no se puede registrar el triaje de la cita; null si se puede. */
    private static String impedimento(Cita cita, Optional<LocalDateTime> llegada, Optional<HistoriaClinica> historia) {
        if (!cita.estaActiva()) {
            return switch (cita.getEstado()) {
                case Cita.ATENDIDA -> "El paciente ya fue atendido en esta cita.";
                case Cita.NO_ASISTIO -> "La cita quedó como inasistencia.";
                default -> "La cita fue cancelada.";
            };
        }
        if (!cita.getHorario().getFecha().equals(LocalDate.now())) return "Solo se registra el triaje de las citas de hoy.";
        if (llegada.isEmpty()) return "Primero registra la llegada del paciente con su ticket.";
        if (historia.isEmpty()) return "El paciente no tiene historia clínica abierta.";
        return null;
    }

    private static void validarPresion(String presion) {
        Matcher m = PRESION.matcher(presion);
        if (!m.matches()) throw ApiException.datosInvalidos("Escribe la presión arterial como 120/80.");
        int sistolica = Integer.parseInt(m.group(1));
        int diastolica = Integer.parseInt(m.group(2));
        if (sistolica < 60 || sistolica > 260 || diastolica < 30 || diastolica > 160) {
            throw ApiException.datosInvalidos(
                    "La presión arterial está fuera de rango: la sistólica va de 60 a 260 y la diastólica de 30 a 160 mmHg.");
        }
        if (sistolica <= diastolica) {
            throw ApiException.datosInvalidos(
                    "En la presión arterial, la sistólica (el primer número) debe ser mayor que la diastólica.");
        }
    }

    private static PacienteDelDiaResponse respuesta(Cita cita, LocalDateTime llegada, LocalDateTime triaje) {
        Horario h = cita.getHorario();
        Etapa etapa = switch (cita.getEstado()) {
            case Cita.ATENDIDA -> Etapa.ATENDIDO;
            case Cita.NO_ASISTIO -> Etapa.NO_ASISTIO;
            default -> llegada == null ? Etapa.POR_LLEGAR : triaje != null ? Etapa.CON_TRIAJE : Etapa.EN_ESPERA;
        };
        return new PacienteDelDiaResponse(
                cita.getIdCita(),
                cita.getNumeroTicket(),
                Formato.hora(h.getHoraInicio()),
                cita.getEstado(),
                Formato.nombrePaciente(cita.getPaciente().getUsuario()),
                cita.getPaciente().getUsuario().getDni(),
                h.getDoctor().getEspecialidad().getNombre(),
                h.getDoctor().getUsuario().getNombreCorto(),
                h.getConsultorio().getUbicacion(),
                llegada == null ? null : Formato.hora(llegada.toLocalTime()),
                triaje == null ? null : Formato.hora(triaje.toLocalTime()),
                etapa);
    }

    private static PacienteTriajeResponse paciente(Paciente paciente, HistoriaClinica historia) {
        Usuario usuario = paciente.getUsuario();
        LocalDate nacimiento = paciente.getFechaNacimiento();
        return new PacienteTriajeResponse(
                usuario.getNombres() + " " + usuario.getApellidos(),
                usuario.getDni(),
                nacimiento == null ? null : Period.between(nacimiento, LocalDate.now()).getYears(),
                paciente.getSexo(),
                historia == null ? null : historia.getNumeroHistoria(),
                historia == null ? null : historia.getAlergias());
    }

    private static String textoOpcional(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
