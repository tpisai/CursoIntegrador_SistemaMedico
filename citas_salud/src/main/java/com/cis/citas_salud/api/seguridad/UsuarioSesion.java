package com.cis.citas_salud.api.seguridad;

import com.cis.citas_salud.api.ApiException;

/** Usuario autenticado de la petición actual (sale del token). */
public record UsuarioSesion(Integer idUsuario, String rol) {

    public static final String PACIENTE = "PACIENTE";
    public static final String DOCTOR = "DOCTOR";
    public static final String ADMINISTRADOR = "ADMINISTRADOR";
    // Recibe al paciente: valida su ticket y registra sus signos vitales (sql/12_triaje.sql).
    public static final String TRIAJE = "TRIAJE";

    public UsuarioSesion exigirRol(String rolEsperado) {
        if (!rolEsperado.equals(rol)) {
            throw ApiException.prohibido("Esta opción no está disponible para tu tipo de cuenta.");
        }
        return this;
    }
}
