// =====================================================================
// BD-CLINICA · Capa de Controladores (Controladores HTTP)
// Archivo: src/controllers/cita.controller.js
// Propósito: Control de peticiones CRUD para citas en fragmentación horizontal
// =====================================================================

const citaService = require('../services/cita.service');
const { validarCitaPayload } = require('../middlewares/validators');

/**
 * GET /api/citas
 * Retorna la consolidación de citas mediante UNION ALL.
 */
async function listarCitas(req, res) {
  let citas = await citaService.listarCitas();
  if (req.query.id_sede) {
    const sedeId = Number(req.query.id_sede);
    citas = citas.filter(c => c.id_sede === sedeId);
  }
  res.status(200).json(citas);
}

/**
 * POST /api/citas
 * Enruta e inserta la cita en el fragmento según id_sede.
 */
async function crearCita(req, res) {
  const payloadSanitizado = validarCitaPayload(req.body, false);
  const resultado = await citaService.registrarCita(payloadSanitizado);
  res.status(201).json(resultado);
}

/**
 * PUT /api/citas/:id
 * Modifica fecha, motivo o estado en el fragmento activo.
 */
async function actualizarCita(req, res) {
  const id = req.params.id;
  const payloadSanitizado = validarCitaPayload(req.body, true);
  const resultado = await citaService.actualizarCita(id, payloadSanitizado);
  res.status(200).json(resultado);
}

/**
 * DELETE /api/citas/:id
 * Elimina la cita del fragmento donde reside.
 */
async function eliminarCita(req, res) {
  const id = req.params.id;
  const resultado = await citaService.eliminarCita(id);
  res.status(200).json(resultado);
}

module.exports = {
  listarCitas,
  crearCita,
  actualizarCita,
  eliminarCita
};
