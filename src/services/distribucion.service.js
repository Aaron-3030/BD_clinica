// =====================================================================
// BD-CLINICA · Capa de Servicios (Lógica de Negocio)
// Archivo: src/services/distribucion.service.js
// Propósito: Análisis y consolidación de métricas de fragmentación de datos
// =====================================================================

const distRepo = require('../repositories/distribucion.repository');

/**
 * Obtiene el conteo exacto de filas en cada fragmento y genera estadísticas analíticas.
 *
 * `paridad_vertical_exacta` compara IDENTIFICADORES entre los dos fragmentos
 * verticales (no solo cantidades): es true únicamente si no hay pacientes
 * públicos sin su registro sensible ni sensibles sin su registro público.
 */
async function obtenerResumenDistribucion() {
  const [filasPorTabla, paridad] = await Promise.all([
    distRepo.obtenerEstadisticasFragmentos(),
    distRepo.obtenerParidadVertical()
  ]);

  // Mapeo rápido a objeto para cálculos
  const conteo = {};
  for (const fila of filasPorTabla) {
    conteo[fila.tabla] = fila.filas;
  }

  const totalCitas = (conteo.cita_ica || 0) + (conteo.cita_lima || 0) + (conteo.cita_arequipa || 0);
  const totalPacientesPublicos = conteo.paciente_publico || 0;
  const porcentaje = (filas) => (totalCitas > 0 ? Number((((filas || 0) / totalCitas) * 100).toFixed(1)) : 0);

  return {
    raw: filasPorTabla,
    totales: {
      pacientes: totalPacientesPublicos,
      citas: totalCitas,
      paridad_vertical_exacta: paridad.paridad_exacta,
      publicos_sin_sensible: paridad.publicos_sin_sensible,
      sensibles_sin_publico: paridad.sensibles_sin_publico
    },
    citas_por_sede: {
      ica: { filas: conteo.cita_ica || 0, porcentaje: porcentaje(conteo.cita_ica) },
      lima: { filas: conteo.cita_lima || 0, porcentaje: porcentaje(conteo.cita_lima) },
      arequipa: { filas: conteo.cita_arequipa || 0, porcentaje: porcentaje(conteo.cita_arequipa) }
    }
  };
}

/**
 * Verificación integral (solo lectura) de la fragmentación con los datos ACTUALES:
 * completitud y disyunción horizontal, y reconstrucción vertical por ids.
 */
async function obtenerVerificacionEnVivo() {
  return await distRepo.verificarFragmentacionEnVivo();
}

module.exports = {
  obtenerResumenDistribucion,
  obtenerVerificacionEnVivo
};
