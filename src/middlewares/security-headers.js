// =====================================================================
// BD-CLINICA · Capa de Middlewares
// Archivo: src/middlewares/security-headers.js
// Propósito: Aplicación de cabeceras de seguridad HTTP y protección anti-fingerprinting
// =====================================================================

/**
 * Middleware que inyecta cabeceras de seguridad HTTP estándar sin librerías externas.
 * Protege contra Clickjacking, MIME-Sniffing y ataques XSS elementales.
 */
function securityHeaders(req, res, next) {
  // 1. Evitar que la aplicación sea embebida en frames/iframes (Anti-Clickjacking)
  res.setHeader('X-Frame-Options', 'DENY');

  // 2. Forzar al navegador a respetar el Content-Type declarado (Anti-MIME Sniffing)
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // 3. Activar filtro de auditoría XSS en navegadores legados
  res.setHeader('X-XSS-Protection', '1; mode=block');

  // 4. Política de referencia estricta
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // 5. Restricción básica de permisos del navegador
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');

  next();
}

module.exports = securityHeaders;
