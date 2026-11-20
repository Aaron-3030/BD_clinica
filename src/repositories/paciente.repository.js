// =====================================================================
// BD-CLINICA · Capa de Repositorios (Acceso a Datos)
// Archivo: src/repositories/paciente.repository.js
// Propósito: Operaciones SQL directas sobre los fragmentos verticales:
//            - 'paciente_publico' (datos generales)
//            - 'paciente_sensible' (datos confidenciales y de salud)
// =====================================================================

const { query } = require('../config/database');

/**
 * Consulta únicamente el fragmento público de pacientes.
 * Demuestra el aislamiento de datos sensibles para recepción/triaje.
 */
async function obtenerSoloPublicos() {
  const sql = `
    SELECT id_paciente, nombres, apellidos, fecha_nacimiento, sexo, id_sede_registro
    FROM paciente_publico
    ORDER BY id_paciente ASC
  `;
  const { rows } = await query(sql);
  return rows;
}

/**
 * Reconstruye la entidad completa del paciente mediante un JOIN
 * entre ambos fragmentos verticales a través de la PK compartida 'id_paciente'.
 * (Demostración de reconstrucción vertical requerida por la rúbrica).
 */
async function obtenerReconstruidos() {
  const sql = `
    SELECT p.id_paciente, p.nombres, p.apellidos, p.fecha_nacimiento, p.sexo, p.id_sede_registro,
           s.dni, s.telefono, s.correo, s.direccion, s.grupo_sanguineo, s.alergias
    FROM paciente_publico p
    JOIN paciente_sensible s ON s.id_paciente = p.id_paciente
    ORDER BY p.id_paciente ASC
  `;
  const { rows } = await query(sql);
  return rows;
}

/**
 * Obtiene un paciente específico reconstruido por su ID.
 */
async function obtenerPorId(idPaciente) {
  const sql = `
    SELECT p.id_paciente, p.nombres, p.apellidos, p.fecha_nacimiento, p.sexo, p.id_sede_registro,
           s.dni, s.telefono, s.correo, s.direccion, s.grupo_sanguineo, s.alergias
    FROM paciente_publico p
    JOIN paciente_sensible s ON s.id_paciente = p.id_paciente
    WHERE p.id_paciente = $1
  `;
  const { rows } = await query(sql, [idPaciente]);
  return rows[0] || null;
}

/**
 * Inserta en el fragmento 'paciente_publico' usando el cliente de transacción.
 * Devuelve el 'id_paciente' generado por la secuencia compartida.
 */
async function insertarPublico(client, { nombres, apellidos, fecha_nacimiento, sexo, id_sede_registro }) {
  const sql = `
    INSERT INTO paciente_publico (nombres, apellidos, fecha_nacimiento, sexo, id_sede_registro)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id_paciente
  `;
  const { rows } = await client.query(sql, [nombres, apellidos, fecha_nacimiento, sexo, id_sede_registro]);
  return rows[0].id_paciente;
}

/**
 * Inserta en el fragmento 'paciente_sensible' usando el cliente de transacción
 * y el ID generado por el fragmento público.
 */
async function insertarSensible(client, idPaciente, { dni, telefono, correo, direccion, grupo_sanguineo, alergias }) {
  const sql = `
    INSERT INTO paciente_sensible (id_paciente, dni, telefono, correo, direccion, grupo_sanguineo, alergias)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
  `;
  await client.query(sql, [idPaciente, dni, telefono, correo, direccion, grupo_sanguineo, alergias]);
}

/**
 * Actualiza los datos generales en el fragmento público.
 */
async function actualizarPublico(client, idPaciente, { nombres, apellidos, fecha_nacimiento, sexo, id_sede_registro }) {
  const sql = `
    UPDATE paciente_publico
    SET nombres = COALESCE($1, nombres),
        apellidos = COALESCE($2, apellidos),
        fecha_nacimiento = COALESCE($3, fecha_nacimiento),
        sexo = COALESCE($4, sexo),
        id_sede_registro = COALESCE($5, id_sede_registro)
    WHERE id_paciente = $6
  `;
  const { rowCount } = await client.query(sql, [nombres, apellidos, fecha_nacimiento, sexo, id_sede_registro, idPaciente]);
  return rowCount;
}

/**
 * Actualiza los datos médicos y de contacto en el fragmento sensible.
 */
async function actualizarSensible(client, idPaciente, { dni, telefono, correo, direccion, grupo_sanguineo, alergias }) {
  const sql = `
    UPDATE paciente_sensible
    SET dni = COALESCE($1, dni),
        telefono = COALESCE($2, telefono),
        correo = COALESCE($3, correo),
        direccion = COALESCE($4, direccion),
        grupo_sanguineo = COALESCE($5, grupo_sanguineo),
        alergias = COALESCE($6, alergias)
    WHERE id_paciente = $7
  `;
  const { rowCount } = await client.query(sql, [dni, telefono, correo, direccion, grupo_sanguineo, alergias, idPaciente]);
  return rowCount;
}

/**
 * Elimina un paciente de 'paciente_publico'.
 * Por la restricción de clave foránea con 'ON DELETE CASCADE' definida en SQL,
 * PostgreSQL elimina en cascada de forma atómica su registro correspondiente en 'paciente_sensible'.
 */
async function eliminar(idPaciente) {
  const sql = 'DELETE FROM paciente_publico WHERE id_paciente = $1';
  const { rowCount } = await query(sql, [idPaciente]);
  return rowCount > 0;
}

module.exports = {
  obtenerSoloPublicos,
  obtenerReconstruidos,
  obtenerPorId,
  insertarPublico,
  insertarSensible,
  actualizarPublico,
  actualizarSensible,
  eliminar
};
