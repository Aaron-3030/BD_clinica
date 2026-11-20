// =====================================================================
// BD-CLINICA · Capa de Repositorios (Acceso a Datos)
// Archivo: src/repositories/medico.repository.js
// Propósito: Consultas SQL sobre la tabla catálogo 'medico' y filtros por sede
// =====================================================================

const { query } = require('../config/database');

/**
 * Obtiene la lista completa de médicos con nombres concatenados y sede asignada.
 * @returns {Promise<Array>}
 */
async function obtenerTodos() {
  const sql = `
    SELECT id_medico, 
           nombres || ' ' || apellidos AS nombre, 
           especialidad, 
           id_sede 
    FROM medico 
    ORDER BY id_medico ASC
  `;
  const { rows } = await query(sql);
  return rows;
}

/**
 * Obtiene únicamente los médicos que pertenecen a una sede específica.
 * @param {number} idSede
 * @returns {Promise<Array>}
 */
async function obtenerPorSede(idSede) {
  const sql = `
    SELECT id_medico, 
           nombres || ' ' || apellidos AS nombre, 
           especialidad, 
           id_sede 
    FROM medico 
    WHERE id_sede = $1 
    ORDER BY id_medico ASC
  `;
  const { rows } = await query(sql, [idSede]);
  return rows;
}

/**
 * Busca un médico específico por su ID.
 * @param {number} idMedico
 * @returns {Promise<Object|null>}
 */
async function obtenerPorId(idMedico) {
  const sql = `
    SELECT id_medico, nombres, apellidos, especialidad, id_sede 
    FROM medico 
    WHERE id_medico = $1
  `;
  const { rows } = await query(sql, [idMedico]);
  return rows[0] || null;
}

module.exports = {
  obtenerTodos,
  obtenerPorSede,
  obtenerPorId
};
