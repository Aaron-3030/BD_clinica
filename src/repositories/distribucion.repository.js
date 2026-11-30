// =====================================================================
// BD-CLINICA · Capa de Repositorios (Acceso a Datos)
// Archivo: src/repositories/distribucion.repository.js
// Propósito: Conteo en tiempo real del volumen de registros en cada fragmento
//            de la base de datos en la nube (Neon Cloud) y verificación de
//            que la fragmentación sigue siendo correcta.
//
// Novedades de esta versión:
//   · La paridad vertical compara IDENTIFICADORES (anti-join), no solo
//     cantidades: dos tablas con el mismo número de filas podrían tener
//     ids distintos.
//   · verificarFragmentacionEnVivo(): comprobaciones de completitud,
//     disyunción y reconstrucción sobre los datos ACTUALES. Reemplaza en la
//     demo al script sql/04, cuyas comparaciones contra las tablas *_origen
//     solo son válidas antes de usar la aplicación (después de un CRUD las
//     tablas origen quedan desactualizadas, a propósito no se modifican).
// =====================================================================

const { query } = require('../config/database');
const { FRAGMENTOS } = require('./cita.repository');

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

/**
 * Compara los dos fragmentos verticales por identificador.
 *
 * @returns {Promise<{
 *   publico: number, sensible: number, reconstruidos: number,
 *   publicos_sin_sensible: number, sensibles_sin_publico: number,
 *   paridad_exacta: boolean
 * }>}
 *   paridad_exacta es true solo si no hay ningún id huérfano en ninguno de
 *   los dos sentidos y la vista v_paciente reconstruye todos los pacientes.
 */
async function obtenerParidadVertical() {
  const sql = `
    SELECT
      (SELECT COUNT(*) FROM paciente_publico)::int  AS publico,
      (SELECT COUNT(*) FROM paciente_sensible)::int AS sensible,
      (SELECT COUNT(*) FROM v_paciente)::int        AS reconstruidos,
      (SELECT COUNT(*) FROM paciente_publico p
        WHERE NOT EXISTS (SELECT 1 FROM paciente_sensible s WHERE s.id_paciente = p.id_paciente))::int AS publicos_sin_sensible,
      (SELECT COUNT(*) FROM paciente_sensible s
        WHERE NOT EXISTS (SELECT 1 FROM paciente_publico p WHERE p.id_paciente = s.id_paciente))::int AS sensibles_sin_publico
  `;
  const { rows } = await query(sql);
  const f = rows[0];
  return {
    publico: f.publico,
    sensible: f.sensible,
    reconstruidos: f.reconstruidos,
    publicos_sin_sensible: f.publicos_sin_sensible,
    sensibles_sin_publico: f.sensibles_sin_publico,
    paridad_exacta: f.publicos_sin_sensible === 0
      && f.sensibles_sin_publico === 0
      && f.reconstruidos === f.publico
  };
}

/**
 * Verifica la fragmentación horizontal de citas con los datos actuales:
 *   · filas por fragmento y cuántas violan su criterio (id_sede esperado)
 *   · ids de cita que aparecen en más de un fragmento (debe ser 0: disyunción)
 *   · total de la vista v_cita contra la suma de los fragmentos (completitud)
 */
async function obtenerVerificacionHorizontal() {
  const porFragmento = Object.entries(FRAGMENTOS)
    .map(([idSede, tabla]) =>
      `SELECT '${tabla}' AS tabla, ${Number(idSede)} AS id_sede, COUNT(*)::int AS filas, ` +
      `COUNT(*) FILTER (WHERE id_sede <> ${Number(idSede)})::int AS fuera_de_criterio FROM ${tabla}`)
    .join(' UNION ALL ');

  const [fragmentos, duplicados, vista] = await Promise.all([
    query(porFragmento),
    query(`SELECT COUNT(*)::int AS total FROM (SELECT id_cita FROM v_cita GROUP BY id_cita HAVING COUNT(*) > 1) d`),
    query('SELECT COUNT(*)::int AS total FROM v_cita')
  ]);

  const filas = fragmentos.rows;
  const sumaFragmentos = filas.reduce((acc, f) => acc + f.filas, 0);
  const fueraDeCriterio = filas.reduce((acc, f) => acc + f.fuera_de_criterio, 0);
  const idsDuplicados = duplicados.rows[0].total;
  const totalVista = vista.rows[0].total;

  return {
    fragmentos: filas,
    suma_fragmentos: sumaFragmentos,
    total_vista: totalVista,
    ids_duplicados: idsDuplicados,
    filas_fuera_de_criterio: fueraDeCriterio,
    completo: sumaFragmentos === totalVista,
    disjunto: idsDuplicados === 0 && fueraDeCriterio === 0
  };
}

/**
 * Verificación integral de la fragmentación (horizontal + vertical) sobre los
 * datos actuales. Es de solo lectura.
 */
async function verificarFragmentacionEnVivo() {
  const [horizontal, vertical] = await Promise.all([
    obtenerVerificacionHorizontal(),
    obtenerParidadVertical()
  ]);

  return {
    generado_en: new Date().toISOString(),
    horizontal,
    vertical,
    consistente: horizontal.completo && horizontal.disjunto && vertical.paridad_exacta
  };
}

module.exports = {
  obtenerEstadisticasFragmentos,
  obtenerParidadVertical,
  obtenerVerificacionHorizontal,
  verificarFragmentacionEnVivo
};
