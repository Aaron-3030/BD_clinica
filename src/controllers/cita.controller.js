// =====================================================================
// BD-CLINICA · Capa de Controladores (Controladores HTTP)
// Archivo: src/controllers/cita.controller.js
// Propósito: Manejo de peticiones HTTP para el recurso 'cita' (fragmentos horizontales)
// =====================================================================

const citaService = require('../services/cita.service');
const { validarCitaPayload, validarFiltrosCitas } = require('../middlewares/validators');
const { asegurarCatalogo } = require('../middlewares/sedes-cache');

/**
 * GET /api/citas?id_sede=&estado=&limit=
 * Los tres filtros son opcionales. Con id_sede la consulta se dirige SOLO al
 * fragmento horizontal de esa sede (el filtro ya no se hace en memoria).
 */
async function listarCitas(req, res) {
  await asegurarCatalogo(); // catálogo de sedes para validar id_sede
  const filtros = validarFiltrosCitas(req.query);
  const citas = await citaService.listarCitas(filtros);
  res.status(200).json(citas);
}

/**
 * GET /api/citas/:id
 * Devuelve una cita con su fragmento, paciente, médico y sede.
 */
async function obtenerCitaPorId(req, res) {
  const cita = await citaService.obtenerCitaPorId(req.params.id);
  res.status(200).json(cita);
}

/**
 * POST /api/citas
 */
async function crearCita(req, res) {
  const payloadSanitizado = validarCitaPayload(req.body, false);
  const resultado = await citaService.registrarCita(payloadSanitizado);
  res.status(201).json(resultado);
}

/**
 * PUT /api/citas/:id
 */
async function actualizarCita(req, res) {
  const id = req.params.id;
  const payloadSanitizado = validarCitaPayload(req.body, true);
  const resultado = await citaService.actualizarCita(id, payloadSanitizado);
  res.status(200).json(resultado);
}

/**
 * DELETE /api/citas/:id
 */
async function eliminarCita(req, res) {
  const id = req.params.id;
  const resultado = await citaService.eliminarCita(id);
  res.status(200).json(resultado);
}

module.exports = {
  listarCitas,
  obtenerCitaPorId,
  crearCita,
  actualizarCita,
  eliminarCita
};
