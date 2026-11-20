// =====================================================================
// BD-CLINICA · Orquestador Principal del Frontend (SPA)
// Archivo: public/js/main.js
// =====================================================================

const App = (() => {
  const TITULOS_VISTAS = {
    'dashboard': 'Dashboard General y Monitoreo',
    'pacientes': 'Gestión de Pacientes (Partición Vertical)',
    'citas': 'Control de Citas Médicas (Partición Horizontal)',
    'distribucion': 'Monitor de Fragmentos y Rúbrica Técnica'
  };

  let vistaActiva = 'dashboard';

  function navegar(nombreVista) {
    if (!TITULOS_VISTAS[nombreVista]) return;

    vistaActiva = nombreVista;

    // 1. Actualizar elementos de la barra lateral (Sidebar)
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
      const view = item.getAttribute('data-view');
      if (view === nombreVista) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // 2. Alternar secciones de vista
    const secciones = document.querySelectorAll('.view-section');
    secciones.forEach(sec => {
      if (sec.id === `view-${nombreVista}`) {
        sec.classList.add('active');
      } else {
        sec.classList.remove('active');
      }
    });

    // 3. Actualizar título superior
    const titleEl = document.getElementById('topbar-title');
    if (titleEl) {
      titleEl.textContent = TITULOS_VISTAS[nombreVista];
    }

    // 4. Disparar recarga de datos según la vista
    switch (nombreVista) {
      case 'dashboard':
        if (typeof DashboardModule !== 'undefined') DashboardModule.recargar();
        break;
      case 'pacientes':
        if (typeof PacientesModule !== 'undefined') PacientesModule.recargar();
        break;
      case 'citas':
        if (typeof CitasModule !== 'undefined') CitasModule.recargar();
        break;
      case 'distribucion':
        if (typeof DistribucionModule !== 'undefined') DistribucionModule.recargar();
        break;
    }
  }

  function registrarEventosGlobales() {
    // 1. Clics en la navegación de la barra lateral
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
      item.addEventListener('click', () => {
        const view = item.getAttribute('data-view');
        navegar(view);
      });
    });

    // 2. Botón global de sincronización en Topbar
    const btnSync = document.getElementById('btn-refresh-data');
    if (btnSync) {
      btnSync.addEventListener('click', async () => {
        btnSync.classList.add('btn-loading');
        UI.showToast('Sincronizando', 'Consultando datos actualizados en Neon Cloud...', 'info', 2000);
        
        await Promise.all([
          typeof DashboardModule !== 'undefined' ? DashboardModule.recargar() : Promise.resolve(),
          typeof PacientesModule !== 'undefined' ? PacientesModule.recargar() : Promise.resolve(),
          typeof CitasModule !== 'undefined' ? CitasModule.recargar() : Promise.resolve(),
          typeof DistribucionModule !== 'undefined' ? DistribucionModule.recargar() : Promise.resolve()
        ]);

        btnSync.classList.remove('btn-loading');
        UI.showToast('Sincronización Completa', 'Todos los fragmentos están actualizados.', 'success');
      });
    }

    // 3. Cerrar modales mediante botones con atributo 'data-close-modal'
    const closeBtns = document.querySelectorAll('[data-close-modal]');
    closeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const modalId = btn.getAttribute('data-close-modal');
        UI.closeModal(modalId);
      });
    });

    // 4. Cerrar modales al hacer clic en el backdrop exterior
    const modales = document.querySelectorAll('.modal-overlay');
    modales.forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          UI.closeModal(modal.id);
        }
      });
    });

    // 5. Cerrar con tecla Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const modalActivo = document.querySelector('.modal-overlay.active');
        if (modalActivo) {
          UI.closeModal(modalActivo.id);
        }
      }
    });
  }

  function inicializar() {
    console.log('🚀 Inicializando Sistema BD-CLINICA (Frontend SPA)...');
    registrarEventosGlobales();

    // Inicializar módulos de negocio
    if (typeof DashboardModule !== 'undefined') DashboardModule.init();
    if (typeof PacientesModule !== 'undefined') PacientesModule.init();
    if (typeof CitasModule !== 'undefined') CitasModule.init();
    if (typeof DistribucionModule !== 'undefined') DistribucionModule.init();

    console.log('✅ Frontend SPA listo.');
  }

  return {
    init: inicializar,
    navegar
  };
})();

// Iniciar aplicación al cargar el DOM
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
