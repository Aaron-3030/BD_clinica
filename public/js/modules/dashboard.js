// =====================================================================
// BD-CLINICA · Módulo del Dashboard General
// Archivo: public/js/modules/dashboard.js
// =====================================================================

const DashboardModule = (() => {
  const CITAS_RECIENTES = 6;

  async function cargarMetricas() {
    try {
      // Consultas paralelas a la API. Las citas recientes se piden ya limitadas:
      // el servidor devuelve solo las 6 más nuevas en vez de todas las citas.
      const [distribucion, medicos, recientes] = await Promise.all([
        API.get('/distribucion?formato=analytics'),
        API.get('/medicos'),
        API.get(API.url('/citas', { limit: CITAS_RECIENTES }))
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
      const sinDatos = { filas: 0, porcentaje: 0 };
      const porSede = distribucion?.citas_por_sede || {};
      [['ica', porSede.ica], ['lima', porSede.lima], ['arequipa', porSede.arequipa]].forEach(([clave, datos]) => {
        const { filas, porcentaje } = datos || sinDatos;
        document.getElementById(`dash-${clave}-bar`).style.width = `${porcentaje}%`;
        document.getElementById(`dash-${clave}-meta`).textContent = `${filas} citas (${porcentaje}%)`;
      });

      // 3. Renderizar Citas Recientes
      renderizarCitasRecientes(recientes);

    } catch (err) {
      console.error('Error al cargar dashboard:', err);
      UI.showToast('Error de Carga', 'No se pudieron sincronizar las métricas con Neon.', 'error');
    }
  }

  function renderizarCitasRecientes(citas) {
    const tbody = document.getElementById('dash-recent-citas-body');
    if (!tbody) return;

    if (!Array.isArray(citas) || citas.length === 0) {
      UI.render(tbody, UI.html`<tr><td colspan="6" class="empty-state">No hay citas registradas en los fragmentos.</td></tr>`);
      return;
    }

    UI.render(tbody, UI.html`${citas.map((c) => UI.html`
      <tr>
        <td class="col-id">#${c.id_cita}</td>
        <td><strong>${c.paciente || `Paciente #${c.id_paciente}`}</strong></td>
        <td>${c.medico || `Dr. #${c.id_medico}`}</td>
        <td>${UI.getSedeBadge(c.id_sede, c.sede_nombre)}</td>
        <td class="col-fecha">${UI.formatDateTime(c.fecha_hora)}</td>
        <td>${UI.getEstadoBadge(c.estado)}</td>
      </tr>`)}`);
  }

  return {
    init: cargarMetricas,
    recargar: cargarMetricas
  };
})();
