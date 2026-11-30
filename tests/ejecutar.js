// =====================================================================
// BD-CLINICA · Ejecutor de pruebas
// Archivo: tests/ejecutar.js
//
// Uso:  node tests/ejecutar.js unit api frontend
//
// Busca todos los archivos *.test.js de las carpetas indicadas y los ejecuta
// con el ejecutor de pruebas incluido en Node (node --test). Termina con código
// distinto de 0 si ALGUNA prueba falla, así que `npm test` falla de verdad.
// Se hace así (en lugar de pasar carpetas o comodines a `node --test`) porque
// el comportamiento de esas formas cambia entre versiones de Node y entre
// Windows y Linux.
// =====================================================================

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const carpetas = process.argv.slice(2);
if (carpetas.length === 0) {
  console.error('Indica al menos una carpeta de pruebas. Ejemplo: node tests/ejecutar.js unit api');
  process.exit(2);
}

const [mayor] = process.versions.node.split('.').map(Number);
if (mayor < 18) {
  console.error(`Estas pruebas necesitan Node 18 o superior (tienes ${process.versions.node}).`);
  process.exit(2);
}

function buscarPruebas(carpeta) {
  const ruta = path.join(__dirname, carpeta);
  if (!fs.existsSync(ruta)) return [];
  return fs.readdirSync(ruta)
    .filter((nombre) => nombre.endsWith('.test.js'))
    .sort()
    .map((nombre) => path.join(ruta, nombre));
}

/**
 * node:sqlite (base SQLite incluida en Node) se necesita solo para tests/sql.
 * Devuelve los indicadores de Node que hagan falta, o null si no está disponible.
 */
function indicadoresParaSqlite() {
  const funciona = (indicadores) => spawnSync(process.execPath, [...indicadores, '-e', "require('node:sqlite')"], { stdio: 'ignore' }).status === 0;
  if (funciona([])) return [];
  if (funciona(['--experimental-sqlite'])) return ['--experimental-sqlite'];
  return null;
}

let indicadores = [];
let carpetasAEjecutar = carpetas;
if (carpetas.includes('sql')) {
  const sqlite = indicadoresParaSqlite();
  if (sqlite === null) {
    console.log('\n⚠️  Se omiten las pruebas de tests/sql: necesitan node:sqlite (Node 22.5 o superior).');
    console.log('   Las demás pruebas (unit, api, frontend) no lo necesitan.\n');
    carpetasAEjecutar = carpetas.filter((c) => c !== 'sql');
  } else {
    indicadores = sqlite;
  }
}

const archivos = carpetasAEjecutar.flatMap(buscarPruebas);
if (archivos.length === 0) {
  // Solo ocurre si lo único pedido era un nivel que se omitió: no es un fallo
  process.exit(carpetasAEjecutar.length === 0 ? 0 : 2);
}

const resultado = spawnSync(process.execPath, [...indicadores, '--test', ...archivos], {
  stdio: 'inherit',
  env: { ...process.env, NODE_NO_WARNINGS: '1' } // el aviso "ExperimentalWarning" de node:sqlite no aporta nada aquí
});
process.exit(resultado.status === null ? 1 : resultado.status);
