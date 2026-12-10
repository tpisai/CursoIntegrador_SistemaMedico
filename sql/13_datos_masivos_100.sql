-- ============================================================
-- BASE DE DATOS: SLGR
-- Script 13 · Más de 100 registros por tabla.
-- Completa los datos masivos del script 11: las tablas que
-- quedaban con 100 registros o menos (o apenas por encima)
-- pasan a tener 120 o más en una instalación limpia.
--
-- Necesita los datos del 11 (el 12, de triaje, no hace falta).
-- Es re-ejecutable: si ya cargó (existe el usuario de DNI
-- 70000091) no hace nada, así instalar_bd.ps1 -Actualizar no
-- falla ni duplica datos.
--
-- Cuentas nuevas (PIN guardado con BCrypt, igual que en el 11):
--   Pacientes       DNI 70000091 a 70000120  PIN 123456
--   Doctores        DNI 71000081 a 71000106  PIN 654321
--   Administración  DNI 72000081 a 72000120  PIN 445566
--
-- Nombres, DNI, colegiaturas y correos son inventados. Las fechas
-- se calculan desde el día en que se ejecuta el script.
--
-- Registros nuevos por tabla:
--   rol 40 · permiso 40 · cargo 40 · cargo_permiso 120
--   usuario 96 · paciente 30 · historia_clinica 30
--   personal_administrativo 40 · especialidad 26 · doctor 26
--   consultorio 26 · doctor_consultorio 26 · orden_examen 30
--   solicitud 24 · campania 40 · inscripcion_campania 60
--   notificacion 96 · recuperacion_pin 40 · anuncio 40
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
    -- Los mismos nombres del 11; las fórmulas cambian para no repetir personas.
    v_nombres_f TEXT[] := ARRAY['María', 'Rosa', 'Carmen', 'Lucía', 'Ana', 'Sofía', 'Valeria', 'Gabriela',
        'Patricia', 'Elena', 'Milagros', 'Diana', 'Karina', 'Fiorella', 'Jessica', 'Silvia', 'Claudia',
        'Mónica', 'Paola', 'Andrea'];
    v_nombres_m TEXT[] := ARRAY['José', 'Luis', 'Carlos', 'Jorge', 'Miguel', 'Juan', 'Pedro', 'Ricardo',
        'Fernando', 'Raúl', 'Víctor', 'César', 'Alberto', 'Diego', 'Martín', 'Óscar', 'Manuel', 'Javier',
        'Hugo', 'Renato'];
    v_apellidos TEXT[] := ARRAY['Quispe', 'Huamán', 'Flores', 'Rojas', 'Mamani', 'García', 'Sánchez',
        'Ramírez', 'Torres', 'Chávez', 'Vargas', 'Castillo', 'Mendoza', 'Gutiérrez', 'Espinoza', 'Díaz',
        'Ramos', 'Cruz', 'Vásquez', 'Salazar', 'Paredes', 'Cárdenas', 'Palomino', 'Ccori', 'Ticona',
        'Condori', 'Romero', 'Aguilar', 'Silva', 'Medina', 'Herrera', 'Morales', 'Valverde', 'Cabrera',
        'Navarro', 'Zevallos', 'Poma', 'Inga', 'Apaza', 'Villanueva'];
    v_calles TEXT[] := ARRAY['Av. Nicolás Ayllón', 'Jr. Los Pinos', 'Calle Las Flores', 'Av. Perú',
        'Jr. Santa Rosa', 'Av. Huascata', 'Calle Los Olivos', 'Jr. Lima', 'Av. Miguel Grau',
        'Calle San Martín', 'Jr. Tacna', 'Av. Los Ángeles'];
    v_grupos TEXT[] := ARRAY['O+', 'O+', 'O+', 'A+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-'];

    -- Áreas y módulos que el 11 no tenía.
    v_areas TEXT[] := ARRAY['ODONTOLOGIA', 'OBSTETRICIA', 'PSICOLOGIA', 'SERVICIO_SOCIAL', 'TOPICO',
        'INMUNIZACIONES', 'CRED', 'RECURSOS_HUMANOS', 'MANTENIMIENTO', 'ATENCION_AL_USUARIO'];
    v_areas_texto TEXT[] := ARRAY['odontología', 'obstetricia', 'psicología', 'servicio social', 'tópico',
        'inmunizaciones', 'crecimiento y desarrollo', 'recursos humanos', 'mantenimiento',
        'atención al usuario'];
    v_niveles TEXT[] := ARRAY['SUPERVISOR', 'COORDINADOR', 'TECNICO', 'ASISTENTE'];
    v_niveles_texto TEXT[] := ARRAY['Supervisor', 'Coordinador', 'Técnico', 'Asistente'];
    v_modulos TEXT[] := ARRAY['ESPECIALIDADES', 'CONSULTORIOS', 'HISTORIAS_CLINICAS', 'NOTIFICACIONES',
        'INSCRIPCIONES', 'PERSONAL', 'CARGOS', 'ROLES'];
    v_modulos_texto TEXT[] := ARRAY['especialidades', 'consultorios', 'historias clínicas', 'notificaciones',
        'inscripciones', 'personal', 'cargos', 'roles'];
    v_acciones TEXT[] := ARRAY['VER', 'CREAR', 'EDITAR', 'ELIMINAR', 'EXPORTAR'];
    v_acciones_texto TEXT[] := ARRAY['Consultar', 'Registrar', 'Modificar', 'Eliminar', 'Exportar'];

    -- 26 especialidades que no están en el 03, el 05 ni el 11.
    v_especialidades TEXT[] := ARRAY['Nefrología Pediátrica', 'Hematología Pediátrica', 'Oncología Pediátrica',
        'Infectología Pediátrica', 'Dermatología Pediátrica', 'Reumatología Pediátrica', 'Ginecología Oncológica',
        'Medicina Reproductiva', 'Uroginecología', 'Cirugía Laparoscópica', 'Cirugía de Mano',
        'Ortopedia Infantil', 'Psicología Clínica', 'Psicología Infantil', 'Terapia Respiratoria',
        'Nutrición Clínica', 'Implantología Dental', 'Medicina de Emergencias y Desastres', 'Anestesiología',
        'Medicina Intensiva', 'Ecocardiografía', 'Electroencefalografía', 'Electromiografía', 'Audiometría',
        'Monitoreo Holter', 'Ecografía Doppler'];
    v_apoyo TEXT[] := ARRAY['Ecocardiografía', 'Electroencefalografía', 'Electromiografía', 'Audiometría',
        'Monitoreo Holter', 'Ecografía Doppler'];

    v_campanias TEXT[] := ARRAY['Vacunación contra la influenza', 'Despistaje de anemia infantil',
        'Tamizaje de diabetes e hipertensión', 'Campaña de salud bucal', 'Charla de nutrición saludable',
        'Despistaje de cáncer de cuello uterino', 'Despistaje de cáncer de mama',
        'Campaña de agudeza visual', 'Tamizaje de salud mental', 'Vacunación contra el VPH',
        'Desparasitación escolar', 'Control de peso y talla', 'Prevención del dengue',
        'Planificación familiar', 'Despistaje de tuberculosis', 'Prueba rápida de VIH y sífilis',
        'Salud del adulto mayor', 'Lactancia materna', 'Prevención de la osteoporosis',
        'Primeros auxilios para la familia'];
    -- Sede de cada jornada y su local; van en el título porque los del 11 ya usan "Jornada 1" a "Jornada 4".
    v_sedes TEXT[] := ARRAY['Huascata', 'Ñaña', 'Morón', 'Santa Inés', 'Miguel Grau', 'Chaclacayo Centro',
        'Los Ángeles', 'Collana'];
    v_lugares TEXT[] := ARRAY['Local comunal de Huascata', 'Local comunal de Ñaña', 'Mercado Morón',
        'Losa deportiva de Santa Inés', 'I.E. Miguel Grau', 'Parque central de Chaclacayo',
        'Local comunal de Los Ángeles', 'Losa deportiva de Collana'];

    v_hash_paciente TEXT;
    v_hash_doctor TEXT;
    v_hash_admin TEXT;
    v_hash_codigo TEXT;
BEGIN
    IF EXISTS (SELECT 1 FROM usuario WHERE dni = '70000091') THEN
        RAISE NOTICE 'Los datos del script 13 ya estaban cargados; no se insertó nada.';
        RETURN;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM usuario WHERE dni = '70000001') THEN
        RAISE NOTICE 'Faltan los datos masivos del script 11; ejecuta primero sql/11_datos_masivos.sql.';
        RETURN;
    END IF;

    -- Un hash por PIN: BCrypt es lento a propósito y el mismo hash sirve para todas las cuentas.
    v_hash_paciente := crypt('123456', gen_salt('bf', 10));
    v_hash_doctor := crypt('654321', gen_salt('bf', 10));
    v_hash_admin := crypt('445566', gen_salt('bf', 10));
    v_hash_codigo := crypt('482915', gen_salt('bf', 10));


    -- ========================================================
    -- CATÁLOGOS: rol, permiso, cargo, cargo_permiso
    -- ========================================================

    -- 10 áreas x 4 niveles = 40 roles.
    INSERT INTO rol (nombre, descripcion)
    SELECT v_niveles[n] || '_' || v_areas[a],
           v_niveles_texto[n] || ' del área de ' || v_areas_texto[a]
    FROM generate_series(1, 10) a CROSS JOIN generate_series(1, 4) n
    ORDER BY a, n
    ON CONFLICT (nombre) DO NOTHING;

    -- 8 módulos x 5 acciones = 40 permisos.
    INSERT INTO permiso (nombre, descripcion)
    SELECT v_modulos[m] || '_' || v_acciones[x],
           v_acciones_texto[x] || ' en el módulo de ' || v_modulos_texto[m]
    FROM generate_series(1, 8) m CROSS JOIN generate_series(1, 5) x
    ORDER BY m, x
    ON CONFLICT (nombre) DO NOTHING;

    -- 10 áreas x 4 niveles = 40 cargos; uno de cada diez queda inactivo.
    INSERT INTO cargo (nombre, descripcion, estado)
    SELECT v_niveles_texto[n] || ' de ' || v_areas_texto[a],
           'Responsable de las tareas de ' || v_areas_texto[a] || ' en el nivel de '
               || lower(v_niveles_texto[n]),
           CASE WHEN (a * 4 + n) % 10 = 0 THEN 'INACTIVO' ELSE 'ACTIVO' END
    FROM generate_series(1, 10) a CROSS JOIN generate_series(1, 4) n
    ORDER BY a, n
    ON CONFLICT (nombre) DO NOTHING;

    -- Cada cargo nuevo recibe 3 de los permisos nuevos (120 filas).
    INSERT INTO cargo_permiso (id_cargo, id_permiso)
    SELECT c.id_cargo, p.id_permiso
    FROM (SELECT ca.id_cargo, row_number() OVER (ORDER BY a, n) AS orden
          FROM generate_series(1, 10) a
          CROSS JOIN generate_series(1, 4) n
          JOIN cargo ca ON ca.nombre = v_niveles_texto[n] || ' de ' || v_areas_texto[a]) c
    CROSS JOIN generate_series(0, 2) s
    JOIN (SELECT pe.id_permiso, row_number() OVER (ORDER BY m, x) AS orden
          FROM generate_series(1, 8) m
          CROSS JOIN generate_series(1, 5) x
          JOIN permiso pe ON pe.nombre = v_modulos[m] || '_' || v_acciones[x]) p
      ON p.orden = ((c.orden - 1) * 3 + s * 7) % 40 + 1
    ON CONFLICT DO NOTHING;


    -- ========================================================
    -- ESPECIALIDADES Y CONSULTORIOS (26 de cada uno)
    -- ========================================================

    INSERT INTO especialidad (nombre, descripcion, tipo)
    SELECT e,
           CASE WHEN e = ANY (v_apoyo) THEN 'Apoyo al diagnóstico: ' || lower(e)
                ELSE 'Consulta especializada de ' || lower(e) END,
           CASE WHEN e = ANY (v_apoyo) THEN 'APOYO_DIAGNOSTICO' ELSE 'CONSULTA' END
    FROM unnest(v_especialidades) WITH ORDINALITY AS t(e, k)
    ORDER BY k
    ON CONFLICT (nombre) DO NOTHING;

    -- Pisos 9 a 11 de la torre de especialidades: consultorios 81 a 106.
    INSERT INTO consultorio (nombre, zona, piso, numero)
    SELECT 'Consultorio ' || k, 'Torre de especialidades', ((k - 1) / 10 + 1)::TEXT, k::TEXT
    FROM generate_series(81, 106) k
    WHERE NOT EXISTS (
        SELECT 1 FROM consultorio c
        WHERE c.zona = 'Torre de especialidades' AND c.numero = k::TEXT
    );


    -- ========================================================
    -- USUARIOS (96)
    -- ========================================================

    -- 30 pacientes: DNI 70000091 a 70000120. Se registraron hace más de un año, antes de sus campañas.
    INSERT INTO usuario (id_rol, dni, nombres, apellidos, correo, telefono, pin_hash, estado,
                         fecha_registro, terminos_aceptados)
    SELECT r.id_rol, (70000000 + k)::TEXT, p.nombre, p.apellidos,
           translate(lower(split_part(p.nombre, ' ', 1) || '.' || split_part(p.apellidos, ' ', 1)),
                     'áéíóúñü', 'aeiounu') || k || '@correo.com',
           (930000000 + k)::TEXT, v_hash_paciente,
           CASE WHEN k % 30 = 0 THEN 'INACTIVO' ELSE 'ACTIVO' END,
           current_timestamp - make_interval(days => 700 - (k - 90) * 10), TRUE
    FROM generate_series(91, 120) k
    CROSS JOIN LATERAL (
        SELECT CASE WHEN k % 2 = 0 THEN v_nombres_f[(k * 3 + 7) % 20 + 1] ELSE v_nombres_m[(k * 3 + 7) % 20 + 1] END AS nombre,
               v_apellidos[(k * 7 + 13) % 40 + 1] || ' ' || v_apellidos[(k * 13 + 29) % 40 + 1] AS apellidos
    ) p
    JOIN rol r ON r.nombre = 'PACIENTE'
    ORDER BY k;

    -- 26 doctores: DNI 71000081 a 71000106.
    INSERT INTO usuario (id_rol, dni, nombres, apellidos, correo, telefono, pin_hash, fecha_registro,
                         terminos_aceptados)
    SELECT r.id_rol, (71000000 + k)::TEXT, p.nombre, p.apellidos,
           translate(lower(split_part(p.nombre, ' ', 1) || '.' || split_part(p.apellidos, ' ', 1)),
                     'áéíóúñü', 'aeiounu') || '.md' || k || '@saludgrau.pe',
           (940000000 + k)::TEXT, v_hash_doctor,
           current_timestamp - make_interval(days => 500 - k * 3), TRUE
    FROM generate_series(81, 106) k
    CROSS JOIN LATERAL (
        SELECT CASE WHEN k % 2 = 1 THEN v_nombres_f[(k * 7 + 3) % 20 + 1] ELSE v_nombres_m[(k * 7 + 3) % 20 + 1] END AS nombre,
               v_apellidos[(k * 11 + 17) % 40 + 1] || ' ' || v_apellidos[(k * 3 + 31) % 40 + 1] AS apellidos
    ) p
    JOIN rol r ON r.nombre = 'DOCTOR'
    ORDER BY k;

    -- 40 del personal administrativo: DNI 72000081 a 72000120.
    INSERT INTO usuario (id_rol, dni, nombres, apellidos, correo, telefono, pin_hash, fecha_registro,
                         terminos_aceptados)
    SELECT r.id_rol, (72000000 + k)::TEXT, p.nombre, p.apellidos,
           translate(lower(split_part(p.nombre, ' ', 1) || '.' || split_part(p.apellidos, ' ', 1)),
                     'áéíóúñü', 'aeiounu') || '.adm' || k || '@saludgrau.pe',
           (950000000 + k)::TEXT, v_hash_admin,
           current_timestamp - make_interval(days => 600 - k * 4), TRUE
    FROM generate_series(81, 120) k
    CROSS JOIN LATERAL (
        SELECT CASE WHEN k % 3 = 0 THEN v_nombres_m[(k * 11 + 5) % 20 + 1] ELSE v_nombres_f[(k * 11 + 5) % 20 + 1] END AS nombre,
               v_apellidos[(k * 9 + 7) % 40 + 1] || ' ' || v_apellidos[(k * 7 + 19) % 40 + 1] AS apellidos
    ) p
    JOIN rol r ON r.nombre = 'ADMINISTRADOR'
    ORDER BY k;


    -- ========================================================
    -- PACIENTES E HISTORIAS CLÍNICAS (30)
    -- ========================================================

    INSERT INTO paciente (id_usuario, fecha_nacimiento, sexo, direccion, grupo_sanguineo,
                          contacto_emergencia, telefono_emergencia)
    SELECT u.id_usuario,
           current_date - make_interval(years => 2 + (k * 7) % 78, days => (k * 37) % 365),
           CASE WHEN k % 2 = 0 THEN 'FEMENINO' ELSE 'MASCULINO' END,
           v_calles[k % 12 + 1] || ' ' || (100 + k * 13) || ', Chaclacayo',
           v_grupos[k % 10 + 1],
           v_nombres_f[(k * 5) % 20 + 1] || ' ' || split_part(u.apellidos, ' ', 1),
           (960000000 + k)::TEXT
    FROM generate_series(91, 120) k
    JOIN usuario u ON u.dni = (70000000 + k)::TEXT
    ORDER BY k;

    INSERT INTO historia_clinica (id_paciente, numero_historia, fecha_apertura, alergias, antecedentes,
                                  medicacion_habitual)
    SELECT p.id_paciente, 'HC-' || lpad(p.id_paciente::TEXT, 6, '0'), u.fecha_registro::DATE,
           (ARRAY['Ninguna conocida', 'Ninguna conocida', 'Penicilina', 'Sulfas', 'AINES', 'Mariscos'])[k % 6 + 1],
           (ARRAY['Sin antecedentes de importancia.', 'Hipertensión arterial en tratamiento.',
                  'Diabetes mellitus tipo 2.', 'Asma bronquial leve.', 'Gastritis crónica.',
                  'Cesárea hace 5 años.', 'Apendicectomía en la infancia.', 'Hipotiroidismo.'])[k % 8 + 1],
           (ARRAY['Ninguna', 'Losartán 50 mg cada 24 horas', 'Metformina 850 mg cada 12 horas', 'Ninguna',
                  'Omeprazol 20 mg en ayunas', 'Ninguna', 'Ninguna', 'Levotiroxina 50 µg en ayunas'])[k % 8 + 1]
    FROM generate_series(91, 120) k
    JOIN usuario u ON u.dni = (70000000 + k)::TEXT
    JOIN paciente p ON p.id_usuario = u.id_usuario
    ORDER BY k;


    -- ========================================================
    -- PERSONAL ADMINISTRATIVO (40): cada uno en un cargo nuevo
    -- ========================================================

    INSERT INTO personal_administrativo (id_usuario, id_cargo, estado)
    SELECT u.id_usuario, c.id_cargo, CASE WHEN k % 25 = 0 THEN 'INACTIVO' ELSE 'ACTIVO' END
    FROM generate_series(81, 120) k
    JOIN usuario u ON u.dni = (72000000 + k)::TEXT
    JOIN (SELECT ca.id_cargo, 80 + row_number() OVER (ORDER BY a, n) AS orden
          FROM generate_series(1, 10) a
          CROSS JOIN generate_series(1, 4) n
          JOIN cargo ca ON ca.nombre = v_niveles_texto[n] || ' de ' || v_areas_texto[a]) c ON c.orden = k
    ORDER BY k;


    -- ========================================================
    -- DOCTORES (26): uno por especialidad nueva, cada uno con
    -- su consultorio en la torre de especialidades.
    -- ========================================================

    INSERT INTO doctor (id_usuario, id_especialidad, cmp)
    SELECT u.id_usuario, e.id_especialidad, lpad((70000 + k * 17)::TEXT, 6, '0')
    FROM generate_series(81, 106) k
    JOIN usuario u ON u.dni = (71000000 + k)::TEXT
    JOIN especialidad e ON e.nombre = v_especialidades[k - 80]
    ORDER BY k;

    INSERT INTO doctor_consultorio (id_doctor, id_consultorio)
    SELECT d.id_doctor, c.id_consultorio
    FROM generate_series(81, 106) k
    JOIN usuario u ON u.dni = (71000000 + k)::TEXT
    JOIN doctor d ON d.id_usuario = u.id_usuario
    JOIN consultorio c ON c.zona = 'Torre de especialidades' AND c.numero = k::TEXT
    ON CONFLICT DO NOTHING;


    -- ========================================================
    -- ÓRDENES DE EXAMEN (30): las atenciones de los doctores del
    -- 11 que se quedaron sin orden reciben la que corresponde a
    -- su diagnóstico.
    -- ========================================================

    INSERT INTO orden_examen (id_atencion, examenes_requeridos, motivo_clinico, fecha_emision)
    SELECT a.id_atencion, coalesce(ex.examenes, 'Hemograma completo'),
           'Confirmar diagnóstico: ' || coalesce(lower(a.diagnostico), 'evaluación clínica'),
           a.fecha_atencion + INTERVAL '20 minutes'
    FROM atencion a
    JOIN doctor d ON d.id_doctor = a.id_doctor
    JOIN usuario u ON u.id_usuario = d.id_usuario
    LEFT JOIN (VALUES
        ('Faringoamigdalitis aguda.', 'Hemograma completo'),
        ('Hipertensión arterial estadio 1.', 'Perfil lipídico, creatinina'),
        ('Diabetes mellitus tipo 2.', 'Glucosa en ayunas, hemoglobina glicosilada'),
        ('Infección del tracto urinario baja.', 'Examen completo de orina, urocultivo'),
        ('Gastritis aguda.', 'Prueba de Helicobacter pylori'),
        ('Bronquitis aguda.', 'Radiografía de tórax'),
        ('Anemia ferropénica leve.', 'Hemoglobina, ferritina'),
        ('Lumbalgia mecánica.', 'Radiografía de columna lumbar'),
        ('Urticaria aguda.', 'Hemograma con eosinófilos'),
        ('Paciente sano.', 'Hemograma, glucosa y perfil lipídico'),
        ('Gastroenteritis aguda.', 'Coprológico funcional'),
        ('Gonartrosis grado II.', 'Radiografía de rodillas'),
        ('Trastorno de ansiedad generalizada.', 'Hormonas tiroideas'),
        ('Miopía.', 'Glucosa en ayunas'),
        ('Otitis media aguda.', 'Hemograma completo')
    ) AS ex(diagnostico, examenes) ON ex.diagnostico = a.diagnostico
    WHERE u.dni BETWEEN '71000001' AND '71000080'
      AND NOT EXISTS (SELECT 1 FROM orden_examen o WHERE o.id_atencion = a.id_atencion)
    ORDER BY a.id_atencion;


    -- ========================================================
    -- SOLICITUDES (24): derivaciones ya respondidas de citas
    -- atendidas que no tenían ninguna solicitud. Ninguna queda
    -- pendiente, así el inicio de administración no cambia.
    -- ========================================================

    INSERT INTO solicitud (id_cita, id_doctor_solicitante, id_personal_revisor, tipo, motivo, fecha_solicitud,
                           estado, fecha_respuesta, respuesta_admin, datos_adicionales)
    SELECT c.id_cita, c.id_doctor, pa.id_personal_administrativo, 'DERIVACION',
           'Requiere evaluación especializada por ' || coalesce(lower(c.diagnostico), 'su evolución clínica'),
           c.fecha + c.hora_inicio + INTERVAL '1 hour',
           CASE WHEN c.orden % 4 = 0 THEN 'RECHAZADA' ELSE 'APROBADA' END,
           c.fecha + 1 + TIME '10:00',
           CASE WHEN c.orden % 4 = 0 THEN 'Completar primero el tratamiento indicado y reevaluar en el control.'
                ELSE 'Hoja de referencia lista para recoger en admisión.' END,
           json_build_object(
               'establecimiento', (ARRAY['Hospital de Chosica — José Agurto Tello',
                                         'Hospital Nacional Hipólito Unanue',
                                         'Hospital Nacional Arzobispo Loayza',
                                         'Instituto Nacional de Salud del Niño',
                                         'Hospital Nacional Dos de Mayo',
                                         'Instituto Nacional de Enfermedades Neoplásicas'])[c.orden % 6 + 1],
               'especialidad', c.especialidad,
               'antecedentes', c.antecedentes,
               'factoresRiesgo', (ARRAY['Ninguno', 'Sedentarismo', 'Tabaquismo', 'Obesidad'])[c.orden % 4 + 1]
           )::TEXT
    FROM (SELECT ci.id_cita, ate.id_doctor, ate.diagnostico, h.fecha, h.hora_inicio, e.nombre AS especialidad,
                 hc.antecedentes, row_number() OVER (ORDER BY ci.id_cita) AS orden
          FROM cita ci
          JOIN horario h ON h.id_horario = ci.id_horario
          JOIN atencion ate ON ate.id_cita = ci.id_cita
          JOIN doctor d ON d.id_doctor = ate.id_doctor
          JOIN usuario ud ON ud.id_usuario = d.id_usuario
          JOIN especialidad e ON e.id_especialidad = d.id_especialidad
          JOIN historia_clinica hc ON hc.id_historia = ate.id_historia
          WHERE ci.estado = 'ATENDIDA'
            AND ud.dni BETWEEN '71000001' AND '71000080'
            AND NOT EXISTS (SELECT 1 FROM solicitud so WHERE so.id_cita = ci.id_cita)) c
    JOIN usuario ua ON ua.dni = (72000080 + (c.orden - 1) % 40 + 1)::TEXT
    JOIN personal_administrativo pa ON pa.id_usuario = ua.id_usuario
    WHERE c.orden <= 24
    ORDER BY c.orden;


    -- ========================================================
    -- CAMPAÑAS (40) E INSCRIPCIONES (60): jornadas del último
    -- año, ya terminadas (una de cada diez se canceló), para no
    -- cambiar las campañas vigentes que ve el paciente.
    -- ========================================================

    INSERT INTO campania (id_personal_administrativo, titulo, descripcion, fecha_inicio, fecha_fin, hora, lugar,
                          estado, cupos, cupos_disponibles)
    SELECT pa.id_personal_administrativo,
           v_campanias[(k - 1) % 20 + 1] || ' · ' || v_sedes[(k + (k - 81) / 20) % 8 + 1],
           'Atención gratuita para la comunidad de Chaclacayo. Trae tu DNI.',
           current_date - (362 - (k - 80) * 7),
           current_date - (362 - (k - 80) * 7) + k % 3,
           TIME '08:00' + make_interval(mins => (k % 5) * 30),
           v_lugares[(k + (k - 81) / 20) % 8 + 1],
           CASE WHEN k % 10 = 0 THEN 'CANCELADA' ELSE 'FINALIZADA' END,
           30 + (k % 5) * 10, 30 + (k % 5) * 10
    FROM generate_series(81, 120) k
    JOIN usuario u ON u.dni = (72000000 + k)::TEXT
    JOIN personal_administrativo pa ON pa.id_usuario = u.id_usuario
    ORDER BY k;

    -- Cada paciente nuevo se inscribió en dos de esas jornadas, tres días antes.
    INSERT INTO inscripcion_campania (id_campania, id_paciente, fecha_inscripcion, estado)
    SELECT ca.id_campania, p.id_paciente,
           (ca.fecha_inicio - 3) + TIME '09:00' + make_interval(mins => (k * 13) % 600),
           CASE WHEN ca.estado = 'CANCELADA' THEN 'CANCELADO'
                WHEN k % 5 = 0 THEN 'NO_ASISTIO'
                ELSE 'ASISTIO' END
    FROM generate_series(91, 120) k
    CROSS JOIN (VALUES (0), (1)) AS s(extra)
    JOIN usuario u ON u.dni = (70000000 + k)::TEXT
    JOIN paciente p ON p.id_usuario = u.id_usuario
    JOIN (SELECT cn.*, row_number() OVER (ORDER BY cn.id_campania) AS orden
          FROM campania cn
          JOIN personal_administrativo pa ON pa.id_personal_administrativo = cn.id_personal_administrativo
          JOIN usuario ua ON ua.id_usuario = pa.id_usuario
          WHERE ua.dni BETWEEN '72000081' AND '72000120') ca
      ON ca.orden = ((k - 91) * 3 + s.extra * 17) % 40 + 1
    ON CONFLICT DO NOTHING;

    -- Cada inscripción (no cancelada) ocupa un cupo.
    UPDATE campania ca
    SET cupos_disponibles = ca.cupos - (
        SELECT count(*) FROM inscripcion_campania ins
        WHERE ins.id_campania = ca.id_campania AND ins.estado <> 'CANCELADO')
    FROM personal_administrativo pa
    JOIN usuario ua ON ua.id_usuario = pa.id_usuario
    WHERE pa.id_personal_administrativo = ca.id_personal_administrativo
      AND ua.dni BETWEEN '72000081' AND '72000120';


    -- ========================================================
    -- NOTIFICACIONES (96): bienvenida para cada cuenta nueva
    -- ========================================================

    INSERT INTO notificacion (id_usuario, titulo, mensaje, tipo, leida, fecha_envio)
    SELECT u.id_usuario, 'Te damos la bienvenida a SaludGrau',
           CASE r.nombre
               WHEN 'PACIENTE' THEN 'Desde aquí puedes reservar tus citas, ver tu ticket y descargar tus documentos médicos.'
               WHEN 'DOCTOR' THEN 'Desde aquí puedes revisar tu agenda, atender a tus pacientes y enviar solicitudes.'
               ELSE 'Desde aquí puedes crear horarios, responder solicitudes y publicar campañas.'
           END,
           'SISTEMA', TRUE, u.fecha_registro + INTERVAL '1 minute'
    FROM usuario u
    JOIN rol r ON r.id_rol = u.id_rol
    WHERE u.dni BETWEEN '70000091' AND '70000120'
       OR u.dni BETWEEN '71000081' AND '71000106'
       OR u.dni BETWEEN '72000081' AND '72000120'
    ORDER BY u.id_usuario;


    -- ========================================================
    -- RECUPERACIÓN DE PIN (40): códigos ya vencidos de los
    -- doctores del 11
    -- ========================================================

    INSERT INTO recuperacion_pin (id_usuario, codigo_hash, fecha_creacion, fecha_expiracion, intentos)
    SELECT u.id_usuario, v_hash_codigo,
           current_timestamp - make_interval(days => 1 + k % 60, mins => k * 7),
           current_timestamp - make_interval(days => 1 + k % 60, mins => k * 7) + INTERVAL '15 minutes',
           k % 4
    FROM generate_series(1, 40) k
    JOIN usuario u ON u.dni = (71000000 + k)::TEXT
    ON CONFLICT (id_usuario) DO NOTHING;


    -- ========================================================
    -- ANUNCIOS (40): banners de hace uno o dos años, ya vencidos,
    -- para no llenar el carrusel actual con imágenes que no existen.
    -- ========================================================

    INSERT INTO anuncio (id_personal_administrativo, titulo, descripcion, etiqueta, enlace, texto_boton,
                         fecha_inicio, fecha_fin, activo, ruta_imagen, tipo_mime, ancho_imagen, alto_imagen,
                         fecha_creacion)
    SELECT pa.id_personal_administrativo,
           v_campanias[(k - 1) % 20 + 1],
           'Información y fechas de la jornada «' || v_campanias[(k - 1) % 20 + 1] || '».',
           (ARRAY['Campaña', 'Evento', 'Charla', 'Nueva especialidad', 'Horario especial'])[k % 5 + 1],
           CASE WHEN k % 2 = 0 THEN '/paciente/comunicacion' ELSE NULL END,
           CASE WHEN k % 2 = 0 THEN 'Ver más' ELSE NULL END,
           current_date - (720 - (k - 80) * 8), current_date - (720 - (k - 80) * 8) + 14,
           k % 4 <> 0,
           'anuncios/demo/anuncio-' || k || '.jpg', 'image/jpeg', 1200, 640,
           (current_date - (722 - (k - 80) * 8))::TIMESTAMP + TIME '11:00'
    FROM generate_series(81, 120) k
    JOIN usuario u ON u.dni = (72000000 + k)::TEXT
    JOIN personal_administrativo pa ON pa.id_usuario = u.id_usuario
    ORDER BY k;

    RAISE NOTICE 'Datos del script 13 cargados.';
END
$$;


-- ============================================================
-- FIN DEL SCRIPT
-- ============================================================
