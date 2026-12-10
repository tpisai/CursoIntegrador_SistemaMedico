package com.cis.citas_salud.api;

import com.cis.citas_salud.api.dto.TriajeDto.DetalleTriajeResponse;
import com.cis.citas_salud.api.dto.TriajeDto.PacienteDelDiaResponse;
import com.cis.citas_salud.api.dto.TriajeDto.RegistrarTriajeRequest;
import com.cis.citas_salud.api.dto.TriajeDto.SignosVitalesResponse;
import com.cis.citas_salud.api.dto.TriajeDto.TicketResponse;
import com.cis.citas_salud.api.seguridad.UsuarioSesion;
import com.cis.citas_salud.service.RecepcionService;
import com.cis.citas_salud.service.TriajeService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/** Portal de triaje: llegada del paciente con su ticket (RF-12) y registro de sus signos vitales. Solo rol TRIAJE. */
@RestController
@RequestMapping("/api/triaje")
public class TriajeController {

    private final RecepcionService recepcionService;
    private final TriajeService triajeService;

    public TriajeController(RecepcionService recepcionService, TriajeService triajeService) {
        this.recepcionService = recepcionService;
        this.triajeService = triajeService;
    }

    @GetMapping("/tickets/{numero}")
    public TicketResponse consultarTicket(UsuarioSesion sesion, @PathVariable("numero") String numeroTicket) {
        return recepcionService.consultar(sesion, numeroTicket);
    }

    @PostMapping("/tickets/{numero}/validacion")
    public TicketResponse validarTicket(UsuarioSesion sesion, @PathVariable("numero") String numeroTicket) {
        return recepcionService.validar(sesion, numeroTicket);
    }

    /** Pacientes citados en el día (por defecto hoy) con su llegada y su triaje. */
    @GetMapping("/pacientes")
    public List<PacienteDelDiaResponse> pacientes(
            UsuarioSesion sesion,
            @RequestParam(value = "fecha", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha) {
        return triajeService.pacientesDelDia(sesion, fecha);
    }

    @GetMapping("/citas/{id}")
    public DetalleTriajeResponse detalle(UsuarioSesion sesion, @PathVariable("id") Integer idCita) {
        return triajeService.detalle(sesion, idCita);
    }

    @PostMapping("/citas/{id}")
    @ResponseStatus(HttpStatus.CREATED)
    public SignosVitalesResponse registrar(UsuarioSesion sesion, @PathVariable("id") Integer idCita,
                                           @Valid @RequestBody RegistrarTriajeRequest datos) {
        return triajeService.registrar(sesion, idCita, datos);
    }
}
