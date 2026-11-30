// test_part4_integration.js - Test de integración para Controladores, Rutas y Servidor Express
const http = require('http');
const app = require('./src/app');
const { closePool } = require('./src/config/database');

function request(server, path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const address = server.address();
    const options = {
      hostname: '127.0.0.1',
      port: address.port,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch (e) {
          json = data;
        }
        resolve({ status: res.statusCode, headers: res.headers, body: json });
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Iniciando Pruebas de Integración - Parte 4 (API REST)...');
  
  // Iniciar servidor en puerto efímero (0)
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  console.log(`📡 Servidor de pruebas Express levantado en http://127.0.0.1:${port}`);

  let passed = 0;
  let total = 0;

  function assert(condition, message) {
    total++;
    if (condition) {
      console.log(`  ✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL] ${message}`);
    }
  }

  try {
    // 1. Health check
    const r1 = await request(server, '/health');
    assert(r1.status === 200 && r1.body.status === 'OK', 'GET /health responde 200 OK');

    // 2. Sedes
    const r2 = await request(server, '/api/sedes');
    assert(r2.status === 200 && Array.isArray(r2.body) && r2.body.length === 3, `GET /api/sedes retorna 3 sedes (obtenidas: ${r2.body?.length})`);

    // 3. Médicos generales y por sede
    const r3 = await request(server, '/api/medicos');
    assert(r3.status === 200 && Array.isArray(r3.body) && r3.body.length >= 9, `GET /api/medicos retorna médicos (obtenidos: ${r3.body?.length})`);

    const r4 = await request(server, '/api/medicos?sede=1');
    assert(r4.status === 200 && Array.isArray(r4.body) && r4.body.length > 0 && r4.body.every(m => m.id_sede === 1), 'GET /api/medicos?sede=1 retorna solo médicos de sede 1 (Ica)');

    // 4. Pacientes (Reconstruidos vs Públicos)
    const r5 = await request(server, '/api/pacientes?vista=completa');
    assert(r5.status === 200 && Array.isArray(r5.body) && r5.body[0].dni !== undefined, 'GET /api/pacientes?vista=completa retorna pacientes reconstruidos con DNI (JOIN vertical)');

    const r6 = await request(server, '/api/pacientes?tipo=publico');
    assert(r6.status === 200 && Array.isArray(r6.body) && r6.body[0].dni === undefined, 'GET /api/pacientes?tipo=publico omite datos sensibles (DNI)');

    // 5. Citas (Unificadas vs Filtradas por Sede)
    const r7 = await request(server, '/api/citas');
    assert(r7.status === 200 && Array.isArray(r7.body) && r7.body.length > 0, `GET /api/citas retorna citas unificadas (UNION ALL horizontal, total: ${r7.body?.length})`);

    const r8 = await request(server, '/api/citas?id_sede=2');
    assert(r8.status === 200 && Array.isArray(r8.body) && r8.body.every(c => c.id_sede === 2), 'GET /api/citas?id_sede=2 retorna solo citas de Lima');

    // 6. Distribución de Fragmentos
    const r9 = await request(server, '/api/distribucion?formato=analytics');
    assert(r9.status === 200 && r9.body.totales.citas >= 0 && r9.body.totales.paridad_vertical_exacta === true, 'GET /api/distribucion?formato=analytics retorna métricas y valida paridad vertical');

    // 7. Validaciones: DNI inválido (debe tener exactamente 8 dígitos)
    const r10 = await request(server, '/api/pacientes', 'POST', {
      nombres: 'Prueba',
      apellidos: 'Invalido',
      fecha_nacimiento: '1995-05-15',
      sexo: 'M',
      id_sede_registro: 1,
      dni: '123' // Inválido (< 8 dígitos)
    });
    assert(r10.status === 400 && r10.body.success === false && r10.body.error.includes('8 dígitos'), `POST /api/pacientes rechaza DNI inválido con 400 Bad Request (${r10.body.error})`);

    // 8. Validaciones: Cita con sede inválida
    const r11 = await request(server, '/api/citas', 'POST', {
      id_paciente: 1,
      id_medico: 1,
      id_sede: 99, // Inválido (solo 1, 2, 3)
      fecha_hora: '2026-11-20 10:00:00',
      motivo: 'Control'
    });
    assert(r11.status === 400 && r11.body.success === false && r11.body.error.includes('sede'), `POST /api/citas rechaza sede inválida con 400 Bad Request (${r11.body.error})`);

    // 9. Error Handler: Ruta inexistente (404)
    const r12 = await request(server, '/api/no-existe');
    assert(r12.status === 404 && r12.body.success === false, 'GET /api/no-existe responde 404 Not Found con formato estandarizado');

    console.log(`\n========================================`);
    console.log(`RESULTADO FINAL: ${passed}/${total} pruebas superadas.`);
    console.log(`========================================`);

  } finally {
    server.close();
    await closePool();
  }
}

runTests().catch(err => {
  console.error('Error fatal durante la prueba:', err);
  process.exit(1);
});
