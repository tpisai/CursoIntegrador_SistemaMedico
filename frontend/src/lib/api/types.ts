// DTOs que intercambia el frontend con la API (records de citas_salud/.../api/dto).
// Los estados replican los CHECK de sql/citas_salud.sql; las fechas viajan como
// "YYYY-MM-DD" y las horas como "HH:mm".

export type Rol = "PACIENTE" | "DOCTOR" | "ADMISION" | "ADMINISTRADOR" | "TRIAJE"

export interface Usuario {
  idUsuario: number
  dni: string
  nombres: string
  apellidos: string
  correo: string
  rol: Rol
  // Nombre de la especialidad cuando el usuario es doctor.
  especialidad: string | null
}

export interface Sesion {
  token: string
  usuario: Usuario
}

export interface LoginRequest {
  dni: string
  pin: string
}

export interface RegistroRequest {
  tipoCuenta: "PACIENTE"
  nombres: string
  apellidos: string
  dni: string
  correo: string
  pin: string
  terminosAceptados: boolean
}

export interface CrearDoctorRequest {
  nombres: string
  apellidos: string
  dni: string
  correo: string
  pin: string
  idEspecialidad: number
  cmp: string
}

export interface RecuperarPinRequest {
  correo: string
}

export interface RestablecerPinRequest {
  correo: string
  codigo: string
  pinNuevo: string
}

export interface Especialidad {
  idEspecialidad: number
  nombre: string
}

export interface Doctor {
  idDoctor: number
  idEspecialidad: number
  // Nombre ya formateado por el backend, p. ej. "Dr. Rodrigo Mendoza".
  nombreCompleto: string
}

export interface Consultorio {
  idConsultorio: number
  nombre: string
  zona: string | null
  piso: string | null
  numero: string | null
}

export interface DisponibilidadDia {
  fecha: string
  cuposDisponibles: number
}

export type EstadoHorario = "DISPONIBLE" | "RESERVADO" | "CANCELADO" | "FINALIZADO"

export interface Horario {
  idHorario: number
  fecha: string
  horaInicio: string
  horaFin: string
  estado: EstadoHorario
}

export type EstadoCita = "RESERVADA" | "CONFIRMADA" | "ATENDIDA" | "CANCELADA" | "NO_ASISTIO"

export interface Cita {
  idCita: number
  numeroTicket: string
  estado: EstadoCita
  fecha: string
  horaInicio: string
  horaFin: string
  especialidad: string
  doctor: string
  // Ubicación ya formateada, p. ej. "Módulo A · Consultorio 3".
  consultorio: string
}

export interface FilaReporte {
  // Ids de la fila: ambos null en los totales; idDoctor null en las filas por especialidad.
  idEspecialidad: number | null
  idDoctor: number | null
  nombre: string
  // Especialidad del doctor; vacío en las demás filas.
  detalle: string | null
  total: number
  atendidas: number
  noAsistio: number
  canceladas: number
  pendientes: number
  // % de citas cerradas a las que el paciente no asistió.
  ausentismo: number
}

export interface ReporteCitas {
  desde: string
  hasta: string
  totales: FilaReporte
  porEspecialidad: FilaReporte[]
  porDoctor: FilaReporte[]
}

export interface ReporteIntegralCitas {
  desde: string
  hasta: string
  granularidad: "SEMANAL" | "MENSUAL"
  totalProgramadas: number
  activas: number
  atendidas: number
  noAsistio: number
  canceladas: number
  tasaAsistencia: number
  evolucion: { periodo: string; programadas: number; activas: number; atendidas: number; noAsistio: number; canceladas: number }[]
  porEstado: { estado: EstadoCita; cantidad: number }[]
  porEspecialidad: { especialidad: string; estado: EstadoCita; cantidad: number }[]
  detalle: { idCita: number; fecha: string; hora: string; especialidad: string; doctor: string; estado: EstadoCita }[]
}

/** Opción de un filtro del reporte de citas. En los doctores, `detalle` es su especialidad. */
export interface OpcionReporte {
  id: number
  nombre: string
  detalle: string | null
}

export interface FiltrosReporte {
  especialidades: OpcionReporte[]
  doctores: OpcionReporte[]
}

export interface FilaOcupacion {
  nombre: string
  detalle: string | null
  ofertados: number
  ocupados: number
  disponibles: number
  cancelados: number
  porcentajeOcupacion: number
}

export interface ReporteOcupacionHorarios {
  desde: string
  hasta: string
  totales: FilaOcupacion
  porEspecialidad: FilaOcupacion[]
  porDoctor: FilaOcupacion[]
}

export interface KpisPrescripcion {
  totalAtenciones: number
  totalMedicamentos: number
  promedioMedicamentosPorReceta: number
  porcentajeConsultasConReceta: number
}

export interface MedicamentoFrecuente {
  nombre: string
  cantidad: number
}

export interface DiagnosticoFrecuente {
  nombre: string
  atenciones: number
}

export interface PrescripcionPorMedico {
  idDoctor: number
  doctor: string
  especialidad: string
  recetas: number
}

export interface TendenciaSemanal {
  semana: string
  recetas: number
}

export interface ReportePrescripcion {
  desde: string
  hasta: string
  kpis: KpisPrescripcion
  topMedicamentos: MedicamentoFrecuente[]
  topDiagnosticos: DiagnosticoFrecuente[]
  porMedico: PrescripcionPorMedico[]
  tendenciaSemanal: TendenciaSemanal[]
}

export interface ReservarCitaRequest {
  idHorario: number
  motivo?: string
}

export interface AtencionHistorial {
  idCita: number
  idAtencion: number | null
  tieneDerivacion: boolean
  fecha: string
  especialidad: string
  doctor: string
  estado: Extract<EstadoCita, "ATENDIDA" | "NO_ASISTIO">
  tieneOrdenExamen: boolean
}

export interface DocumentoMedico {
  idDocumento: number
  tipoDocumento: string
  nombreArchivo: string
  fechaCarga: string
}

// --- Panel del doctor ---

export interface CitaAsignada {
  idCita: number
  numeroTicket: string
  estado: EstadoCita
  fecha: string
  horaInicio: string
  horaFin: string
  // "Luis Ramírez H."
  paciente: string
  dniPaciente: string
  motivo: string | null
  consultorio: string
}

export interface CambioFechaRequest {
  idCita: number
  motivo: string
}

export interface DerivacionRequest {
  idCita: number
  establecimiento: string
  especialidad: string
  motivo: string
  antecedentes: string
  factoresRiesgo: string
}

export type TipoSolicitud = "CAMBIO_HORARIO" | "DERIVACION"
export type EstadoSolicitud = "PENDIENTE" | "EN_REVISION" | "APROBADA" | "RECHAZADA" | "RESUELTA"

export interface Solicitud {
  idSolicitud: number
  tipo: TipoSolicitud
  estado: EstadoSolicitud
  // "YYYY-MM-DDTHH:mm:ss"
  fechaSolicitud: string
  paciente: string
  fechaCita: string
  horaCita: string
  // Nueva fecha propuesta o establecimiento de destino, ya en texto.
  detalle: string | null
  motivo: string
  respuestaAdmin: string | null
}

export interface MedicamentoRequest {
  nombreMedicamento: string
  dosis?: string
  cantidad?: string
  viaAdministracion?: string
  presentacion?: string
  unidadesPorToma?: string
  frecuencia?: string
  duracion?: string
  orden?: number
}

export interface RegistrarAtencionRequest {
  asistio: boolean
  anamnesis?: string
  examenFisico?: string
  diagnostico?: string
  tratamiento?: string
  observaciones?: string
  examenesRequeridos?: string
  motivoClinico?: string
  medicamentos?: MedicamentoRequest[]
}

export interface AtencionRegistrada {
  idCita: number
  estadoCita: Extract<EstadoCita, "ATENDIDA" | "NO_ASISTIO">
  // null si el paciente no asistió.
  idAtencion: number | null
}

// --- Portal del paciente: cambios de fecha (RF-17) ---

export type DecisionCambio = "MISMO_DOCTOR" | "OTRO_DOCTOR" | "CANCELADA"

export interface ResolverCambioRequest {
  decision: DecisionCambio
  // Obligatorio para MISMO_DOCTOR y OTRO_DOCTOR.
  idHorarioNuevo?: number
}

/** Cambio de fecha aprobado que espera la decisión del paciente. */
export interface CambioPendiente {
  idSolicitud: number
  idCita: number
  idDoctor: number
  idEspecialidad: number
  idConsultorio: number
  doctor: string
  especialidad: string
  // Cita original: "YYYY-MM-DD" y "HH:mm".
  fecha: string
  hora: string
  consultorio: string
  motivo: string
  fechaSolicitud: string
  respuestaAdmin: string | null
}

export interface CambioPaciente {
  idSolicitud: number
  estado: EstadoSolicitud
  fechaSolicitud: string
  fechaCita: string
  horaCita: string
  // "Cambio al …" o "Cambio solicitado: …"
  detalle: string | null
  motivo: string
  respuestaAdmin: string | null
  // Solo cuando administración aprobó la solicitud.
  constanciaDisponible: boolean
}

export interface ResolucionCambio {
  idSolicitud: number
  estado: EstadoSolicitud
  decision: DecisionCambio
  // Mensaje listo para mostrar al paciente.
  mensaje: string
  // Cita nueva cuando eligió otro doctor.
  idCitaNueva: number | null
  numeroTicket: string | null
}

// --- Panel de administración ---

export interface ResumenAdmin {
  citasHoy: number
  solicitudesPendientes: number
  campaniasVigentes: number
  // % de citas del mes sin asistencia.
  ausentismoMes: number
}

export interface SolicitudAdmin {
  idSolicitud: number
  tipo: TipoSolicitud
  estado: EstadoSolicitud
  fechaSolicitud: string
  doctor: string
  especialidad: string
  paciente: string
  dniPaciente: string
  fechaCita: string
  horaCita: string
  detalle: string | null
  motivo: string
  respuestaAdmin: string | null
  // "YYYY-MM-DDTHH:mm:ss" de la respuesta; null mientras está pendiente.
  fechaRespuesta: string | null
  // "Andrea Meza": quién respondió; null mientras está pendiente.
  revisor: string | null
  idAtencion: number | null
}

export interface ResponderSolicitudRequest {
  decision: "APROBAR" | "RECHAZAR"
  respuesta?: string
}

export interface CrearHorariosRequest {
  idDoctor: number
  idConsultorio: number
  fecha: string
  horaInicio: string
  horaFin: string
  duracionMinutos: number
}

export interface CrearHorariosResponse {
  creados: number
  // Turnos que ya existían o se cruzaban con otros del doctor.
  omitidos: number
  fecha: string
  doctor: string
  consultorio: string
}

// RF-12: validación del ticket en triaje.
export type ResultadoTicket = "VALIDO" | "YA_VALIDADO" | "OTRO_DIA" | "NO_ACTIVA"

export interface TicketRecepcion {
  idCita: number
  numeroTicket: string
  estado: EstadoCita
  paciente: string
  dniPaciente: string
  especialidad: string
  doctor: string
  fecha: string
  horaInicio: string
  consultorio: string
  resultado: ResultadoTicket
  // Indicación para triaje, ya en texto.
  mensaje: string
  // "YYYY-MM-DDTHH:mm:ss"; null si aún no se valida.
  validadoEn: string | null
}

export type EstadoCampania = "PLANIFICADA" | "ACTIVA" | "FINALIZADA" | "CANCELADA"

export interface CrearCampaniaRequest {
  titulo: string
  descripcion?: string
  fechaInicio: string
  fechaFin: string
  // "HH:mm"; sin hora fija si no se envía.
  hora?: string
  lugar?: string
  cupos: number
}

export interface CampaniaAdmin {
  idCampania: number
  titulo: string
  descripcion: string | null
  fechaInicio: string
  fechaFin: string
  hora: string | null
  lugar: string | null
  estado: EstadoCampania
  cupos: number
  cuposDisponibles: number
  inscritos: number
}

// --- Campañas (paciente) ---

export interface Campania {
  idCampania: number
  titulo: string
  descripcion: string | null
  fechaInicio: string
  fechaFin: string
  hora: string | null
  lugar: string | null
  estado: EstadoCampania
  cupos: number
  cuposDisponibles: number
  // Inscripción del paciente; ambos null si aún no se inscribe.
  idInscripcion: number | null
  // Código del comprobante, p. ej. "C-000012".
  codigoInscripcion: string | null
}

export interface Inscripcion {
  idInscripcion: number
  // Código del comprobante, p. ej. "C-000012".
  codigo: string
  idCampania: number
  campania: string
  fechaInscripcion: string
}

// --- Notificaciones ---

export interface Notificacion {
  idNotificacion: number
  tipo: "CITA" | "SOLICITUD" | "CAMPANIA" | "SISTEMA" | "RECORDATORIO"
  titulo: string
  mensaje: string
  leida: boolean
  // "YYYY-MM-DDTHH:mm:ss"
  fechaEnvio: string
}

// --- Consulta del doctor: paciente, historia clínica y exámenes ---

/** CONSULTA: ficha de consulta. APOYO_DIAGNOSTICO: laboratorio, ecografía y rayos X reportan exámenes. */
export type TipoEspecialidad = "CONSULTA" | "APOYO_DIAGNOSTICO"

export interface PacienteConsulta {
  idPaciente: number
  nombreCompleto: string
  dni: string
  fechaNacimiento: string | null
  edad: number | null
  sexo: string | null
  grupoSanguineo: string | null
  telefono: string | null
  correo: string
  direccion: string | null
  contactoEmergencia: string | null
  telefonoEmergencia: string | null
  numeroHistoria: string | null
  alergias: string | null
  antecedentes: string | null
  medicacionHabitual: string | null
}

export interface MedicamentoRecetado {
  nombreMedicamento: string
  dosis: string | null
  presentacion: string | null
  viaAdministracion: string | null
  unidadesPorToma: string | null
  frecuencia: string | null
  duracion: string | null
  cantidad: string | null
}

export interface ResultadoExamen {
  tipoExamen: string
  resultado: string
  valorReferencia: string | null
  interpretacion: string | null
}

export interface AtencionPrevia {
  idAtencion: number
  idCita: number
  fecha: string
  especialidad: string
  tipoEspecialidad: TipoEspecialidad
  doctor: string
  // La registró el doctor que consulta: solo él descarga su receta y sus documentos clínicos.
  propia: boolean
  // La cita tiene una solicitud de derivación: se puede emitir la referencia.
  tieneDerivacion: boolean
  // La atención emitió una orden de exámenes: el doctor puede descargarla.
  tieneOrdenExamen: boolean
  anamnesis: string | null
  examenFisico: string | null
  diagnostico: string | null
  tratamiento: string | null
  observaciones: string | null
  medicamentos: MedicamentoRecetado[]
  resultados: ResultadoExamen[]
  documentos: DocumentoMedico[]
}

export interface ConsultaDoctor {
  cita: CitaAsignada
  especialidad: string
  modo: TipoEspecialidad
  // La cita está activa y es de hoy o de un día anterior.
  puedeAtender: boolean
  // Atención ya registrada para esta cita; null si aún no se atiende.
  idAtencion: number | null
  paciente: PacienteConsulta
  historial: AtencionPrevia[]
  // Signos vitales del último triaje; null si el paciente nunca pasó por triaje.
  triaje: SignosVitales | null
}

export interface ResultadoExamenRequest {
  tipoExamen: string
  resultado: string
  valorReferencia?: string
  interpretacion?: string
}

export interface AntecedentesRequest {
  alergias: string
  antecedentes: string
  medicacionHabitual: string
}
// --- Carrusel de eventos (anuncios) ---

export type EstadoAnuncio = "VIGENTE" | "PROGRAMADO" | "VENCIDO" | "OCULTO"

export interface Anuncio {
  idAnuncio: number
  titulo: string
  descripcion: string | null
  // Texto corto sobre el banner, p. ej. "Nueva especialidad".
  etiqueta: string | null
  // Ruta del portal ("/paciente/agendar") o URL https; null si no lleva botón.
  enlace: string | null
  textoBoton: string | null
  // Ruta bajo /api, p. ej. "/anuncios/4/imagen?v=1732540800".
  imagenUrl: string
}

export interface AnuncioAdmin extends Anuncio {
  fechaInicio: string
  fechaFin: string
  activo: boolean
  estado: EstadoAnuncio
  anchoImagen: number
  altoImagen: number
  fechaCreacion: string | null
}

export interface CrearAnuncioDatos {
  titulo: string
  descripcion?: string
  etiqueta?: string
  enlace?: string
  textoBoton?: string
  fechaInicio: string
  fechaFin: string
  imagen: File
}

// --- Triaje: llegada del paciente y signos vitales ---

/** En qué punto del día está el paciente: llega, pasa por triaje y después a la consulta. */
export type EtapaTriaje = "POR_LLEGAR" | "EN_ESPERA" | "CON_TRIAJE" | "ATENDIDO" | "NO_ASISTIO"

export interface PacienteDelDia {
  idCita: number
  numeroTicket: string
  horaInicio: string
  estadoCita: EstadoCita
  // "Luis Ramírez H."
  paciente: string
  dniPaciente: string
  especialidad: string
  doctor: string
  consultorio: string
  // "HH:mm" en que se validó el ticket; null si aún no llega.
  llegada: string | null
  // "HH:mm" del triaje de hoy; null si aún no lo tiene.
  triaje: string | null
  etapa: EtapaTriaje
}

export type MedidaTriaje =
  | "peso"
  | "talla"
  | "presionArterial"
  | "frecuenciaCardiaca"
  | "temperatura"
  | "saturacionOxigeno"

export interface ValorMedido {
  // "62.5", "120/80"; null si nunca se registró.
  valor: string | null
  // "YYYY-MM-DDTHH:mm:ss" del triaje en que se tomó de verdad.
  medidaEl: string | null
  // El triaje copió el valor del anterior en vez de medirlo.
  mantenida: boolean
}

export type SignosVitales = Record<MedidaTriaje, ValorMedido> & {
  idTriaje: number
  // "YYYY-MM-DDTHH:mm:ss" del triaje.
  fecha: string
  // Índice de masa corporal; null si falta el peso o la talla.
  imc: string | null
  observaciones: string | null
}

export interface PacienteTriaje {
  nombreCompleto: string
  dni: string
  edad: number | null
  sexo: string | null
  numeroHistoria: string | null
  alergias: string | null
}

export interface DetalleTriaje {
  idCita: number
  numeroTicket: string
  fecha: string
  horaInicio: string
  estadoCita: EstadoCita
  especialidad: string
  doctor: string
  consultorio: string
  paciente: PacienteTriaje
  llegada: string | null
  puedeRegistrar: boolean
  // Por qué aún no se puede registrar el triaje; null si se puede.
  motivo: string | null
  ultimo: SignosVitales | null
  // Hasta cinco triajes, del más reciente al más antiguo.
  anteriores: SignosVitales[]
}

// Cada medida va con su valor o en mantener (se copia del triaje anterior).
export interface RegistrarTriajeRequest {
  peso?: number
  talla?: number
  presionArterial?: string
  frecuenciaCardiaca?: number
  temperatura?: number
  saturacionOxigeno?: number
  mantener: MedidaTriaje[]
  observaciones?: string
}
