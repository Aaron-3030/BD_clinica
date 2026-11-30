// =====================================================================
// BD-CLINICA · Capa de Repositorios (Acceso a Datos)
// Archivo: src/repositories/medico.repository.js
// Propósito: Consultas SQL sobre la tabla catálogo 'medico' y filtros por sede
//
// Contrato de datos (lo que consume el frontend):
//   obtenerTodos / obtenerPorSede -> { id_medico, nombre, especialidad, id_sede, sede_nombre }
//   obtenerPorId                  -> { id_medico, nombres, apellidos, nombre, especialidad, id_sede, sede_nombre }
//   ("nombre" es "nombres apellidos" ya concatenado)
// =====================================================================

const { query } = require('../config/database');

/**
 * Obtiene la lista completa de médicos con nombres concatenados y sede asignada.
 * @returns {Promise<Array>}
 */
async function obtenerTodos() {
  const sql = `
    SELECT m.id_medico,
           m.nombres || ' ' || m.apellidos AS nombre,
           m.especialidad,
           m.id_sede,
           s.nombre AS sede_nombre
    FROM medico m
    JOIN sede s ON s.id_sede = m.id_sede
    ORDER BY m.id_medico ASC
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
    SELECT m.id_medico,
           m.nombres || ' ' || m.apellidos AS nombre,
           m.especialidad,
           m.id_sede,
           s.nombre AS sede_nombre
    FROM medico m
    JOIN sede s ON s.id_sede = m.id_sede
    WHERE m.id_sede = $1
    ORDER BY m.id_medico ASC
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
    SELECT m.id_medico, m.nombres, m.apellidos,
           m.nombres || ' ' || m.apellidos AS nombre,
           m.especialidad, m.id_sede,
           s.nombre AS sede_nombre
    FROM medico m
    JOIN sede s ON s.id_sede = m.id_sede
    WHERE m.id_medico = $1
  `;
  const { rows } = await query(sql, [idMedico]);
  return rows[0] || null;
}

module.exports = {
  obtenerTodos,
  obtenerPorSede,
  obtenerPorId
};
