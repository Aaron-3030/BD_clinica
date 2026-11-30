// =====================================================================
// BD-CLINICA · Módulo del Monitor de Fragmentación Técnica
// Archivo: public/js/modules/distribucion.js
//
// Todo lo que este módulo afirma se comprueba con datos reales del servidor:
//   · La verificación en vivo consulta /api/distribucion/verificacion.
//   · El simulador de rollback cuenta los pacientes antes y después del intento
//     y busca el registro de prueba. Solo declara éxito si lo comprobó; si algo
//     falla por otro motivo (red, servidor caído...), lo informa tal cual.
// =====================================================================

const DistribucionModule = (() => {
  const METADATOS_FRAGMENTOS = {
    'paciente_publico': {
      tipo: 'Vertical',
      criterio: 'Datos demográficos (nombres, nacimiento, sexo, sede)',
      reconstruccion: 'JOIN con paciente_sensible (v_paciente)'
    },
    'paciente_sensible': {
      tipo: 'Vertical',
      criterio: 'Datos confidenciales (DNI, teléfono, correo, grupo sang., alergias)',
      reconstruccion: 'JOIN con paciente_publico (v_paciente)'
    },
    'cita_ica': {
      tipo: 'Horizontal',
      criterio: 'CHECK (id_sede = 1) — Sede Ica',
      reconstruccion: 'UNION ALL con citas de otras sedes (v_cita)'
    },
    'cita_lima': {
      tipo: 'Horizontal',
      criterio: 'CHECK (id_sede = 2) — Sede Lima',
      reconstruccion: 'UNION ALL con citas de otras sedes (v_cita)'
    },
    'cita_arequipa': {
      tipo: 'Horizontal',
      criterio: 'CHECK (id_sede = 3) — Sede Arequipa',
      reconstruccion: 'UNION ALL con citas de otras sedes (v_cita)'
    }
  };

  // Datos del paciente de prueba del simulador (con estos nombres se busca el registro huérfano)
  const NOMBRES_PRUEBA = 'Prueba Atomicidad';
  const APELLIDOS_PRUEBA = 'Rollback Automático';

  // ── Monitor de filas por fragmento ──

  async function cargarMonitor() {
    const tbody = document.getElementById('monitor-fragmentos-body');
    if (!tbody) return;

    UI.render(tbody, UI.html`<tr><td colspan="5" class="empty-state">Consultando volumen de filas en Neon Cloud...</td></tr>`);

    try {
      const resumen = await API.get('/distribucion?formato=analytics');
      const filasPorTabla = resumen.raw || [];

      UI.render(tbody, UI.html`${filasPorTabla.map((item) => {
        const meta = METADATOS_FRAGMENTOS[item.tabla] || { tipo: 'Desconocido', criterio: 'N/A', reconstruccion: 'N/A' };
        return UI.html`
          <tr>
            <td class="col-tabla">${item.tabla}</td>
            <td><span class="badge-tag ${meta.tipo === 'Vertical' ? 'join' : 'sql'}">${meta.tipo}</span></td>
            <td class="col-criterio">${meta.criterio}</td>
            <td class="col-filas">${item.filas} filas</td>
            <td><span class="badge-tag sql pequena">${meta.reconstruccion}</span></td>
          </tr>`;
      })}`);
    } catch (err) {
      UI.render(tbody, UI.html`<tr><td colspan="5" class="empty-state con-error">Error al auditar fragmentos: ${err.message}</td></tr>`);
      UI.showToast('Error', 'No se pudieron consultar los fragmentos.', 'error');
    }
  }

  // ── Verificación de integridad en vivo ──

  const chequeo = (correcto, texto) => UI.html`
    <div class="chequeo ${correcto ? 'ok' : 'mal'}">
      <span class="icono" aria-hidden="true">${correcto ? '✓' : '✗'}</span>
      <span>${texto}</span>
    </div>`;

  function dibujarVerificacion(v) {
    const h = v.horizontal;
    const vt = v.vertical;
    const hora = new Date(v.generado_en).toLocaleTimeString('es-PE');

    return UI.html`
      <div class="resultado ${v.consistente ? 'ok' : 'error'}">
        <span class="resultado-titulo">${v.consistente ? '✅ La fragmentación es consistente' : '❌ Se detectaron inconsistencias en la fragmentación'}</span>
        Verificado a las ${hora} con los datos actuales de Neon.
      </div>
      <div class="verificacion-grid">
        <div class="verificacion-bloque">
          <h3>Fragmentación horizontal (citas)</h3>
          ${h.fragmentos.map((f) => chequeo(f.fuera_de_criterio === 0,
            f.fuera_de_criterio === 0
              ? `${f.tabla}: ${f.filas} filas, todas con id_sede = ${f.id_sede}`
              : `${f.tabla}: ${f.fuera_de_criterio} de ${f.filas} filas NO cumplen id_sede = ${f.id_sede}`))}
          ${chequeo(h.completo, `Completitud: la suma de los fragmentos (${h.suma_fragmentos}) ${h.completo ? 'coincide con' : 'NO coincide con'} las filas de v_cita (${h.total_vista})`)}
          ${chequeo(h.ids_duplicados === 0, h.ids_duplicados === 0
            ? 'Disyunción: ningún id_cita aparece en dos fragmentos'
            : `Disyunción: ${h.ids_duplicados} id_cita aparecen en más de un fragmento`)}
        </div>
        <div class="verificacion-bloque">
          <h3>Fragmentación vertical (pacientes)</h3>
          ${chequeo(vt.publicos_sin_sensible === 0, `Pacientes públicos sin registro sensible: ${vt.publicos_sin_sensible}`)}
          ${chequeo(vt.sensibles_sin_publico === 0, `Registros sensibles sin paciente público: ${vt.sensibles_sin_publico}`)}
          ${chequeo(vt.reconstruidos === vt.publico, `Reconstrucción (v_paciente): ${vt.reconstruidos} de ${vt.publico} pacientes`)}
          ${chequeo(vt.publico === vt.sensible, `Filas: ${vt.publico} públicas y ${vt.sensible} sensibles`)}
        </div>
      </div>`;
  }

  async function verificarFragmentacion() {
    const contenedor = document.getElementById('verificacion-resultado');
    if (!contenedor) return;
    try {
      UI.render(contenedor, dibujarVerificacion(await API.get('/distribucion/verificacion')));
    } catch (err) {
      UI.render(contenedor, UI.html`
        <div class="resultado error">
          <span class="resultado-titulo">No se pudo verificar la fragmentación</span>
          ${err.message}
        </div>`);
    }
  }

  // ── Simulador de transacción con rollback ──

  function mostrarResultado(caja, tipo, titulo, cuerpo) {
    UI.render(caja, UI.html`<div class="resultado ${tipo}"><span class="resultado-titulo">${titulo}</span>${cuerpo}</div>`);
  }

  async function ejecutarSimuladorRollback() {
    const caja = document.getElementById('rollback-result-box');
    const btn = document.getElementById('btn-simular-rollback');
    if (!caja || !btn || btn.disabled) return;

    btn.disabled = true;
    mostrarResultado(caja, 'aviso', 'Ejecutando la prueba...', 'Consultando el estado inicial de los fragmentos.');

    try {
      // 1. Estado inicial (el fragmento público basta para contar: no se descargan datos confidenciales)
      const antes = await API.get(API.url('/pacientes', { vista: 'publica' }));
      if (antes.length === 0) {
        mostrarResultado(caja, 'aviso', 'No hay pacientes para duplicar', 'Registra al menos un paciente y vuelve a ejecutar la prueba.');
        return;
      }

      // 2. El DNI duplicado se toma de UN solo paciente existente
      const original = await API.get(API.url(`/pacientes/${antes[0].id_paciente}`, { vista: 'completa' }));

      // 3. Intento de registrar a otra persona con ese mismo DNI
      let creado = null;
      let fallo = null;
      try {
        creado = await API.post('/pacientes', {
          nombres: NOMBRES_PRUEBA,
          apellidos: APELLIDOS_PRUEBA,
          fecha_nacimiento: '1995-10-10',
          sexo: 'M',
          id_sede_registro: original.id_sede_registro,
          dni: original.dni
        });
      } catch (err) {
        fallo = err;
      }

      // 4a. La base de datos aceptó el duplicado: es lo contrario de lo esperado. Se limpia lo creado.
      if (creado) {
        let limpieza = 'No se pudo eliminar el registro de prueba: elimínalo manualmente.';
        try {
          await API.delete(`/pacientes/${creado.id_paciente}`);
          limpieza = 'El registro de prueba fue eliminado.';
        } catch (err) { /* se informa abajo */ }
        mostrarResultado(caja, 'error', 'Resultado inesperado: la base de datos aceptó un DNI duplicado',
          UI.html`Debería existir una restricción de unicidad sobre el DNI. ${limpieza}`);
        UI.showToast('Resultado inesperado', 'La base de datos aceptó un DNI duplicado.', 'error', 6000);
        await cargarMonitor();
        return;
      }

      // 4b. Falló por un motivo distinto al esperado (red, servidor, validación...): no se afirma nada del rollback
      const esperado = fallo.status === 409 && fallo.data && fallo.data.codigo_pg === '23505';
      if (!esperado) {
        const situacion = fallo.status === 0 ? 'No hubo comunicación con el servidor' : `El servidor respondió HTTP ${fallo.status}`;
        mostrarResultado(caja, 'error', 'La prueba no pudo completarse',
          UI.html`${situacion}: ${fallo.message}<span class="nota">Como el error no fue el conflicto de DNI esperado, esta ejecución no demuestra el rollback.</span>`);
        UI.showToast('Prueba no concluyente', fallo.message, 'error', 6000);
        return;
      }

      // 5. El conflicto ocurrió: se comprueba con datos reales que no quedó nada a medias
      const despues = await API.get(API.url('/pacientes', { vista: 'publica' }));
      const huerfanos = despues.filter((p) => p.nombres === NOMBRES_PRUEBA && p.apellidos === APELLIDOS_PRUEBA).length;
      const sinCambios = despues.length === antes.length;

      const evidencia = UI.html`
        <ul>
          <li>Error devuelto por PostgreSQL: SQLSTATE <code>${fallo.data.codigo_pg}</code>${fallo.data.restriccion ? UI.html` (restricción <code>${fallo.data.restriccion}</code>)` : ''}</li>
          <li>Filas en <code>paciente_publico</code> antes: <strong>${antes.length}</strong> · después: <strong>${despues.length}</strong></li>
          <li>Registros con el nombre de la prueba tras el intento: <strong>${huerfanos}</strong></li>
          <li>Mensaje del servidor: ${fallo.message}</li>
        </ul>`;

      if (huerfanos === 0 && sinCambios) {
        mostrarResultado(caja, 'ok', '✅ Atomicidad comprobada: la transacción se revirtió (ROLLBACK)',
          UI.html`El INSERT en <code>paciente_publico</code> se ejecutó, el INSERT en <code>paciente_sensible</code> falló por el DNI duplicado y PostgreSQL deshizo ambos.${evidencia}<span class="nota">El siguiente id de paciente puede saltar un número: las secuencias no se revierten con un ROLLBACK (comportamiento normal de PostgreSQL).</span>`);
        UI.showToast('Atomicidad Demostrada', 'Comprobado con datos reales: no quedó ningún registro a medias.', 'success', 5000);
      } else if (huerfanos === 0) {
        mostrarResultado(caja, 'aviso', 'Sin registros huérfanos, pero el conteo cambió durante la prueba',
          UI.html`No hay ningún paciente con el nombre de la prueba, así que el rollback funcionó; la diferencia de filas se debe a otra operación realizada al mismo tiempo.${evidencia}`);
        UI.showToast('Atomicidad comprobada', 'Sin registros huérfanos (el conteo cambió por otra operación).', 'info', 5000);
      } else {
        mostrarResultado(caja, 'error', '❌ La verificación falló: quedó un registro a medias',
          UI.html`Existe un paciente de prueba en <code>paciente_publico</code> aunque la transacción debía revertirse.${evidencia}`);
        UI.showToast('Verificación fallida', 'Quedó un registro huérfano tras el intento.', 'error', 6000);
      }

      await Promise.all([cargarMonitor(), verificarFragmentacion()]);
    } catch (err) {
      mostrarResultado(caja, 'error', 'La prueba no pudo completarse', err.message);
      UI.showToast('Error', err.message, 'error', 6000);
    } finally {
      btn.disabled = false;
    }
  }

  // ── Inicio ──

  function recargar() {
    return Promise.all([cargarMonitor(), verificarFragmentacion()]);
  }

  function init() {
    const btnRefresh = document.getElementById('btn-refresh-monitor');
    if (btnRefresh) btnRefresh.addEventListener('click', recargar);

    const btnVerificar = document.getElementById('btn-verificar-fragmentacion');
    if (btnVerificar) btnVerificar.addEventListener('click', verificarFragmentacion);

    const btnRollback = document.getElementById('btn-simular-rollback');
    if (btnRollback) btnRollback.addEventListener('click', ejecutarSimuladorRollback);

    recargar();
  }

  return {
    init,
    recargar
  };
})();
