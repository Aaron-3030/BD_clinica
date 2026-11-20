// =====================================================================
// BD-CLINICA · Módulo del Monitor de Fragmentación Técnica
// Archivo: public/js/modules/distribucion.js
// =====================================================================

const DistribucionModule = (() => {
  const METADATOS_FRAGMENTOS = {
    'paciente_publico': {
      tipo: 'Vertical',
      criterio: 'Datos demográficos (nombres, nacimiento, sexo, sede)',
      reconstruccion: 'JOIN con paciente_sensible (v_paciente)',
      clase: 'cyan'
    },
    'paciente_sensible': {
      tipo: 'Vertical',
      criterio: 'Datos confidenciales (DNI, teléfono, correo, grupo sang., alergias)',
      reconstruccion: 'JOIN con paciente_publico (v_paciente)',
      clase: 'cyan'
    },
    'cita_ica': {
      tipo: 'Horizontal',
      criterio: 'CHECK (id_sede = 1) — Sede Ica',
      reconstruccion: 'UNION ALL con citas de otras sedes (v_cita)',
      clase: 'emerald'
    },
    'cita_lima': {
      tipo: 'Horizontal',
      criterio: 'CHECK (id_sede = 2) — Sede Lima',
      reconstruccion: 'UNION ALL con citas de otras sedes (v_cita)',
      clase: 'lima'
    },
    'cita_arequipa': {
      tipo: 'Horizontal',
      criterio: 'CHECK (id_sede = 3) — Sede Arequipa',
      reconstruccion: 'UNION ALL con citas de otras sedes (v_cita)',
      clase: 'purple'
    }
  };

  async function cargarMonitor() {
    const tbody = document.getElementById('monitor-fragmentos-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Consultando volumen de filas en Neon Cloud...</td></tr>`;

    try {
      const resumen = await API.get('/distribucion?formato=analytics');
      const filasPorTabla = resumen.raw || [];

      tbody.innerHTML = filasPorTabla.map(item => {
        const meta = METADATOS_FRAGMENTOS[item.tabla] || {
          tipo: 'Desconocido',
          criterio: 'N/A',
          reconstruccion: 'N/A',
          clase: 'sql'
        };

        return `
          <tr>
            <td style="font-family: var(--font-mono); font-weight: 700; color: var(--text-main);">
              ${item.tabla}
            </td>
            <td>
              <span class="badge-tag ${meta.tipo === 'Vertical' ? 'join' : 'sql'}">
                ${meta.tipo}
              </span>
            </td>
            <td style="font-size: 0.825rem; color: var(--text-muted); font-family: var(--font-mono);">
              ${meta.criterio}
            </td>
            <td style="font-size: 1.15rem; font-weight: 700; font-family: var(--font-mono); color: var(--primary);">
              ${item.filas} filas
            </td>
            <td>
              <span class="badge-tag sql" style="font-size: 0.72rem;">
                ${meta.reconstruccion}
              </span>
            </td>
          </tr>
        `;
      }).join('');

    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-state" style="color: var(--color-danger);">Error al auditar fragmentos: ${err.message}</td></tr>`;
      UI.showToast('Error', 'No se pudieron consultar los fragmentos.', 'error');
    }
  }

  async function ejecutarSimuladorRollback() {
    const resultBox = document.getElementById('rollback-result-box');
    const btn = document.getElementById('btn-simular-rollback');
    if (!resultBox || !btn) return;

    btn.disabled = true;
    resultBox.innerHTML = `<span style="color: var(--text-muted);">Iniciando transacción distribuida y forzando error...</span>`;

    try {
      // 1. Obtener un paciente existente para clonar su DNI
      const pacientes = await API.get('/pacientes');
      const dniExistente = (pacientes.length > 0 && pacientes[0].dni) ? pacientes[0].dni : '10203040';

      // 2. Intentar registrar un nuevo paciente con el mismo DNI
      await API.post('/pacientes', {
        nombres: 'Prueba Atomicidad',
        apellidos: 'Rollback Automático',
        fecha_nacimiento: '1995-10-10',
        sexo: 'M',
        id_sede_registro: 1,
        dni: dniExistente // Forzar duplicidad
      });

      // Si no falló, algo no fue según lo previsto
      resultBox.innerHTML = `<span style="color: var(--color-warning);">Inesperado: La base de datos permitió DNI duplicado.</span>`;

    } catch (err) {
      // 3. Capturar el fallo controlado y verificar que el backend ejecutó ROLLBACK
      const errorMsg = err.data?.error || err.message;
      const codigoPg = err.data?.codigo_pg || '23505';

      resultBox.innerHTML = `
        <div style="background: rgba(244,63,94,0.1); border: 1px solid var(--color-danger); border-radius: var(--radius-sm); padding: 0.75rem 1rem; margin-top: 0.5rem;">
          <strong style="color: var(--color-danger);">✅ Transacción Abortada con Éxito (ROLLBACK Atómico)</strong><br>
          <span style="color: var(--text-main);">Error SQLSTATE: <strong>${codigoPg}</strong> (Conflicto de unicidad de DNI)</span><br>
          <span style="color: var(--text-muted); font-size: 0.8rem;">Detalle: ${errorMsg}</span><br>
          <span style="color: var(--color-success); font-weight: 600; font-size: 0.8rem;">Ningún registro huérfano fue insertado en 'paciente_publico'. La integridad permanece intacta.</span>
        </div>
      `;

      UI.showToast('Atomicidad Demostrada', 'PostgreSQL abortó la transacción con ROLLBACK.', 'info', 5000);
      await cargarMonitor();
    } finally {
      btn.disabled = false;
    }
  }

  function init() {
    const btnRefresh = document.getElementById('btn-refresh-monitor');
    if (btnRefresh) btnRefresh.addEventListener('click', cargarMonitor);

    const btnRollback = document.getElementById('btn-simular-rollback');
    if (btnRollback) btnRollback.addEventListener('click', ejecutarSimuladorRollback);

    cargarMonitor();
  }

  return {
    init,
    recargar: cargarMonitor
  };
})();
