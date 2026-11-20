// =====================================================================
// BD-CLINICA · Servidor Principal (Punto de Entrada)
// Archivo: src/app.js
// Tecnologías: Node.js · Express.js · PostgreSQL (Neon Cloud)
// Arquitectura: Por Capas (Routes -> Controllers -> Services -> Repositories)
// =====================================================================

require('dotenv').config();
const path = require('path');
const express = require('express');

// Importaciones de infraestructura y middlewares
const { testConnection, closePool } = require('./config/database');
const securityHeaders = require('./middlewares/security-headers');
const { errorHandler, notFoundHandler } = require('./middlewares/error-handler');

// Enrutador central de la API
const apiRoutes = require('./routes');

const app = express();

// ── 1. Seguridad HTTP y Protección Anti-Fingerprinting ──
app.disable('x-powered-by');
app.use(securityHeaders);

// ── 2. Parseo de cuerpo JSON con límite de tamaño (Previene DoS) ──
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// ── 3. Archivos estáticos del Frontend (SPA) ──
app.use(express.static(path.join(__dirname, '..', 'public')));

// ── Endpoint de Monitoreo / Health Check ──
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString(), servicio: 'BD-CLINICA API' });
});

// ── 4. Registro de Rutas de la API REST ──
app.use('/api', apiRoutes);

// ── 5. Manejo de rutas API no encontradas (404) ──
app.use('/api', notFoundHandler);

// ── 6. Manejador Global Centralizado de Errores ──
app.use(errorHandler);

// ── 7. Inicialización del Servidor y Verificación de Neon Cloud ──
const PORT = process.env.PORT || 3000;

let server;

async function iniciarServidor() {
  console.log('⏳ Conectando con la base de datos en Neon Cloud...');
  const dbOk = await testConnection();

  server = app.listen(PORT, () => {
    console.log(`======================================================`);
    console.log(`🏥 SISTEMA BD-CLINICA ACTIVO`);
    console.log(`🌐 Servidor: http://localhost:${PORT}`);
    console.log(`📡 Base de datos: ${dbOk ? 'Neon PostgreSQL (Conectado)' : 'Desconectado'}`);
    console.log(`📁 Modo: Arquitectura por Capas`);
    console.log(`======================================================`);
  });
}

// ── 8. Apagado Controlado (Graceful Shutdown) ──
async function shutdown(signal) {
  console.log(`\n🛑 [SHUTDOWN] Señal ${signal} recibida. Cerrando recursos ordenadamente...`);
  if (server) {
    server.close(async () => {
      console.log('🌐 Servidor HTTP cerrado.');
      await closePool();
      console.log('✅ Cierre completo. Proceso finalizado.');
      process.exit(0);
    });
  } else {
    await closePool();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Iniciar automáticamente si se ejecuta como script principal
if (require.main === module) {
  iniciarServidor().catch(err => {
    console.error('⛔ Error fatal al iniciar el servidor:', err);
    process.exit(1);
  });
}

module.exports = app;
app.iniciarServidor = iniciarServidor;
