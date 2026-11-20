// =====================================================================
// BD-CLINICA · Capa de Repositorios (Acceso a Datos)
// Archivo: src/repositories/distribucion.repository.js
// Propósito: Conteo en tiempo real del volumen de registros en cada fragmento
//            de la base de datos en la nube (Neon Cloud)
// =====================================================================

const { query } = require('../config/database');

/**
 * Consulta la cantidad exacta de filas que guarda cada tabla fragmentada.
 * Utilizado por el panel de estadísticas y los gráficos del dashboard.
 * @returns {Promise<Array<{tabla: string, filas: number}>>}
 */
async function obtenerEstadisticasFragmentos() {
  const sql = `
    SELECT 'cita_ica'          AS tabla, COUNT(*)::int AS filas FROM cita_ica
    UNION ALL 
    SELECT 'cita_lima',         COUNT(*)::int           FROM cita_lima
    UNION ALL 
    SELECT 'cita_arequipa',     COUNT(*)::int           FROM cita_arequipa
    UNION ALL 
    SELECT 'paciente_publico',  COUNT(*)::int           FROM paciente_publico
    UNION ALL 
    SELECT 'paciente_sensible', COUNT(*)::int           FROM paciente_sensible
  `;
  const { rows } = await query(sql);
  return rows;
}

module.exports = {
  obtenerEstadisticasFragmentos
};
