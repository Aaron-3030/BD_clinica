// =====================================================================
// BD-CLINICA · Orquestador Principal del Frontend (SPA)
// Archivo: public/js/main.js
//
// Responsabilidades:
//   · Navegación entre vistas (con carga perezosa: cada módulo se inicia
//     la primera vez que se abre su vista, no todos al arrancar).
//   · Botón "Sincronizar", que informa si alguna consulta falló.
//   · Eventos globales delegados (navegación, cierre de modales).
// =====================================================================

const App = (() => {
  // `modulo` es una función para tolerar que un script no se haya cargado.
  // `iniciada` indica si ya se ejecutó init() de ese módulo.
  const VISTAS = {
    dashboard: {
      titulo: 'Panel Principal y Resumen',
      modulo: () => (typeof DashboardModule !== 'undefined' ? DashboardModule : null),
      iniciada: false
    },
    pacientes: {
      titulo: 'Directorio de Pacientes',
      modulo: () => (typeof PacientesModule !== 'undefined' ? PacientesModule : null),
      iniciada: false
    },
    citas: {
      titulo: 'Citas Médicas',
      modulo: () => (typeof CitasModule !== 'undefined' ? CitasModule : null),
      iniciada: false
    },
    distribucion: {
      titulo: 'Monitor de Datos y Sedes',
      modulo: () => (typeof DistribucionModule !== 'undefined' ? DistribucionModule : null),
      iniciada: false
    }
  };

  let vistaActiva = null;
  let sincronizando = false;
  const ANCHO_MENU_MOVIL = 900; // debe coincidir con el @media de styles.css

  // ── Menú lateral en pantallas pequeñas ──

  function menuAbierto() {
    return document.body.classList.contains('menu-abierto');
  }

  function abrirMenu() {
    document.body.classList.add('menu-abierto');
    const boton = document.getElementById('btn-menu');
    if (boton) {
      boton.setAttribute('aria-expanded', 'true');
      boton.setAttribute('aria-label', 'Cerrar menú de navegación');
    }
    // El foco entra al menú
    const activo = document.querySelector('.nav-item.active') || document.querySelector('.nav-item');
    if (activo) enfocarCuandoPueda(activo);
  }

  /**
   * Enfoca un elemento del panel que acaba de empezar a deslizarse: durante los primeros
   * fotogramas el navegador todavía no lo admite como enfocable, así que se reintenta
   * (hasta 10 fotogramas) mientras el menú siga abierto.
   */
  function enfocarCuandoPueda(elemento, intentos = 10) {
    elemento.focus();
    if (document.activeElement !== elemento && intentos > 0 && menuAbierto()) {
      requestAnimationFrame(() => enfocarCuandoPueda(elemento, intentos - 1));
    }
  }

  function cerrarMenu({ devolverFoco = false } = {}) {
    if (!menuAbierto()) return;
    document.body.classList.remove('menu-abierto');
    const boton = document.getElementById('btn-menu');
    if (boton) {
      boton.setAttribute('aria-expanded', 'false');
      boton.setAttribute('aria-label', 'Abrir menú de navegación');
      if (devolverFoco) boton.focus();
    }
  }

  function navegar(nombreVista) {
    const vista = VISTAS[nombreVista];
    if (!vista) return;

    vistaActiva = nombreVista;

    // 1. Actualizar elementos de la barra lateral (Sidebar)
    document.querySelectorAll('.nav-item').forEach((item) => {
      const activo = item.getAttribute('data-view') === nombreVista;
      item.classList.toggle('active', activo);
      if (activo) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });

    // 2. Alternar secciones de vista
    document.querySelectorAll('.view-section').forEach((seccion) => {
      seccion.classList.toggle('active', seccion.id === `view-${nombreVista}`);
    });

    // 3. Actualizar título superior
    const titleEl = document.getElementById('topbar-title');
    if (titleEl) titleEl.textContent = vista.titulo;

    // 4. En pantallas pequeñas, el menú se cierra al elegir una vista
    cerrarMenu();

    // 5. Cargar datos: la primera vez se inicia el módulo (enlaza sus eventos y
    //    consulta sus datos); las siguientes veces solo se refrescan los datos.
    const modulo = vista.modulo();
    if (!modulo) return;
    if (!vista.iniciada) {
      vista.iniciada = true;
      modulo.init();
    } else {
      modulo.recargar();
    }
  }

  /** ¿Ya se abrió esta vista (y por tanto su módulo ya está iniciado)? */
  function estaIniciada(nombreVista) {
    return Boolean(VISTAS[nombreVista] && VISTAS[nombreVista].iniciada);
  }

  /**
   * Refresca los datos de una vista solo si ya se abrió. Los módulos lo usan
   * para mantener al día las otras pantallas sin consultar las que nadie ha visto.
   */
  function recargarSiIniciada(nombreVista) {
    if (!estaIniciada(nombreVista)) return Promise.resolve();
    const modulo = VISTAS[nombreVista].modulo();
    return modulo ? Promise.resolve(modulo.recargar()) : Promise.resolve();
  }

  /**
   * Vuelve a consultar el catálogo de sedes y los datos de todas las vistas
   * ya abiertas, e informa con honestidad si alguna consulta falló.
   */
  async function sincronizar(boton) {
    if (sincronizando) return;
    sincronizando = true;
    boton.disabled = true;
    boton.classList.add('btn-loading');

    const fallosAntes = API.fallos();
    UI.showToast('Sincronizando', 'Consultando datos actualizados en Neon Cloud...', 'info', 2000);

    try {
      const tareas = [];
      if (typeof Sedes !== 'undefined') {
        tareas.push(Sedes.cargar(true).then(() => Sedes.aplicar()));
      }
      Object.values(VISTAS).forEach((vista) => {
        const modulo = vista.modulo();
        if (modulo && vista.iniciada) tareas.push(Promise.resolve(modulo.recargar()));
      });

      await Promise.allSettled(tareas);

      // Los módulos atrapan sus propios errores, así que el resultado real se
      // mide contando las peticiones que fallaron durante la sincronización.
      const fallos = API.fallos() - fallosAntes;
      if (fallos > 0) {
        UI.showToast(
          'Sincronización incompleta',
          `${fallos} consulta(s) no pudieron completarse. Los datos en pantalla podrían estar desactualizados.`,
          'error',
          6000
        );
      } else {
        UI.showToast('Sincronización completa', 'Todos los fragmentos están actualizados.', 'success');
      }
    } finally {
      boton.classList.remove('btn-loading');
      boton.disabled = false;
      sincronizando = false;
    }
  }

  function registrarEventosGlobales() {
    // Un solo listener atiende todos los clics de navegación y de cierre de modales
    let pulsacionIniciadaEnFondo = false;

    document.addEventListener('mousedown', (e) => {
      pulsacionIniciadaEnFondo = e.target instanceof Element && e.target.classList.contains('modal-overlay');
    });

    document.addEventListener('click', (e) => {
      if (!(e.target instanceof Element)) return;

      // 1. Navegación: barra lateral y cualquier botón con data-navegar="vista"
      const destino = e.target.closest('.nav-item[data-view], [data-navegar]');
      if (destino) {
        navegar(destino.getAttribute('data-view') || destino.getAttribute('data-navegar'));
        return;
      }

      // 2. Botones de cierre de modal (data-close-modal="id")
      const cerrar = e.target.closest('[data-close-modal]');
      if (cerrar) {
        UI.closeModal(cerrar.getAttribute('data-close-modal'));
        return;
      }

      // 3. Clic en el fondo oscuro del modal. Se exige que la pulsación también
      //    haya comenzado en el fondo, para no cerrarlo al terminar de seleccionar
      //    texto con el mouse dentro del formulario.
      if (e.target.classList.contains('modal-overlay') && pulsacionIniciadaEnFondo) {
        UI.closeModal(e.target.id);
      }
    });

    // 4. Menú móvil: botón hamburguesa, fondo oscuro y Escape
    const btnMenu = document.getElementById('btn-menu');
    if (btnMenu) btnMenu.addEventListener('click', () => (menuAbierto() ? cerrarMenu() : abrirMenu()));

    const fondoMenu = document.getElementById('sidebar-backdrop');
    if (fondoMenu) fondoMenu.addEventListener('click', () => cerrarMenu({ devolverFoco: true }));

    document.addEventListener('keydown', (e) => {
      // Si hay un modal abierto, Escape es del modal (lo gestiona ui.js)
      if (e.key === 'Escape' && menuAbierto() && !document.querySelector('.modal-overlay.active')) {
        cerrarMenu({ devolverFoco: true });
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > ANCHO_MENU_MOVIL) cerrarMenu();
    });

    // 5. Botón global de sincronización en Topbar
    const btnSync = document.getElementById('btn-refresh-data');
    if (btnSync) btnSync.addEventListener('click', () => sincronizar(btnSync));

    // La tecla Escape y el foco dentro de los modales los gestiona ui.js
  }

  /**
   * Ajustes de los formularios que dependen de la fecha de hoy.
   */
  function prepararFormularios() {
    const nacimiento = document.getElementById('paciente-nacimiento');
    if (nacimiento) nacimiento.max = UI.hoyISO(); // no se puede nacer en el futuro
  }

  function inicializar() {
    console.log('🚀 Inicializando Sistema BD-CLINICA (Frontend SPA)...');
    registrarEventosGlobales();
    prepararFormularios();

    // El catálogo de sedes se consulta en segundo plano: si falla, la pantalla
    // conserva los valores que trae el HTML.
    if (typeof Sedes !== 'undefined') {
      Sedes.cargar()
        .then(() => Sedes.aplicar())
        .catch((error) => console.warn('[Sedes] Se usarán los valores del HTML:', error.message));
    }

    navegar('dashboard');
    console.log('✅ Frontend SPA listo.');
  }

  return {
    init: inicializar,
    navegar,
    estaIniciada,
    recargarSiIniciada,
    vistaActual: () => vistaActiva
  };
})();

// Iniciar aplicación al cargar el DOM
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
