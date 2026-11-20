// =====================================================================
// BD-CLINICA · Capa de Controladores (Controladores HTTP)
// Archivo: src/controllers/medico.controller.js
// Propósito: Manejo de peticiones HTTP para el recurso 'medico'
// =====================================================================

const medicoService = require('../services/medico.service');

/**
 * GET /api/medicos
 * Retorna la lista general de médicos.
 */
async function listarMedicos(req, res) {
  const medicos = await medicoService.listarMedicos();
  res.status(200).json(medicos);
}

/**
 * GET /api/medicos/sede/:sedeId (o /api/medicos/:sedeId)
 * Filtra los médicos asignados a una sede determinada.
 */
async function listarMedicosPorSede(req, res) {
  const idSede = req.params.sedeId;
  const medicos = await medicoService.listarMedicosPorSede(idSede);
  res.status(200).json(medicos);
}

/**
 * GET /api/medicos/detalle/:id
 * Obtiene un médico específico por ID.
 */
async function obtenerMedicoPorId(req, res) {
  const idMedico = req.params.id;
  const medico = await medicoService.obtenerMedicoPorId(idMedico);
  res.status(200).json(medico);
}

module.exports = {
  listarMedicos,
  listarMedicosPorSede,
  obtenerMedicoPorId
};
