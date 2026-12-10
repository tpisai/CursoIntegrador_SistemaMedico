-- ============================================================
-- BASE DE DATOS: SLGR
-- Script 12 · Triaje.
--
-- El personal de triaje recibe al paciente: valida el ticket de su
-- cita (antes lo hacía administración) y registra sus signos vitales.
-- Algunas medidas no se toman en cada visita: el peso o la talla se
-- actualizan cada semana o cada dos, según la enfermera. Esas medidas
-- se "mantienen": el triaje nuevo copia el valor del anterior y deja
-- anotado cuáles copió.
--
-- Re-ejecutable: instalar_bd.ps1 -Actualizar lo vuelve a correr.
--
-- Cuenta de demostración (PIN guardado con BCrypt):
--   Triaje   DNI 44556688   PIN 445566   (Yesenia Ccori)
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO rol (nombre, descripcion)
VALUES ('TRIAJE', 'Personal de triaje: valida el ticket del paciente y registra sus signos vitales')
ON CONFLICT (nombre) DO UPDATE SET descripcion = EXCLUDED.descripcion;

-- Medidas que el triaje copió del anterior en vez de tomarlas de nuevo, separadas por comas,
-- con el nombre de su columna: "peso,talla". NULL si todas se midieron en ese triaje.
ALTER TABLE triaje ADD COLUMN IF NOT EXISTS valores_mantenidos VARCHAR(120);

INSERT INTO usuario (id_rol, dni, nombres, apellidos, correo, telefono, pin_hash, terminos_aceptados)
SELECT r.id_rol, '44556688', 'Yesenia', 'Ccori Palomino', 'yesenia.ccori@saludgrau.pe', '987200088',
       crypt('445566', gen_salt('bf', 10)), TRUE
FROM rol r
WHERE r.nombre = 'TRIAJE'
  AND NOT EXISTS (SELECT 1 FROM usuario u WHERE u.dni = '44556688');

-- ============================================================
-- FIN DEL SCRIPT
-- ============================================================
