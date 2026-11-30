// =====================================================================
// BD-CLINICA · Módulo de Gestión de Pacientes (Fragmentación Vertical)
// Archivo: public/js/modules/pacientes.js
//
// Principio de mínimo privilegio: la tabla se abre en el modo "Solo Público"
// (solo el fragmento paciente_publico). Los datos confidenciales únicamente se
// descargan cuando la persona elige el modo "Reconstruido (JOIN)".
// Para abrir la aplicación en el modo completo, cambiar VISTA_INICIAL a 'completa'.
// =====================================================================

const PacientesModule = (() => {
  const VISTA_INICIAL = 'publica'; // 'publica' | 'completa'

  let pacientes = [];
  let vista = VISTA_INICIAL;
  let filtro = '';
  let numeroConsulta = 0; // descarta respuestas viejas si se cambia de modo rápidamente

  const esPublica = () => vista === 'publica';
  const COLUMNAS_COMPLETA = 9;
  const COLUMNAS_PUBLICA = 6;

  // ── Lectura ──

  async function cargarPacientes() {
    const tbody = document.getElementById('pacientes-table-body');
    if (!tbody) return;

    const consulta = ++numeroConsulta;
    const columnas = esPublica() ? COLUMNAS_PUBLICA : COLUMNAS_COMPLETA;
    UI.render(tbody, UI.html`<tr><td colspan="${columnas}" class="empty-state">Consultando fragmento vertical en Neon...</td></tr>`);

    try {
      const datos = await API.get(API.url('/pacientes', { vista }));
      if (consulta !== numeroConsulta) return; // llegó una respuesta de un modo anterior
      pacientes = datos;
      renderizarTabla();
    } catch (err) {
      if (consulta !== numeroConsulta) return;
      UI.render(tbody, UI.html`<tr><td colspan="${columnas}" class="empty-state con-error">Error al cargar pacientes: ${err.message}</td></tr>`);
      UI.showToast('Error', 'No se pudo obtener la lista de pacientes.', 'error');
    }
  }

  function renderizarTabla() {
    const tbody = document.getElementById('pacientes-table-body');
    if (!tbody) return;

    // Las columnas confidenciales solo existen en el modo reconstruido
    document.querySelectorAll('#view-pacientes .col-sensible').forEach((th) => { th.hidden = esPublica(); });

    const texto = filtro.toLowerCase().trim();
    const filtrados = pacientes.filter((p) => {
      const nombreCompleto = `${p.nombres || ''} ${p.apellidos || ''}`.toLowerCase();
      return nombreCompleto.includes(texto) || String(p.dni || '').includes(texto);
    });

    if (filtrados.length === 0) {
      const mensaje = texto ? 'Ningún paciente coincide con la búsqueda.' : 'No se encontraron pacientes registrados.';
      UI.render(tbody, UI.html`<tr><td colspan="${esPublica() ? COLUMNAS_PUBLICA : COLUMNAS_COMPLETA}" class="empty-state">${mensaje}</td></tr>`);
      return;
    }

    const iniciales = (p) => {
      const n = (p.nombres || '').trim().charAt(0).toUpperCase();
      const a = (p.apellidos || '').trim().charAt(0).toUpperCase();
      return `${n}${a}` || 'P';
    };

    UI.render(tbody, UI.html`${filtrados.map((p) => UI.html`
      <tr>
        <td class="col-id">#${p.id_paciente}</td>
        <td>
          <span class="patient-avatar">${iniciales(p)}</span>
          <strong>${p.nombres} ${p.apellidos}</strong>
        </td>
        <td>${UI.getSedeBadge(p.id_sede_registro, p.sede_nombre)}</td>
        <td><span class="badge-tag neutro">${p.sexo === 'M' ? 'Masculino' : 'Femenino'}</span></td>
        <td class="col-fecha">${UI.formatDate(p.fecha_nacimiento)}</td>
        ${esPublica() ? '' : UI.html`
          <td class="col-mono">${p.dni || '-'}</td>
          <td>${p.telefono || '-'}</td>
          <td><span class="badge-tag sql">${p.grupo_sanguineo || 'N/D'}</span></td>`}
        <td>
          <div class="cell-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-accion="editar" data-id="${p.id_paciente}"
                    title="Editar ficha" aria-label="${`Editar ficha de ${p.nombres} ${p.apellidos}`}">${UI.icono('editar')}</button>
            <button type="button" class="btn btn-danger btn-sm" data-accion="eliminar" data-id="${p.id_paciente}"
                    title="Eliminar paciente" aria-label="${`Eliminar a ${p.nombres} ${p.apellidos}`}">${UI.icono('eliminar')}</button>
          </div>
        </td>
      </tr>`)}`);
  }

  // ── Modo de consulta ──

  function cambiarVista(nuevaVista) {
    if (vista === nuevaVista) return;
    vista = nuevaVista;
    actualizarControles();
    cargarPacientes();
  }

  function actualizarControles() {
    const btnJoin = document.getElementById('toggle-paciente-join');
    const btnPublic = document.getElementById('toggle-paciente-public');
    if (btnJoin && btnPublic) {
      btnJoin.classList.toggle('active', !esPublica());
      btnPublic.classList.toggle('active', esPublica());
      btnJoin.setAttribute('aria-pressed', String(!esPublica()));
      btnPublic.setAttribute('aria-pressed', String(esPublica()));
    }
    const buscador = document.getElementById('input-search-paciente');
    if (buscador) {
      buscador.placeholder = esPublica()
        ? 'Buscar por nombres o apellidos...'
        : 'Buscar por nombres, apellidos o DNI...';
    }
  }

  // ── Formulario y Stepper (Divulgación Progresiva) ──

  let pasoActual = 1;

  function irAPaso(paso) {
    pasoActual = paso;
    const pane1 = document.getElementById('pane-paciente-1');
    const pane2 = document.getElementById('pane-paciente-2');
    const ind1 = document.getElementById('step-ind-paciente-1');
    const ind2 = document.getElementById('step-ind-paciente-2');
    const line = document.getElementById('step-line-paciente');
    const btnPrev = document.getElementById('btn-paciente-prev');
    const btnNext = document.getElementById('btn-paciente-next');
    const btnSubmit = document.getElementById('btn-submit-paciente');

    if (!pane1 || !pane2) return;

    const sensibleHabilitado = !document.getElementById('fieldset-sensible').disabled;

    if (!sensibleHabilitado) {
      // Modo solo público: solo se muestra el paso 1
      pane1.classList.remove('hidden-step');
      pane2.classList.add('hidden-step');
      if (ind1) { ind1.classList.add('active'); ind1.classList.remove('completed'); }
      if (ind2) { ind2.classList.remove('active', 'completed'); }
      if (line) line.classList.remove('active');
      if (btnPrev) btnPrev.classList.add('hidden-step');
      if (btnNext) btnNext.classList.add('hidden-step');
      if (btnSubmit) btnSubmit.classList.remove('hidden-step');
      return;
    }

    if (paso === 1) {
      pane1.classList.remove('hidden-step');
      pane2.classList.add('hidden-step');
      if (ind1) { ind1.classList.add('active'); ind1.classList.remove('completed'); }
      if (ind2) { ind2.classList.remove('active', 'completed'); }
      if (line) line.classList.remove('active');
      if (btnPrev) btnPrev.classList.add('hidden-step');
      if (btnNext) btnNext.classList.remove('hidden-step');
      if (btnSubmit) btnSubmit.classList.add('hidden-step');
    } else {
      pane1.classList.add('hidden-step');
      pane2.classList.remove('hidden-step');
      if (ind1) { ind1.classList.remove('active'); ind1.classList.add('completed'); }
      if (ind2) { ind2.classList.add('active'); }
      if (line) line.classList.add('active');
      if (btnPrev) btnPrev.classList.remove('hidden-step');
      if (btnNext) btnNext.classList.add('hidden-step');
      if (btnSubmit) btnSubmit.classList.remove('hidden-step');
    }
  }

  function validarPaso1() {
    const nombres = document.getElementById('paciente-nombres');
    const apellidos = document.getElementById('paciente-apellidos');
    const nacimiento = document.getElementById('paciente-nacimiento');
    const sexo = document.getElementById('paciente-sexo');
    const sede = document.getElementById('paciente-sede');

    return nombres.reportValidity() && apellidos.reportValidity() && nacimiento.reportValidity() && sexo.reportValidity() && sede.reportValidity();
  }

  /** Muestra u oculta el bloque confidencial del formulario (oculto = deshabilitado: no se valida ni se envía). */
  function mostrarBloqueSensible(visible) {
    const bloque = document.getElementById('fieldset-sensible');
    const stepper = document.getElementById('stepper-paciente');
    if (!bloque) return;
    bloque.hidden = !visible;
    bloque.disabled = !visible;
    if (stepper) stepper.hidden = !visible;
  }

  function abrirCrear() {
    document.getElementById('form-paciente').reset();
    document.getElementById('paciente-id').value = '';
    document.getElementById('modal-paciente-title').textContent = 'Registrar Nuevo Paciente';
    document.getElementById('paciente-dni').disabled = false;
    mostrarBloqueSensible(true);
    irAPaso(1);
    UI.openModal('modal-paciente');
  }

  async function abrirEditar(idPaciente) {
    try {
      // En el modo público solo se lee (y se edita) el fragmento público
      const p = await API.get(API.url(`/pacientes/${idPaciente}`, { vista }));
      document.getElementById('form-paciente').reset();
      document.getElementById('paciente-id').value = p.id_paciente;

      document.getElementById('paciente-nombres').value = p.nombres || '';
      document.getElementById('paciente-apellidos').value = p.apellidos || '';
      document.getElementById('paciente-nacimiento').value = p.fecha_nacimiento ? String(p.fecha_nacimiento).substring(0, 10) : '';
      document.getElementById('paciente-sexo').value = p.sexo || 'M';
      document.getElementById('paciente-sede').value = String(p.id_sede_registro || '1');

      if (esPublica()) {
        document.getElementById('modal-paciente-title').textContent = `Editar Paciente #${p.id_paciente} (Filiación Básica)`;
        mostrarBloqueSensible(false);
      } else {
        document.getElementById('modal-paciente-title').textContent = `Editar Paciente #${p.id_paciente} (Ficha Completa)`;
        mostrarBloqueSensible(true);
        document.getElementById('paciente-dni').value = p.dni || '';
        document.getElementById('paciente-dni').disabled = true; // el DNI es el identificador único: no se edita
        document.getElementById('paciente-telefono').value = p.telefono || '';
        document.getElementById('paciente-correo').value = p.correo || '';
        document.getElementById('paciente-sangre').value = p.grupo_sanguineo || '';
        document.getElementById('paciente-direccion').value = p.direccion || '';
        document.getElementById('paciente-alergias').value = p.alergias || '';
      }

      irAPaso(1);
      UI.openModal('modal-paciente');
    } catch (err) {
      UI.showToast('Error', err.message || 'No se pudo cargar el paciente para edición.', 'error');
    }
  }

  async function guardarPaciente(e) {
    e.preventDefault();
    const id = document.getElementById('paciente-id').value;
    const esEdicion = Boolean(id);
    const btnSubmit = document.getElementById('btn-submit-paciente');
    if (btnSubmit.disabled) return;

    const valor = (campo) => document.getElementById(campo).value;
    const payload = {
      nombres: valor('paciente-nombres'),
      apellidos: valor('paciente-apellidos'),
      fecha_nacimiento: valor('paciente-nacimiento'),
      sexo: valor('paciente-sexo'),
      id_sede_registro: Number(valor('paciente-sede'))
    };

    // El bloque confidencial solo se envía si está visible. Un campo opcional vacío ("")
    // borra el dato guardado; el DNI solo se envía al crear.
    if (!document.getElementById('fieldset-sensible').disabled) {
      Object.assign(payload, {
        telefono: valor('paciente-telefono'),
        correo: valor('paciente-correo'),
        grupo_sanguineo: valor('paciente-sangre'),
        direccion: valor('paciente-direccion'),
        alergias: valor('paciente-alergias')
      });
      if (!esEdicion) payload.dni = valor('paciente-dni');
    }

    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Guardando datos...';
    try {
      if (esEdicion) {
        await API.put(`/pacientes/${id}`, payload);
        UI.showToast('Expediente Actualizado', `Los datos del paciente #${id} se guardaron exitosamente.`, 'success');
      } else {
        const res = await API.post('/pacientes', payload);
        UI.showToast('Paciente Registrado', `Paciente registrado con éxito con el Código #${res.id_paciente}.`, 'success');
      }

      UI.closeModal('modal-paciente');
      await cargarPacientes();
      App.recargarSiIniciada('dashboard');
      App.recargarSiIniciada('distribucion');
    } catch (err) {
      UI.showToast('No se pudo registrar al paciente', err.message, 'error', 6000);
    } finally {
      btnSubmit.disabled = false;
      btnSubmit.textContent = 'Guardar Paciente';
    }
  }

  function confirmarEliminar(idPaciente) {
    const p = pacientes.find((x) => x.id_paciente === Number(idPaciente));
    const nombre = p ? `${p.nombres} ${p.apellidos}` : `ID #${idPaciente}`;

    UI.confirmModal(
      'Eliminar Expediente del Paciente',
      `¿Desea eliminar el registro del paciente "${nombre}" (Código #${idPaciente})? Se eliminarán de forma permanente sus datos de identificación y antecedentes médicos.`,
      async () => {
        try {
          await API.delete(`/pacientes/${idPaciente}`);
          UI.showToast('Paciente Eliminado', `El expediente del paciente #${idPaciente} fue eliminado con éxito.`, 'success');
          await cargarPacientes();
          App.recargarSiIniciada('dashboard');
          App.recargarSiIniciada('distribucion');
        } catch (err) {
          UI.showToast('No se pudo eliminar', err.message, 'error', 6000);
        }
      }
    );
  }

  // ── Inicio ──

  function init() {
    // 1. Buscador en tiempo real: el texto se conserva al recargar la tabla
    const buscador = document.getElementById('input-search-paciente');
    if (buscador) {
      buscador.addEventListener('input', (e) => {
        filtro = e.target.value;
        renderizarTabla();
      });
    }

    // 2. Alternador de modo (JOIN vs público)
    const btnJoin = document.getElementById('toggle-paciente-join');
    const btnPublic = document.getElementById('toggle-paciente-public');
    if (btnJoin) btnJoin.addEventListener('click', () => cambiarVista('completa'));
    if (btnPublic) btnPublic.addEventListener('click', () => cambiarVista('publica'));
    actualizarControles();

    // 3. Acciones de cada fila: un único listener (sin onclick en las filas)
    UI.delegar(document.getElementById('pacientes-table-body'), 'click', '[data-accion]', (e, boton) => {
      const id = Number(boton.dataset.id);
      if (boton.dataset.accion === 'editar') abrirEditar(id);
      else if (boton.dataset.accion === 'eliminar') confirmarEliminar(id);
    });

    // 4. Botón Nuevo Paciente y Formulario
    const btnNuevo = document.getElementById('btn-nuevo-paciente');
    if (btnNuevo) btnNuevo.addEventListener('click', abrirCrear);

    const form = document.getElementById('form-paciente');
    if (form) form.addEventListener('submit', guardarPaciente);

    // 5. Navegación del stepper
    const btnNext = document.getElementById('btn-paciente-next');
    if (btnNext) {
      btnNext.addEventListener('click', () => {
        if (validarPaso1()) irAPaso(2);
      });
    }

    const btnPrev = document.getElementById('btn-paciente-prev');
    if (btnPrev) {
      btnPrev.addEventListener('click', () => irAPaso(1));
    }

    const ind1 = document.getElementById('step-ind-paciente-1');
    if (ind1) ind1.addEventListener('click', () => irAPaso(1));

    const ind2 = document.getElementById('step-ind-paciente-2');
    if (ind2) {
      ind2.addEventListener('click', () => {
        if (validarPaso1()) irAPaso(2);
      });
    }

    cargarPacientes();
  }

  return {
    init,
    recargar: cargarPacientes
  };
})();
