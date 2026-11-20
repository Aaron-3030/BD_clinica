// =====================================================================
// BD-CLINICA · Capa de Controladores (Controladores HTTP)
// Archivo: src/controllers/paciente.controller.js
// Propósito: Control de peticiones CRUD para pacientes en fragmentación vertical
// =====================================================================

const pacienteService = require('../services/paciente.service');
const { validarPacientePayload } = require('../middlewares/validators');

/**
 * GET /api/pacientes
 * Parámetro opcional de query: ?solo=publico
 */
async function listarPacientes(req, res) {
  const soloPublico = req.query.solo === 'publico' || req.query.tipo === 'publico';
  const pacientes = await pacienteService.listarPacientes(soloPublico);
  res.status(200).json(pacientes);
}

/**
 * GET /api/pacientes/:id
 */
async function obtenerPacientePorId(req, res) {
  const id = req.params.id;
  const paciente = await pacienteService.obtenerPacientePorId(id);
  res.status(200).json(paciente);
}

/**
 * POST /api/pacientes
 * Registra al paciente de forma atómica en paciente_publico y paciente_sensible.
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
