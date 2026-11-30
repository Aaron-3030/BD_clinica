// =====================================================================
// BD-CLINICA · Capa de Enrutamiento
// Archivo: src/routes/cita.routes.js
// =====================================================================

const { Router } = require('express');
const citaController = require('../controllers/cita.controller');
const { wrapAsync } = require('../middlewares/error-handler');
const { validarParamId } = require('../middlewares/validators');

const router = Router();

router.get('/', wrapAsync(citaController.listarCitas));
router.get('/:id', validarParamId('id', 'ID de cita'), wrapAsync(citaController.obtenerCitaPorId));
router.post('/', wrapAsync(citaController.crearCita));
router.put('/:id', validarParamId('id', 'ID de cita'), wrapAsync(citaController.actualizarCita));
router.delete('/:id', validarParamId('id', 'ID de cita'), wrapAsync(citaController.eliminarCita));

module.exports = router;
