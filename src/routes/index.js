// =====================================================================
// BD-CLINICA · Capa de Enrutamiento Central
// Archivo: src/routes/index.js
// Propósito: Ensamblador de todas las rutas REST de la aplicación
// =====================================================================

const { Router } = require('express');
const sedeRoutes = require('./sede.routes');
const medicoRoutes = require('./medico.routes');
const pacienteRoutes = require('./paciente.routes');
const citaRoutes = require('./cita.routes');
const distribucionRoutes = require('./distribucion.routes');

const router = Router();

// Mapeo de sub-recursos REST
router.use('/sedes', sedeRoutes);
router.use('/medicos', medicoRoutes);
router.use('/pacientes', pacienteRoutes);
router.use('/citas', citaRoutes);
router.use('/distribucion', distribucionRoutes);

module.exports = router;
