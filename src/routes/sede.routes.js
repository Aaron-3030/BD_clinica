// =====================================================================
// BD-CLINICA · Capa de Enrutamiento
// Archivo: src/routes/sede.routes.js
// =====================================================================

const { Router } = require('express');
const sedeController = require('../controllers/sede.controller');
const { wrapAsync } = require('../middlewares/error-handler');
const { validarParamId } = require('../middlewares/validators');

const router = Router();

router.get('/', wrapAsync(sedeController.listarSedes));
router.get('/:id', validarParamId('id', 'ID de sede'), wrapAsync(sedeController.obtenerSedePorId));

module.exports = router;
