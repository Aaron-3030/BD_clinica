// =====================================================================
// BD-CLINICA · Capa de Repositorios (Acceso a Datos)
// Archivo: src/repositories/cita.repository.js
// Propósito: Operaciones SQL sobre los fragmentos horizontales por sede:
//            - 'cita_ica' (Sede 1)
//            - 'cita_lima' (Sede 2)
//            - 'cita_arequipa' (Sede 3)
// =====================================================================

const { query } = require('../config/database');

// ── Lista blanca de fragmentos horizontales (Seguridad contra inyección SQL) ──
const FRAGMENTOS = {
  1: 'cita_ica',
  2: 'cita_lima',
  3: 'cita_arequipa'
};

// Subconsulta de unión global que demuestra completitud matemática
const UNION_FRAGMENTOS = Object.values(FRAGMENTOS)
  .map(tabla => `SELECT '${tabla}' AS fragmento, id_cita, id_paciente, id_medico, id_sede, fecha_hora, motivo, estado FROM ${tabla}`)
  .join(' UNION ALL ');

/**
 * Obtiene el nombre seguro de la tabla correspondiente a la sede.
 */
function obtenerNombreTablaPorSede(idSede) {
  return FRAGMENTOS[Number(idSede)] || null;
}

/**
 * Consulta la unión de todos los fragmentos horizontales con datos de paciente y médico.
 * (Demostración de completitud horizontal requerida por la rúbrica).
 */
async function obtenerTodas() {
  const sql = `
    SELECT c.fragmento, 
           c.id_cita, 
           c.id_sede, 
           c.id_paciente, 
           c.id_medico,
           p.nombres || ' ' || p.apellidos AS paciente,
           m.nombres || ' ' || m.apellidos AS medico,
           c.fecha_hora, 
           c.motivo, 
           c.estado
    FROM (${UNION_FRAGMENTOS}) c
    JOIN paciente_publico p ON p.id_paciente = c.id_paciente
    JOIN medico m ON m.id_medico = c.id_medico
    ORDER BY c.fecha_hora DESC
  `;
  const { rows } = await query(sql);
  return rows;
}

/**
 * Inserta una nueva cita en el fragmento horizontal correspondiente.
 * El nombre de la tabla proviene estrictamente de la lista blanca.
 */
async function insertarEnFragmento(nombreTabla, { id_paciente, id_medico, id_sede, fecha_hora, motivo }) {
  const sql = `
    INSERT INTO ${nombreTabla} (id_paciente, id_medico, id_sede, fecha_hora, motivo)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id_cita
  `;
  const { rows } = await query(sql, [id_paciente, id_medico, id_sede, fecha_hora, motivo]);
  return rows[0].id_cita;
}

/**
 * Actualiza una cita en un fragmento específico.
 */
async function actualizarEnFragmento(nombreTabla, idCita, { fecha_hora, motivo, estado }) {
  const sql = `
    UPDATE ${nombreTabla}
    SET fecha_hora = COALESCE($1, fecha_hora),
        motivo = COALESCE($2, motivo),
        estado = COALESCE($3, estado)
    WHERE id_cita = $4
  `;
  const { rowCount } = await query(sql, [fecha_hora, motivo, estado, idCita]);
  return rowCount > 0;
}

/**
 * Elimina una cita de un fragmento específico.
 */
async function eliminarEnFragmento(nombreTabla, idCita) {
  const sql = `DELETE FROM ${nombreTabla} WHERE id_cita = $1`;
  const { rowCount } = await query(sql, [idCita]);
  return rowCount > 0;
}

/**
 * Ejecuta una operación de búsqueda sobre cada fragmento hasta encontrar la fila afectada.
 * Útil cuando se desconoce la sede original de la cita en peticiones PUT/DELETE por ID.
 */
async function ejecutarEnFragmentoActivo(operacionFn) {
  for (const tabla of Object.values(FRAGMENTOS)) {
    const afecto = await operacionFn(tabla);
    if (afecto) return tabla;
  }
  return null;
}

module.exports = {
  FRAGMENTOS,
  obtenerNombreTablaPorSede,
  obtenerTodas,
  insertarEnFragmento,
  actualizarEnFragmento,
  eliminarEnFragmento,
  ejecutarEnFragmentoActivo
};
