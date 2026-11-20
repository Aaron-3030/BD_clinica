// =====================================================================
// BD-CLINICA · Capa de Servicios (Lógica de Negocio)
// Archivo: src/services/distribucion.service.js
// Propósito: Análisis y consolidación de métricas de fragmentación de datos
// =====================================================================

const distRepo = require('../repositories/distribucion.repository');

/**
 * Obtiene el conteo exacto de filas en cada fragmento y genera estadísticas analíticas.
 */
async function obtenerResumenDistribucion() {
  const filasPorTabla = await distRepo.obtenerEstadisticasFragmentos();
  
  // Mapeo rápido a objeto para cálculos
  const conteo = {};
  for (const fila of filasPorTabla) {
    conteo[fila.tabla] = fila.filas;
  }

  const totalCitas = (conteo.cita_ica || 0) + (conteo.cita_lima || 0) + (conteo.cita_arequipa || 0);
  const totalPacientesPublicos = conteo.paciente_publico || 0;
  const totalPacientesSensibles = conteo.paciente_sensible || 0;

  return {
    raw: filasPorTabla,
    totales: {
      pacientes: totalPacientesPublicos,
      citas: totalCitas,
      paridad_vertical_exacta: totalPacientesPublicos === totalPacientesSensibles
    },
    citas_por_sede: {
      ica: {
        filas: conteo.cita_ica || 0,
        porcentaje: totalCitas > 0 ? Number(((conteo.cita_ica / totalCitas) * 100).toFixed(1)) : 0
      },
      lima: {
        filas: conteo.cita_lima || 0,
        porcentaje: totalCitas > 0 ? Number(((conteo.cita_lima / totalCitas) * 100).toFixed(1)) : 0
      },
      arequipa: {
        filas: conteo.cita_arequipa || 0,
        porcentaje: totalCitas > 0 ? Number(((conteo.cita_arequipa / totalCitas) * 100).toFixed(1)) : 0
      }
    }
  };
}

module.exports = {
  obtenerResumenDistribucion
};
