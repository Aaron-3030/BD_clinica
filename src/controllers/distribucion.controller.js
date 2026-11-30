// =====================================================================
// BD-CLINICA · Capa de Controladores (Controladores HTTP)
// Archivo: src/controllers/distribucion.controller.js
// Propósito: Endpoints de monitoreo del volumen y del estado de los fragmentos
// =====================================================================

const distService = require('../services/distribucion.service');

/**
 * GET /api/distribucion                   -> filas de cada fragmento (arreglo)
 * GET /api/distribucion?formato=analytics -> totales, porcentajes por sede y paridad vertical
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

/**
 * GET /api/distribucion/verificacion
 * Comprueba, con los datos actuales y en modo solo lectura, que la fragmentación
 * sigue siendo correcta: completitud y disyunción horizontal, y reconstrucción vertical.
 */
async function obtenerVerificacion(req, res) {
  const verificacion = await distService.obtenerVerificacionEnVivo();
  res.status(200).json(verificacion);
}

module.exports = {
  obtenerDistribucion,
  obtenerVerificacion
};
