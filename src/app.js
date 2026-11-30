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
const { query, testConnection, closePool } = require('./config/database');
const securityHeaders = require('./middlewares/security-headers');
const { errorHandler, notFoundHandler } = require('./middlewares/error-handler');
const { asegurarSedes, precargarSedes } = require('./middlewares/sedes-cache');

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
// Comprueba que el servidor responde Y que la base de datos en la nube contesta
// (SELECT 1 con un máximo de 3 segundos). Si Neon no responde devuelve 503.
function conTiempoMaximo(promesa, ms) {
  let temporizador;
  const limite = new Promise((_, reject) => {
    temporizador = setTimeout(() => reject(new Error('tiempo agotado')), ms);
  });
  return Promise.race([promesa, limite]).finally(() => clearTimeout(temporizador));
}

app.get('/health', async (req, res) => {
  const inicio = Date.now();
  let baseDeDatos = 'conectada';
  try {
    await conTiempoMaximo(query('SELECT 1'), 3000);
  } catch (error) {
    baseDeDatos = 'sin conexión';
  }

  res.set('Cache-Control', 'no-store');
  res.status(baseDeDatos === 'conectada' ? 200 : 503).json({
    status: baseDeDatos === 'conectada' ? 'OK' : 'DEGRADADO',
    base_de_datos: baseDeDatos,
    latencia_bd_ms: Date.now() - inicio,
    timestamp: new Date().toISOString(),
    servicio: 'BD-CLINICA API'
  });
});

// ── 4. Registro de Rutas de la API REST ──
// Antes de las rutas de escritura (POST/PUT/PATCH) se asegura que el catálogo de
// sedes esté cargado desde la BD; los validadores lo consultan para validar la sede.
app.use('/api', asegurarSedes);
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
  if (dbOk) await precargarSedes();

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
