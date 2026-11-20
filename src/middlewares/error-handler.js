// =====================================================================
// BD-CLINICA · Capa de Middlewares
// Archivo: src/middlewares/error-handler.js
// Propósito: Manejador centralizado de excepciones y mapeo de errores PostgreSQL
// =====================================================================

// Diccionario de códigos de error de PostgreSQL según estándar SQLSTATE
const ERRORES_PG = {
  // Clave duplicada: DNI duplicado o médico con cita a la misma hora
  '23505': 'Conflicto de unicidad: El DNI ingresado ya pertenece a otro paciente o el médico ya cuenta con una cita activa en ese mismo horario.',
  
  // Violación de clave foránea: paciente con citas o médico que no pertenece a la sede
  '23503': 'Operación no permitida por integridad referencial: Existen registros asociados (por ejemplo, el paciente tiene citas registradas o el médico asignado no pertenece a la sede indicada).',
  
  // Violación de restricción CHECK (criterio de fragmentación horizontal o validaciones de dominio)
  '23514': 'Violación de restricción: Los datos no cumplen con el criterio de fragmentación asignado o las reglas del sistema.',
  
  // Campo obligatorio nulo
  '23502': 'Falta un valor obligatorio requerido por la base de datos.',
  
  // Formato inválido de tipo de dato
  '22P02': 'Sintaxis o formato de dato inválido en la consulta.',
  
  // Fecha u hora inválida
  '22007': 'El formato de fecha u hora proporcionado no es válido para PostgreSQL.',
  
  // Error de conexión / timeout
  '57P01': 'El servidor de base de datos finalizó la conexión abruptamente.',
  '08006': 'Fallo en la conexión hacia la base de datos remota.'
};

/**
 * Middleware central de captura y formateo de errores para Express.
 */
function errorHandler(err, req, res, next) {
  const codigoPg = err.code;
  const mensajePg = ERRORES_PG[codigoPg];

  // Log detallado en la consola del servidor
  console.error(`[ERROR] [${req.method} ${req.url}] Código: ${codigoPg || 'APP_ERR'} - Mensaje: ${err.message}`);

  // 1. Error mapeado de PostgreSQL
  if (mensajePg) {
    return res.status(409).json({
      success: false,
      status: 'fail',
      tipo: 'DatabaseConstraintError',
      codigo_pg: codigoPg,
      error: mensajePg
    });
  }

  // 2. Error operacional con código HTTP explícito (ej: 400 Bad Request, 404 Not Found)
  if (err.status) {
    return res.status(err.status).json({
      success: false,
      status: err.status >= 500 ? 'error' : 'fail',
      error: err.message
    });
  }

  // 3. Error interno del servidor no controlado (500)
  return res.status(500).json({
    success: false,
    status: 'error',
    error: 'Error interno en el servidor. Revisa los registros de la consola.'
  });
}

/**
 * Wrapper para controladores asíncronos que captura excepciones y las delega a next(err).
 * Evita el uso repetitivo de try/catch en cada controlador.
 */
function wrapAsync(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Middleware para rutas no encontradas (404)
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    status: 'fail',
    error: `La ruta solicitada [${req.method} ${req.originalUrl}] no existe en la API.`
  });
}

module.exports = {
  errorHandler,
  wrapAsync,
  notFoundHandler
};
