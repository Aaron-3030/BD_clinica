// =====================================================================
// BD-CLINICA · Módulo de Gestión de Citas (Fragmentación Horizontal)
// Archivo: public/js/modules/citas.js
// =====================================================================

const CitasModule = (() => {
  let citasCache = [];
  let filtroSedeActiva = '';
  let filtroEstadoActivo = '';

  async function cargarCitas() {
    const tbody = document.getElementById('citas-table-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="8" class="empty-state">Consultando vista de citas unificadas (v_cita)...</td></tr>`;

    try {
      const endpoint = filtroSedeActiva ? `/citas?id_sede=${filtroSedeActiva}` : '/citas';
      citasCache = await API.get(endpoint);
      renderizarTabla();
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="8" class="empty-state" style="color: var(--color-danger);">Error al cargar citas: ${err.message}</td></tr>`;
      UI.showToast('Error', 'No se pudieron consultar las citas.', 'error');
    }
  }

  function renderizarTabla() {
    const tbody = document.getElementById('citas-table-body');
    if (!tbody) return;

    let filtradas = citasCache;
    if (filtroEstadoActivo) {
      filtradas = filtradas.filter(c => c.estado === filtroEstadoActivo);
    }

    if (filtradas.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" class="empty-state">No hay citas registradas para este filtro.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtradas.map(c => `
      <tr>
        <td style="font-family: var(--font-mono); color: var(--primary);">#${c.id_cita}</td>
        <td><strong>${c.paciente_nombres || ('Paciente #' + c.id_paciente)}</strong></td>
        <td>${c.medico_nombres || ('Dr. #' + c.id_medico)}</td>
        <td>${UI.getSedeBadge(c.id_sede, c.sede_nombre)}</td>
        <td>${UI.formatDateTime(c.fecha_hora)}</td>
        <td>${c.motivo || '-'}</td>
        <td>${UI.getEstadoBadge(c.estado)}</td>
        <td>
          <div class="cell-actions">
            <!-- Botón Cambiar Estado Rápido -->
            <button class="btn btn-secondary btn-sm" onclick="CitasModule.cambiarEstado(${c.id_cita}, '${c.estado}')" title="Actualizar Estado">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </button>
            <button class="btn btn-danger btn-sm" onclick="CitasModule.confirmarEliminar(${c.id_cita})" title="Eliminar Cita del Fragmento">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  async function poblarPacientesSelect() {
    const select = document.getElementById('cita-paciente');
    if (!select) return;

    try {
      const pacientes = await API.get('/pacientes');
      select.innerHTML = `<option value="">Seleccione el paciente...</option>` +
        pacientes.map(p => `
          <option value="${p.id_paciente}">#${p.id_paciente} - ${p.nombres} ${p.apellidos} (DNI: ${p.dni || 'N/D'})</option>
        `).join('');
    } catch (err) {
      console.error('Error al cargar pacientes para select:', err);
    }
  }

  async function actualizarMedicosPorSede(idSede) {
    const select = document.getElementById('cita-medico');
    if (!select) return;

    if (!idSede) {
      select.innerHTML = `<option value="">Seleccione una sede primero...</option>`;
      return;
    }

    select.innerHTML = `<option value="">Cargando médicos de la sede...</option>`;

    try {
      const medicos = await API.get(`/medicos/${idSede}`);
      if (medicos.length === 0) {
        select.innerHTML = `<option value="">No hay médicos en esta sede</option>`;
        return;
      }

      select.innerHTML = `<option value="">Seleccione el médico...</option>` +
        medicos.map(m => `
          <option value="${m.id_medico}">Dr(a). ${m.nombres} (${m.especialidad})</option>
        `).join('');
    } catch (err) {
      select.innerHTML = `<option value="">Error al cargar médicos</option>`;
    }
  }

  function abrirCrear() {
    document.getElementById('form-cita').reset();
    document.getElementById('cita-id').value = '';
    document.getElementById('modal-cita-title').textContent = 'Agendar Cita (Enrutamiento por Sede)';

    // Establecer fecha por defecto a mañana a las 09:00
    const manana = new Date();
    manana.setDate(manana.getDate() + 1);
    manana.setHours(9, 0, 0, 0);
    const isoFecha = manana.toISOString().substring(0, 16);
    document.getElementById('cita-fecha-hora').value = isoFecha;

    poblarPacientesSelect();

    // Cargar médicos de la sede predeterminada (1: Ica)
    document.getElementById('cita-sede').value = '1';
    actualizarMedicosPorSede('1');

    UI.openModal('modal-cita');
  }

  async function guardarCita(e) {
    e.preventDefault();

    const id = document.getElementById('cita-id').value;
    const esEdicion = Boolean(id);

    // Ajustar formato para PostgreSQL: 'YYYY-MM-DD HH:MI:SS'
    const fechaHoraInput = document.getElementById('cita-fecha-hora').value;
    const fechaHoraFormatted = fechaHoraInput.replace('T', ' ') + ':00';

    const payload = {
      id_paciente: Number(document.getElementById('cita-paciente').value),
      id_sede: Number(document.getElementById('cita-sede').value),
      id_medico: Number(document.getElementById('cita-medico').value),
      fecha_hora: fechaHoraFormatted,
      motivo: document.getElementById('cita-motivo').value,
      estado: document.getElementById('cita-estado').value
    };

    try {
      const btnSubmit = document.getElementById('btn-submit-cita');
      btnSubmit.disabled = true;
      btnSubmit.textContent = 'Enrutando hacia Neon...';

      if (esEdicion) {
        await API.put(`/citas/${id}`, payload);
        UI.showToast('Éxito', `Cita #${id} actualizada en su fragmento horizontal.`, 'success');
      } else {
        const res = await API.post('/citas', payload);
        UI.showToast('Enrutamiento Exitoso', `Cita #${res.id_cita} guardada exitosamente en '${res.fragmento}'.`, 'success');
      }

      UI.closeModal('modal-cita');
      await cargarCitas();
      if (typeof DashboardModule !== 'undefined') DashboardModule.recargar();
      if (typeof DistribucionModule !== 'undefined') DistribucionModule.recargar();
    } catch (err) {
      UI.showToast('Error de Inserción Horizontal', err.message, 'error', 6000);
    } finally {
      const btnSubmit = document.getElementById('btn-submit-cita');
      btnSubmit.disabled = false;
      btnSubmit.textContent = 'Guardar Cita';
    }
  }

  async function cambiarEstado(idCita, estadoActual) {
    const nuevoEstado = estadoActual === 'PROGRAMADA' ? 'ATENDIDA' :
                        estadoActual === 'ATENDIDA' ? 'CANCELADA' : 'PROGRAMADA';

    try {
      await API.put(`/citas/${idCita}`, { estado: nuevoEstado });
      UI.showToast('Estado Actualizado', `Cita #${idCita} cambiada a ${nuevoEstado}.`, 'info');
      await cargarCitas();
      if (typeof DashboardModule !== 'undefined') DashboardModule.recargar();
    } catch (err) {
      UI.showToast('Error', err.message, 'error');
    }
  }

  function confirmarEliminar(idCita) {
    UI.confirmModal(
      'Eliminar Cita del Fragmento',
      `¿Desea eliminar la cita médica #${idCita}? Se localizará y eliminará del fragmento horizontal donde reside (cita_ica, cita_lima o cita_arequipa).`,
      async () => {
        try {
          await API.delete(`/citas/${idCita}`);
          UI.showToast('Cita Eliminada', `Cita #${idCita} removida del fragmento.`, 'success');
          await cargarCitas();
          if (typeof DashboardModule !== 'undefined') DashboardModule.recargar();
          if (typeof DistribucionModule !== 'undefined') DistribucionModule.recargar();
        } catch (err) {
          UI.showToast('Error', err.message, 'error');
        }
      }
    );
  }

  function init() {
    // 1. Pestañas de filtrado por sede
    const tabsSede = document.querySelectorAll('.tab-sede');
    tabsSede.forEach(tab => {
      tab.addEventListener('click', () => {
        tabsSede.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        filtroSedeActiva = tab.getAttribute('data-sede');
        cargarCitas();
      });
    });

    // 2. Filtro por estado
    const selectEstado = document.getElementById('select-filtro-estado-cita');
    if (selectEstado) {
      selectEstado.addEventListener('change', (e) => {
        filtroEstadoActivo = e.target.value;
        renderizarTabla();
      });
    }

    // 3. Listener en Modal de Cita: cuando cambia la Sede, actualizar médicos dinámicamente
    const selectSedeModal = document.getElementById('cita-sede');
    if (selectSedeModal) {
      selectSedeModal.addEventListener('change', (e) => {
        actualizarMedicosPorSede(e.target.value);
      });
    }

    // 4. Botón Nueva Cita y Formulario
    const btnNueva = document.getElementById('btn-nueva-cita');
    if (btnNueva) btnNueva.addEventListener('click', abrirCrear);

    const form = document.getElementById('form-cita');
    if (form) form.addEventListener('submit', guardarCita);

    cargarCitas();
  }

  return {
    init,
    recargar: cargarCitas,
    cambiarEstado,
    confirmarEliminar
  };
})();
