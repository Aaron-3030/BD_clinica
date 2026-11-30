// test_part5_end_to_end.js - Pruebas End-to-End completas del Backend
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

async function runEndToEndTests() {
  console.log('🚀 Iniciando Pruebas End-to-End del Backend (CRUD, Transacciones y Fragmentación)...');
  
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

  let nuevoPacienteId = null;
  let nuevaCitaId = null;
  const dniUnico = '99' + Math.floor(100000 + Math.random() * 900000); // 8 dígitos únicos

  try {
    // 1. REGISTRAR PACIENTE (Transacción distribuida vertical: público + sensible)
    console.log(`\n--- 1. Transacción Vertical: Registro de Paciente (DNI: ${dniUnico}) ---`);
    const resCrearP = await request(server, '/api/pacientes', 'POST', {
      nombres: 'Test Backend',
      apellidos: 'Prueba Backend',
      fecha_nacimiento: '1990-01-01',
      sexo: 'M',
      id_sede_registro: 1, // Ica
      dni: dniUnico,
      telefono: '987654321',
      correo: 'test.e2e@clinica.pe',
      direccion: 'Av. Las Gardenias 123',
      grupo_sanguineo: 'O+',
      alergias: 'Ninguna'
    });
    assert(resCrearP.status === 201 && resCrearP.body.id_paciente > 0, `Paciente creado con éxito (ID: ${resCrearP.body?.id_paciente})`);
    nuevoPacienteId = resCrearP.body.id_paciente;

    // 2. OBTENER PACIENTE RECONSTRUIDO (JOIN vertical de verificación)
    console.log(`\n--- 2. Reconstrucción Vertical: Lectura de Paciente ---`);
    const resLeerP = await request(server, `/api/pacientes/${nuevoPacienteId}?vista=completa`);
    assert(
      resLeerP.status === 200 &&
      resLeerP.body.dni === dniUnico &&
      resLeerP.body.nombres === 'Test Backend' &&
      resLeerP.body.grupo_sanguineo === 'O+',
      'Paciente reconstruido íntegramente combinando paciente_publico y paciente_sensible'
    );

    // 3. ACTUALIZAR PACIENTE (Actualización en ambos fragmentos)
    console.log(`\n--- 3. Actualización Vertical: Modificar Paciente ---`);
    const resActP = await request(server, `/api/pacientes/${nuevoPacienteId}`, 'PUT', {
      nombres: 'Test Backend Actualizado',
      telefono: '911222333',
      alergias: 'Penicilina'
    });
    assert(resActP.status === 200, 'Paciente actualizado en ambos fragmentos');

    // 4. REGISTRAR CITA EN FRAGMENTO HORIZONTAL (Ica: cita_ica)
    console.log(`\n--- 4. Fragmentación Horizontal: Enrutamiento Dinámico de Cita ---`);
    const resCrearC = await request(server, '/api/citas', 'POST', {
      id_paciente: nuevoPacienteId,
      id_medico: 1, // Dr. en Ica (sede 1)
      id_sede: 1,   // Enrutado a cita_ica
      fecha_hora: '2026-12-01 09:30:00',
      motivo: 'Evaluación general inicial'
    });
    assert(resCrearC.status === 201 && resCrearC.body.id_cita > 0 && resCrearC.body.fragmento === 'cita_ica', `Cita enrutada e insertada en fragmento horizontal 'cita_ica' (ID: ${resCrearC.body?.id_cita})`);
    nuevaCitaId = resCrearC.body.id_cita;

    // 5. ACTUALIZAR CITA
    console.log(`\n--- 5. Modificación en Fragmento Horizontal ---`);
    const resActC = await request(server, `/api/citas/${nuevaCitaId}`, 'PUT', {
      estado: 'ATENDIDA',
      motivo: 'Evaluación completada con éxito'
    });
    assert(resActC.status === 200, 'Estado de cita actualizado en fragmento horizontal a ATENDIDA');

    // 6. VERIFICAR INTEGRIDAD HORIZONTAL (Inconsistencia médico-sede rechazada)
    console.log(`\n--- 6. Protección de Consistencia Horizontal ---`);
    const resInconsistente = await request(server, '/api/citas', 'POST', {
      id_paciente: nuevoPacienteId,
      id_medico: 1, // Médico de Ica (sede 1)
      id_sede: 2,   // Sede Lima (inconsistencia)
      fecha_hora: '2026-12-02 11:00:00',
      motivo: 'Inconsistente'
    });
    assert(resInconsistente.status === 400 && resInconsistente.body.error.includes('Inconsistencia'), 'Rechazo automático de cita si el médico no pertenece a la sede solicitada');

    // 7. VERIFICAR ATOMICIDAD Y ROLLBACK ANTE DNI DUPLICADO
    console.log(`\n--- 7. Atomicidad y Rollback de Transacciones ---`);
    const resDuplicado = await request(server, '/api/pacientes', 'POST', {
      nombres: 'Intruso',
      apellidos: 'Duplicado',
      fecha_nacimiento: '1985-06-20',
      sexo: 'F',
      id_sede_registro: 2,
      dni: dniUnico // Ya existe en la BD
    });
    assert(resDuplicado.status === 409 && resDuplicado.body.error.includes('Conflicto de unicidad'), 'DNI duplicado genera error 409 y ejecuta ROLLBACK');

    // 8. ELIMINACIÓN DE CITA Y PACIENTE (Limpieza)
    console.log(`\n--- 8. Eliminación y Limpieza de Registros de Prueba ---`);
    const resDelC = await request(server, `/api/citas/${nuevaCitaId}`, 'DELETE');
    assert(resDelC.status === 200, 'Cita de prueba eliminada de su fragmento');

    const resDelP = await request(server, `/api/pacientes/${nuevoPacienteId}`, 'DELETE');
    assert(resDelP.status === 200, 'Paciente de prueba eliminado de ambos fragmentos');

    console.log(`\n========================================`);
    console.log(`RESULTADO FINAL E2E: ${passed}/${total} pruebas superadas.`);
    console.log(`========================================`);

  } finally {
    server.close();
    await closePool();
  }
}

runEndToEndTests().catch(err => {
  console.error('Error fatal durante la prueba E2E:', err);
  process.exit(1);
});
