// =====================================================================
// BD-CLINICA · Módulo de Gestión de Pacientes (Fragmentación Vertical)
// Archivo: public/js/modules/pacientes.js
// =====================================================================

const PacientesModule = (() => {
  let pacientesCache = [];
  let modoSoloPublico = false;

  async function cargarPacientes() {
    const tbody = document.getElementById('pacientes-table-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="9" class="empty-state">Consultando fragmento vertical en Neon...</td></tr>`;

    try {
      const endpoint = modoSoloPublico ? '/pacientes?tipo=publico' : '/pacientes';
      pacientesCache = await API.get(endpoint);
      renderizarTabla();
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="9" class="empty-state" style="color: var(--color-danger);">Error al cargar pacientes: ${err.message}</td></tr>`;
      UI.showToast('Error', 'No se pudo obtener la lista de pacientes.', 'error');
    }
  }

  function renderizarTabla(filtro = '') {
    const tbody = document.getElementById('pacientes-table-body');
    if (!tbody) return;

    // Actualizar visibilidad de columnas sensibles en encabezado
    const colSensibles = document.querySelectorAll('.col-sensible');
    colSensibles.forEach(th => {
      th.style.display = modoSoloPublico ? 'none' : '';
    });

    const textoFiltro = filtro.toLowerCase().trim();
    const filtrados = pacientesCache.filter(p => {
      const nombreCompleto = `${p.nombres || ''} ${p.apellidos || ''}`.toLowerCase();
      const dni = String(p.dni || '');
      return nombreCompleto.includes(textoFiltro) || dni.includes(textoFiltro);
    });

    if (filtrados.length === 0) {
      const spanCols = modoSoloPublico ? 6 : 9;
      tbody.innerHTML = `<tr><td colspan="${spanCols}" class="empty-state">No se encontraron pacientes registrados.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtrados.map(p => {
      const celdaDni = modoSoloPublico ? '' : `<td style="font-family: var(--font-mono); font-weight: 600;">${p.dni || '-'}</td>`;
      const celdaTel = modoSoloPublico ? '' : `<td>${p.telefono || '-'}</td>`;
      const celdaSangre = modoSoloPublico ? '' : `<td><span class="badge-tag sql">${p.grupo_sanguineo || 'N/D'}</span></td>`;

      return `
        <tr>
          <td style="font-family: var(--font-mono); color: var(--primary);">#${p.id_paciente}</td>
          <td><strong>${p.nombres} ${p.apellidos}</strong></td>
          <td>${UI.getSedeBadge(p.id_sede_registro, p.sede_nombre)}</td>
          <td><span class="badge-tag" style="background: rgba(255,255,255,0.05);">${p.sexo === 'M' ? '♂ Masc' : '♀ Fem'}</span></td>
          <td>${UI.formatDate(p.fecha_nacimiento)}</td>
          ${celdaDni}
          ${celdaTel}
          ${celdaSangre}
          <td>
            <div class="cell-actions">
              <button class="btn btn-secondary btn-sm" onclick="PacientesModule.abrirEditar(${p.id_paciente})" title="Editar Paciente">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>
                </svg>
              </button>
              <button class="btn btn-danger btn-sm" onclick="PacientesModule.confirmarEliminar(${p.id_paciente}, '${p.nombres} ${p.apellidos}')" title="Eliminar Paciente">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function abrirCrear() {
    document.getElementById('form-paciente').reset();
    document.getElementById('paciente-id').value = '';
    document.getElementById('modal-paciente-title').textContent = 'Registrar Nuevo Paciente (Transacción Vertical)';
    document.getElementById('paciente-dni').disabled = false;
    UI.openModal('modal-paciente');
  }

  async function abrirEditar(idPaciente) {
    try {
      const p = await API.get(`/pacientes/${idPaciente}`);
      document.getElementById('paciente-id').value = p.id_paciente;
      document.getElementById('modal-paciente-title').textContent = `Editar Paciente #${p.id_paciente} (Ambos Fragmentos)`;

      document.getElementById('paciente-nombres').value = p.nombres || '';
      document.getElementById('paciente-apellidos').value = p.apellidos || '';
      document.getElementById('paciente-nacimiento').value = p.fecha_nacimiento ? p.fecha_nacimiento.substring(0, 10) : '';
      document.getElementById('paciente-sexo').value = p.sexo || 'M';
      document.getElementById('paciente-sede').value = p.id_sede_registro || '1';

      document.getElementById('paciente-dni').value = p.dni || '';
      document.getElementById('paciente-dni').disabled = true; // DNI actúa como identificador sensible único
      document.getElementById('paciente-telefono').value = p.telefono || '';
      document.getElementById('paciente-correo').value = p.correo || '';
      document.getElementById('paciente-sangre').value = p.grupo_sanguineo || '';
      document.getElementById('paciente-direccion').value = p.direccion || '';
      document.getElementById('paciente-alergias').value = p.alergias || '';

      UI.openModal('modal-paciente');
    } catch (err) {
      UI.showToast('Error', 'No se pudo cargar el paciente para edición.', 'error');
    }
  }

  async function guardarPaciente(e) {
    e.preventDefault();
    const id = document.getElementById('paciente-id').value;
    const esEdicion = Boolean(id);

    const payload = {
      nombres: document.getElementById('paciente-nombres').value,
      apellidos: document.getElementById('paciente-apellidos').value,
      fecha_nacimiento: document.getElementById('paciente-nacimiento').value,
      sexo: document.getElementById('paciente-sexo').value,
      id_sede_registro: Number(document.getElementById('paciente-sede').value),
      telefono: document.getElementById('paciente-telefono').value,
      correo: document.getElementById('paciente-correo').value,
      grupo_sanguineo: document.getElementById('paciente-sangre').value,
      direccion: document.getElementById('paciente-direccion').value,
      alergias: document.getElementById('paciente-alergias').value
    };

    if (!esEdicion) {
      payload.dni = document.getElementById('paciente-dni').value;
    }

    try {
      const btnSubmit = document.getElementById('btn-submit-paciente');
      btnSubmit.disabled = true;
      btnSubmit.textContent = 'Guardando en Neon...';

      if (esEdicion) {
        await API.put(`/pacientes/${id}`, payload);
        UI.showToast('Éxito', `Paciente #${id} actualizado en paciente_publico y paciente_sensible.`, 'success');
      } else {
        const res = await API.post('/pacientes', payload);
        UI.showToast('Transacción Exitosa', `Paciente creado con ID #${res.id_paciente} en ambos fragmentos de forma atómica.`, 'success');
      }

      UI.closeModal('modal-paciente');
      await cargarPacientes();
      if (typeof DashboardModule !== 'undefined') DashboardModule.recargar();
    } catch (err) {
      UI.showToast('Fallo Transaccional (Rollback)', err.message, 'error', 6000);
    } finally {
      const btnSubmit = document.getElementById('btn-submit-paciente');
      btnSubmit.disabled = false;
      btnSubmit.textContent = 'Guardar Paciente';
    }
  }

  function confirmarEliminar(idPaciente, nombreCompleto) {
    UI.confirmModal(
      'Eliminar Paciente y Cascada',
      `¿Desea eliminar al paciente "${nombreCompleto}" (ID #${idPaciente})? Esto ejecutará un borrado en 'paciente_publico' y por clave foránea con ON DELETE CASCADE se eliminarán sus datos en 'paciente_sensible'.`,
      async () => {
        try {
          await API.delete(`/pacientes/${idPaciente}`);
          UI.showToast('Eliminación Correcta', `Paciente #${idPaciente} eliminado de ambos fragmentos.`, 'success');
          await cargarPacientes();
          if (typeof DashboardModule !== 'undefined') DashboardModule.recargar();
        } catch (err) {
          UI.showToast('Error al eliminar', err.message, 'error');
        }
      }
    );
  }

  function init() {
    // 1. Buscador en tiempo real
    const searchInput = document.getElementById('input-search-paciente');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => renderizarTabla(e.target.value));
    }

    // 2. Alternador de Vista (JOIN vs Público)
    const btnJoin = document.getElementById('toggle-paciente-join');
    const btnPublic = document.getElementById('toggle-paciente-public');

    if (btnJoin && btnPublic) {
      btnJoin.addEventListener('click', () => {
        modoSoloPublico = false;
        btnJoin.classList.add('active');
        btnPublic.classList.remove('active');
        cargarPacientes();
      });

      btnPublic.addEventListener('click', () => {
        modoSoloPublico = true;
        btnPublic.classList.add('active');
        btnJoin.classList.remove('active');
        cargarPacientes();
      });
    }

    // 3. Botón Nuevo Paciente y Formulario
    const btnNuevo = document.getElementById('btn-nuevo-paciente');
    if (btnNuevo) btnNuevo.addEventListener('click', abrirCrear);

    const form = document.getElementById('form-paciente');
    if (form) form.addEventListener('submit', guardarPaciente);

    cargarPacientes();
  }

  return {
    init,
    recargar: cargarPacientes,
    abrirEditar,
    confirmarEliminar
  };
})();
