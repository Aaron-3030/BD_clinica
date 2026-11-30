// =====================================================================
// BD-CLINICA · Capa de Controladores (Controladores HTTP)
// Archivo: src/controllers/medico.controller.js
// Propósito: Manejo de peticiones HTTP para el recurso 'medico'
// =====================================================================

const medicoService = require('../services/medico.service');
const { validarSedeDeMedicos } = require('../middlewares/validators');
const { asegurarCatalogo } = require('../middlewares/sedes-cache');

/**
 * GET /api/medicos            -> todos los médicos
 * GET /api/medicos?sede=ID    -> solo los médicos de esa sede
 */
async function listarMedicos(req, res) {
  await asegurarCatalogo(); // catálogo de sedes para validar ?sede=
  const idSede = validarSedeDeMedicos(req.query);
  const medicos = idSede !== undefined
    ? await medicoService.listarMedicosPorSede(idSede)
    : await medicoService.listarMedicos();
  res.status(200).json(medicos);
}

/**
 * GET /api/medicos/sede/:sedeId
 */
async function listarMedicosPorSede(req, res) {
  const idSede = req.params.sedeId;
  const medicos = await medicoService.listarMedicosPorSede(idSede);
  res.status(200).json(medicos);
}

/**
 * GET /api/medicos/detalle/:id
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
