// =====================================================================
// BD-CLINICA · Capa de Controladores (Controladores HTTP)
// Archivo: src/controllers/paciente.controller.js
// Propósito: Manejo de peticiones HTTP para el recurso 'paciente' (fragmentos verticales)
// =====================================================================

const pacienteService = require('../services/paciente.service');
const { validarPacientePayload, validarVistaPacientes } = require('../middlewares/validators');

/**
 * GET /api/pacientes?vista=publica|completa
 *   publica  -> solo el fragmento paciente_publico (sin datos sensibles)
 *   completa -> reconstrucción vertical (JOIN de ambos fragmentos)
 * Siguen funcionando los alias antiguos ?solo=publico y ?tipo=publico.
 */
async function listarPacientes(req, res) {
  const { soloPublico } = validarVistaPacientes(req.query);
  const pacientes = await pacienteService.listarPacientes(soloPublico);
  res.status(200).json(pacientes);
}

/**
 * GET /api/pacientes/:id?vista=publica|completa
 */
async function obtenerPacientePorId(req, res) {
  const { soloPublico } = validarVistaPacientes(req.query);
  const paciente = await pacienteService.obtenerPacientePorId(req.params.id, { soloPublico });
  res.status(200).json(paciente);
}

/**
 * POST /api/pacientes
 */
async function crearPaciente(req, res) {
  const payloadSanitizado = validarPacientePayload(req.body, false);
  const resultado = await pacienteService.registrarPaciente(payloadSanitizado);
  res.status(201).json(resultado);
}

/**
 * PUT /api/pacientes/:id
 */
async function actualizarPaciente(req, res) {
  const id = req.params.id;
  const payloadSanitizado = validarPacientePayload(req.body, true);
  const resultado = await pacienteService.actualizarPaciente(id, payloadSanitizado);
  res.status(200).json(resultado);
}

/**
 * DELETE /api/pacientes/:id
 */
async function eliminarPaciente(req, res) {
  const id = req.params.id;
  const resultado = await pacienteService.eliminarPaciente(id);
  res.status(200).json(resultado);
}

module.exports = {
  listarPacientes,
  obtenerPacientePorId,
  crearPaciente,
  actualizarPaciente,
  eliminarPaciente
};
