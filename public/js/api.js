// =====================================================================
// BD-CLINICA · Cliente HTTP / Consumo de la API REST
// Archivo: public/js/api.js
// =====================================================================

const API = (() => {
  const BASE_URL = '/api';

  async function request(endpoint, options = {}) {
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };

    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }

    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, config);
      let data = null;

      try {
        data = await response.json();
      } catch (err) {
        data = { error: 'Respuesta no válida del servidor.' };
      }

      if (!response.ok) {
        const errorMsg = data?.error || `Error en la solicitud HTTP (${response.status})`;
        const error = new Error(errorMsg);
        error.status = response.status;
        error.data = data;
        throw error;
      }

      return data;
    } catch (error) {
      console.error(`[API ERROR] ${options.method || 'GET'} ${endpoint}:`, error);
      throw error;
    }
  }

  return {
    get: (endpoint) => request(endpoint, { method: 'GET' }),
    post: (endpoint, body) => request(endpoint, { method: 'POST', body }),
    put: (endpoint, body) => request(endpoint, { method: 'PUT', body }),
    delete: (endpoint) => request(endpoint, { method: 'DELETE' })
  };
})();
