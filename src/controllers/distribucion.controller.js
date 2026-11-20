// =====================================================================
// BD-CLINICA · Capa de Controladores (Controladores HTTP)
// Archivo: src/controllers/distribucion.controller.js
// Propósito: Endpoint de monitoreo del volumen y estado de los fragmentos
// =====================================================================

const distService = require('../services/distribucion.service');

/**
 * GET /api/distribucion
 * Retorna las estadísticas de fragmentación en tiempo real.
 * Si el cliente solicita formato crudo para tablas simples (?formato=raw o sin parámetro),
 * retorna el array clásico [{ tabla, filas }] para compatibilidad, o el objeto analítico completo.
 */
async function obtenerDistribucion(req, res) {
  const resumen = await distService.obtenerResumenDistribucion();
  
  // Si el cliente pide el formato analítico avanzado
  if (req.query.formato === 'analytics') {
    return res.status(200).json(resumen);
  }

  // Por defecto retorna el array de filas de cada fragmento
  res.status(200).json(resumen.raw);
}

module.exports = {
  obtenerDistribucion
};
