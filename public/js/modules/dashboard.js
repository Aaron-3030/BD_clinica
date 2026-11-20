// =====================================================================
// BD-CLINICA · Módulo del Dashboard General
// Archivo: public/js/modules/dashboard.js
// =====================================================================

const DashboardModule = (() => {
  async function cargarMetricas() {
    try {
      // Consultas paralelas a la API
      const [distribucion, medicos, citas] = await Promise.all([
        API.get('/distribucion?formato=analytics'),
        API.get('/medicos'),
        API.get('/citas')
      ]);

      // 1. Renderizar KPIs
      const totalPacientes = distribucion?.totales?.pacientes ?? 0;
      const totalCitas = distribucion?.totales?.citas ?? 0;
      const totalMedicos = Array.isArray(medicos) ? medicos.length : 0;
      const paridadOk = distribucion?.totales?.paridad_vertical_exacta;

      document.getElementById('kpi-pacientes').textContent = totalPacientes;
      document.getElementById('kpi-citas').textContent = totalCitas;
      document.getElementById('kpi-medicos').textContent = totalMedicos;
      document.getElementById('kpi-paridad').textContent = paridadOk ? '100% OK' : 'Desfase';

      // 2. Renderizar Barras de Fragmentación Horizontal
      const ica = distribucion?.citas_por_sede?.ica || { filas: 0, porcentaje: 0 };
      const lima = distribucion?.citas_por_sede?.lima || { filas: 0, porcentaje: 0 };
      const arequipa = distribucion?.citas_por_sede?.arequipa || { filas: 0, porcentaje: 0 };

      // Ica
      document.getElementById('dash-ica-bar').style.width = `${ica.porcentaje}%`;
      document.getElementById('dash-ica-meta').textContent = `${ica.filas} citas (${ica.porcentaje}%)`;

      // Lima
      document.getElementById('dash-lima-bar').style.width = `${lima.porcentaje}%`;
      document.getElementById('dash-lima-meta').textContent = `${lima.filas} citas (${lima.porcentaje}%)`;

      // Arequipa
      document.getElementById('dash-arequipa-bar').style.width = `${arequipa.porcentaje}%`;
      document.getElementById('dash-arequipa-meta').textContent = `${arequipa.filas} citas (${arequipa.porcentaje}%)`;

      // 3. Renderizar Citas Recientes (Últimas 5)
      renderizarCitasRecientes(citas);

    } catch (err) {
      console.error('Error al cargar dashboard:', err);
      UI.showToast('Error de Carga', 'No se pudieron sincronizar las métricas con Neon.', 'error');
    }
  }

  function renderizarCitasRecientes(citas) {
    const tbody = document.getElementById('dash-recent-citas-body');
    if (!tbody) return;

    if (!Array.isArray(citas) || citas.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No hay citas registradas en los fragmentos.</td></tr>`;
      return;
    }

    // Tomar las 6 citas más recientes
    const recientes = citas.slice(0, 6);

    tbody.innerHTML = recientes.map(c => `
      <tr>
        <td style="font-family: var(--font-mono); color: var(--primary);">#${c.id_cita}</td>
        <td><strong>${c.paciente_nombres || ('Paciente #' + c.id_paciente)}</strong></td>
        <td>${c.medico_nombres || ('Dr. #' + c.id_medico)}</td>
        <td>${UI.getSedeBadge(c.id_sede, c.sede_nombre)}</td>
        <td>${UI.formatDateTime(c.fecha_hora)}</td>
        <td>${UI.getEstadoBadge(c.estado)}</td>
      </tr>
    `).join('');
  }

  return {
    init: cargarMetricas,
    recargar: cargarMetricas
  };
})();
