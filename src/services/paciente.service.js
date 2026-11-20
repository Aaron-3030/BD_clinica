// =====================================================================
// BD-CLINICA · Capa de Servicios (Lógica de Negocio)
// Archivo: src/services/paciente.service.js
// Propósito: Orquestación de TRANSACCIONES ATÓMICAS (ACID) sobre los fragmentos
//            verticales 'paciente_publico' y 'paciente_sensible'
// =====================================================================

const { tx } = require('../config/database');
const pacienteRepo = require('../repositories/paciente.repository');
const sedeRepo = require('../repositories/sede.repository');
const { httpError } = require('../middlewares/validators');

/**
 * Consulta la lista de pacientes según el nivel de visibilidad requerido.
 * @param {boolean} soloPublico - Si es true, retorna solo el fragmento 'paciente_publico'.
 *                                Si es false, realiza el JOIN de reconstrucción vertical.
 */
async function listarPacientes(soloPublico = false) {
  if (soloPublico) {
    return await pacienteRepo.obtenerSoloPublicos();
  }
  return await pacienteRepo.obtenerReconstruidos();
}

/**
 * Obtiene un paciente específico reconstruido por su ID.
 */
async function obtenerPacientePorId(idPaciente) {
  const paciente = await pacienteRepo.obtenerPorId(idPaciente);
  if (!paciente) {
    throw httpError(404, `No se encontró ningún paciente con el ID ${idPaciente}.`);
  }
  return paciente;
}

/**
 * TRANSACCIÓN ATÓMICA DE REGISTRO VERTICAL:
 * Inserta en 'paciente_publico', obtiene el ID generado por la secuencia
 * compartida e inserta en 'paciente_sensible'.
 * 
 * Si cualquiera de los dos INSERT falla (por ejemplo, si el DNI ya existe en el
 * fragmento sensible), la transacción ejecuta ROLLBACK automáticamente y NADA
 * queda registrado a medias (Cumple el requerimiento de transacciones del proyecto).
 */
async function registrarPaciente(payload) {
  // Validar que la sede de registro exista
  const sedeExiste = await sedeRepo.obtenerPorId(payload.id_sede_registro);
  if (!sedeExiste) {
    throw httpError(400, `La sede de registro especificada (${payload.id_sede_registro}) no existe.`);
  }

  // Ejecución atómica controlada por el Pool
  const nuevoId = await tx(async (client) => {
    // 1. Inserción en fragmento público (general)
    const idGenerado = await pacienteRepo.insertarPublico(client, {
      nombres: payload.nombres,
      apellidos: payload.apellidos,
      fecha_nacimiento: payload.fecha_nacimiento,
      sexo: payload.sexo,
      id_sede_registro: payload.id_sede_registro
    });

    // 2. Inserción en fragmento sensible (confidencial) usando el ID obtenido
    await pacienteRepo.insertarSensible(client, idGenerado, {
      dni: payload.dni,
      telefono: payload.telefono,
      correo: payload.correo,
      direccion: payload.direccion,
      grupo_sanguineo: payload.grupo_sanguineo,
      alergias: payload.alergias
    });

    return idGenerado;
  });

  return { id_paciente: nuevoId };
}

/**
 * TRANSACCIÓN ATÓMICA DE ACTUALIZACIÓN VERTICAL:
 * Modifica ambos fragmentos de forma coordinada.
 */
async function actualizarPaciente(idPaciente, payload) {
  // Verificar existencia previa
  await obtenerPacientePorId(idPaciente);

  if (payload.id_sede_registro) {
    const sede = await sedeRepo.obtenerPorId(payload.id_sede_registro);
    if (!sede) throw httpError(400, 'Sede de registro inválida.');
  }

  await tx(async (client) => {
    await pacienteRepo.actualizarPublico(client, idPaciente, {
      nombres: payload.nombres,
      apellidos: payload.apellidos,
      fecha_nacimiento: payload.fecha_nacimiento,
      sexo: payload.sexo,
      id_sede_registro: payload.id_sede_registro
    });

    await pacienteRepo.actualizarSensible(client, idPaciente, {
      dni: payload.dni,
      telefono: payload.telefono,
      correo: payload.correo,
      direccion: payload.direccion,
      grupo_sanguineo: payload.grupo_sanguineo,
      alergias: payload.alergias
    });
  });

  return { ok: true, mensaje: 'Paciente actualizado correctamente en ambos fragmentos.' };
}

/**
 * Eliminación de paciente.
 * Gracias a la integridad referencial configurada con ON DELETE CASCADE,
 * borrar en paciente_publico elimina automáticamente el registro en paciente_sensible.
 */
async function eliminarPaciente(idPaciente) {
  const eliminado = await pacienteRepo.eliminar(idPaciente);
  if (!eliminado) {
    throw httpError(404, `No se pudo eliminar: El paciente ${idPaciente} no existe.`);
  }
  return { ok: true, mensaje: 'Paciente eliminado de ambos fragmentos.' };
}

module.exports = {
  listarPacientes,
  obtenerPacientePorId,
  registrarPaciente,
  actualizarPaciente,
  eliminarPaciente
};
