// =====================================================================
// BD-CLINICA · Cliente HTTP / Consumo de la API REST
// Archivo: public/js/api.js
//
// Qué hace este módulo por el resto del frontend:
//   · Envía las peticiones a /api y convierte los errores en objetos Error
//     con `status`, `data` y un mensaje legible (nunca texto técnico).
//   · Corta las peticiones que no responden (20 s) en vez de dejar la
//     pantalla "cargando" para siempre. Neon puede tardar al despertar.
//   · Une las consultas GET idénticas que están en vuelo al mismo tiempo
//     (al abrir la aplicación varios módulos piden /citas o /pacientes a la
//     vez: se hace UNA sola petición y cada módulo recibe su propia copia).
//   · Lleva la cuenta de las peticiones fallidas para que "Sincronizar"
//     pueda informar si algo falló de verdad.
// =====================================================================

const API = (() => {
  const BASE_URL = '/api';
  const TIEMPO_MAXIMO_MS = 20000;

  const consultasEnVuelo = new Map(); // endpoint -> Promise con los datos originales
  let fallosAcumulados = 0;

  function copiar(datos) {
    if (datos === null || typeof datos !== 'object') return datos;
    return typeof structuredClone === 'function' ? structuredClone(datos) : JSON.parse(JSON.stringify(datos));
  }

  function mensajeParaEstado(status) {
    if (status === 404) return 'El recurso solicitado no existe.';
    if (status === 413) return 'Los datos enviados son demasiado grandes.';
    if (status === 502 || status === 503 || status === 504) {
      return 'El servidor o la base de datos en la nube no están disponibles en este momento. Inténtalo de nuevo en unos segundos.';
    }
    if (status >= 500) return 'Ocurrió un error interno en el servidor.';
    return `La solicitud no pudo completarse (HTTP ${status}).`;
  }

  function registrarFallo(metodo, endpoint, error) {
    fallosAcumulados += 1;
    const detalle = `[API] ${metodo} ${endpoint} -> ${error.status === 0 ? 'sin respuesta' : error.status}: ${error.message}`;
    // Los errores del usuario (4xx) son esperables: se avisan con menos ruido que los del servidor
    if (error.status >= 500 || error.status === 0) console.error(detalle);
    else console.warn(detalle);
  }

  /**
   * Ejecuta una petición HTTP y devuelve los datos ya convertidos desde JSON.
   * Lanza un Error con: status (0 = sin respuesta), data (cuerpo del error),
   * detalles (lista de errores de validación, si la hay).
   */
  async function ejecutar(endpoint, opciones = {}) {
    const metodo = opciones.method || 'GET';
    const { headers, ...resto } = opciones;

    // Los encabezados propios se COMBINAN con los de la petición (antes se pisaban)
    const config = {
      ...resto,
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', ...headers }
    };
    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }

    const control = new AbortController();
    const temporizador = setTimeout(() => control.abort(), TIEMPO_MAXIMO_MS);

    let respuesta;
    let texto;
    try {
      respuesta = await fetch(`${BASE_URL}${endpoint}`, { ...config, signal: control.signal });
      texto = await respuesta.text();
    } catch (err) {
      const error = new Error(err.name === 'AbortError'
        ? 'El servidor tardó demasiado en responder. Si la base de datos en la nube estaba inactiva, espera unos segundos e inténtalo de nuevo.'
        : 'No se pudo conectar con el servidor. Verifica que la aplicación esté en ejecución.');
      error.status = 0;
      error.data = null;
      registrarFallo(metodo, endpoint, error);
      throw error;
    } finally {
      clearTimeout(temporizador);
    }

    let datos = null;
    try {
      datos = texto ? JSON.parse(texto) : null;
    } catch (err) {
      datos = null; // El cuerpo no era JSON (por ejemplo, una página de error de un proxy)
    }

    if (!respuesta.ok) {
      const error = new Error((datos && datos.error) || mensajeParaEstado(respuesta.status));
      error.status = respuesta.status;
      error.data = datos;
      error.detalles = datos && Array.isArray(datos.detalles) ? datos.detalles : undefined;
      registrarFallo(metodo, endpoint, error);
      throw error;
    }

    if (datos === null) {
      const error = new Error('El servidor devolvió una respuesta que no se pudo interpretar.');
      error.status = respuesta.status;
      error.data = null;
      registrarFallo(metodo, endpoint, error);
      throw error;
    }

    return datos;
  }

  /**
   * GET con unión de consultas idénticas simultáneas.
   * Cada llamador recibe su propia copia de los datos, así que puede
   * ordenarlos o modificarlos sin afectar a los demás.
   */
  function get(endpoint) {
    if (!consultasEnVuelo.has(endpoint)) {
      const consulta = ejecutar(endpoint, { method: 'GET' })
        .finally(() => consultasEnVuelo.delete(endpoint));
      consultasEnVuelo.set(endpoint, consulta);
    }
    return consultasEnVuelo.get(endpoint).then(copiar);
  }

  /**
   * Arma una ruta con parámetros de consulta, omitiendo los vacíos.
   *   API.url('/citas', { id_sede: 2, estado: '', limit: 5 }) -> '/citas?id_sede=2&limit=5'
   */
  function url(endpoint, parametros = {}) {
    const partes = Object.entries(parametros)
      .filter(([, valor]) => valor !== undefined && valor !== null && String(valor).trim() !== '')
      .map(([clave, valor]) => `${encodeURIComponent(clave)}=${encodeURIComponent(String(valor).trim())}`);
    return partes.length > 0 ? `${endpoint}?${partes.join('&')}` : endpoint;
  }

  return {
    get,
    post: (endpoint, body) => ejecutar(endpoint, { method: 'POST', body }),
    put: (endpoint, body) => ejecutar(endpoint, { method: 'PUT', body }),
    delete: (endpoint) => ejecutar(endpoint, { method: 'DELETE' }),
    url,
    /** Total de peticiones fallidas desde que se abrió la página. */
    fallos: () => fallosAcumulados
  };
})();
