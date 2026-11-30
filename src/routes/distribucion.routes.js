// =====================================================================
// BD-CLINICA · Capa de Enrutamiento
// Archivo: src/routes/distribucion.routes.js
// =====================================================================

const { Router } = require('express');
const distController = require('../controllers/distribucion.controller');
const { wrapAsync } = require('../middlewares/error-handler');

const router = Router();

router.get('/', wrapAsync(distController.obtenerDistribucion));
router.get('/verificacion', wrapAsync(distController.obtenerVerificacion));

module.exports = router;
