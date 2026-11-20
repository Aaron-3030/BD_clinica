// =====================================================================
// BD-CLINICA · Capa de Configuración
// Archivo: src/config/database.js
// Propósito: Conexión a PostgreSQL en Neon Cloud con pool y transacciones
// =====================================================================

require('dotenv').config();
const { Pool, types } = require('pg');

// ── 1. Parseo estricto de fechas (Evita desfases de zona horaria) ──
// 1082 = DATE, 1114 = TIMESTAMP sin zona horaria
types.setTypeParser(1082, valor => valor);
types.setTypeParser(1114, valor => valor);

// ── 2. Validación de variable de entorno ──
if (!process.env.DATABASE_URL) {
  console.error('⛔ [DATABASE] Error crítico: Falta la variable DATABASE_URL en el archivo .env');
  process.exit(1);
}

// ── 3. Configuración del Pool de Conexiones para Neon Cloud ──
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 20000, // Tolerancia para arranques en frío de Neon serverless
  max: 10,                        // Límite de conexiones simultáneas en pool
  idleTimeoutMillis: 30000,       // Tiempo para liberar conexiones inactivas
});

// Eventos de monitoreo del pool
pool.on('error', (err) => {
  console.error('⛔ [DATABASE] Error inesperado en el cliente inactivo del pool:', err.message);
});

// ── 4. Ejecución de transacciones ACID garantizadas (BEGIN/COMMIT/ROLLBACK) ──
/**
 * Ejecuta una función dentro de una transacción PostgreSQL aislada.
 * Si la función se resuelve con éxito, se emite COMMIT.
 * Si ocurre cualquier error, se emite ROLLBACK de forma automática.
 * 
 * @param {Function} callback - Función asíncrona que recibe el cliente de la transacción: async (client) => { ... }
 * @returns {Promise<any>} - Retorna el resultado del callback
 */
async function tx(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const resultado = await callback(client);
    await client.query('COMMIT');
    return resultado;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

// ── 5. Consulta directa usando el pool ──
function query(text, params) {
  return pool.query(text, params);
}

// ── 6. Cierre seguro del pool (Graceful shutdown) ──
async function closePool() {
  await pool.end();
  console.log('🔒 [DATABASE] Pool de conexiones a PostgreSQL cerrado.');
}

// ── 7. Comprobación inicial de conexión ──
async function testConnection() {
  try {
    const { rows } = await pool.query('SELECT current_database() AS bd, version() AS version');
    console.log(`✅ [DATABASE] Conectado exitosamente a PostgreSQL Cloud (${rows[0].bd})`);
    return true;
  } catch (error) {
    console.error('⛔ [DATABASE] No se pudo conectar a PostgreSQL en Neon:', error.message);
    return false;
  }
}

module.exports = {
  pool,
  query,
  tx,
  closePool,
  testConnection
};
