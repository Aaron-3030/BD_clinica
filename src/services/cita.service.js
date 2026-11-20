// =====================================================================
// BD-CLINICA · Capa de Servicios (Lógica de Negocio)
// Archivo: src/services/cita.service.js
// Propósito: Reglas de negocio y ENRUTAMIENTO DINÁMICO de citas hacia los fragmentos
//            horizontales correspondientes según la sede de atención (id_sede)
// =====================================================================

const citaRepo = require('../repositories/cita.repository');
const medicoRepo = require('../repositories/medico.repository');
const pacienteRepo = require('../repositories/paciente.repository');
const { httpError } = require('../middlewares/validators');

/**
 * Consulta todas las citas consolidadas mediante la vista de unión de fragmentos.
 * (Demuestra la completitud del particionamiento horizontal).
 */
async function listarCitas() {
  return await citaRepo.obtenerTodas();
}

/**
 * REGISTRO EN FRAGMENTO HORIZONTAL:
 * 1. Resuelve el nombre de la tabla de destino mediante la lista blanca fija.
 * 2. Verifica la coherencia de negocio: que el médico pertenezca a la misma sede de la cita.
 * 3. Ejecuta la inserción en la tabla particionada (cita_ica, cita_lima o cita_arequipa).
 */
async function registrarCita(payload) {
  // 1. Resolver el fragmento de destino de forma segura
  const nombreTabla = citaRepo.obtenerNombreTablaPorSede(payload.id_sede);
  if (!nombreTabla) {
    throw httpError(400, `La sede ${payload.id_sede} no cuenta con un fragmento horizontal configurado.`);
  }

  // 2. Validar que el paciente exista
  const paciente = await pacienteRepo.obtenerPorId(payload.id_paciente);
  if (!paciente) {
    throw httpError(404, `El paciente con ID ${payload.id_paciente} no está registrado.`);
  }

  // 3. Validar que el médico exista y pertenezca a la sede de la cita
  const medico = await medicoRepo.obtenerPorId(payload.id_medico);
  if (!medico) {
    throw httpError(404, `El médico con ID ${payload.id_medico} no existe.`);
  }
  if (medico.id_sede !== Number(payload.id_sede)) {
    throw httpError(400, `Inconsistencia de fragmentación: El médico ${medico.nombres} pertenece a la sede ${medico.id_sede}, pero la cita se solicitó para la sede ${payload.id_sede}.`);
  }

  // 4. Inserción en el fragmento correspondiente
  const idCita = await citaRepo.insertarEnFragmento(nombreTabla, {
    id_paciente: payload.id_paciente,
    id_medico: payload.id_medico,
    id_sede: Number(payload.id_sede),
    fecha_hora: payload.fecha_hora,
    motivo: payload.motivo
  });

  return {
    id_cita: idCita,
    fragmento: nombreTabla,
    mensaje: `Cita asignada y guardada exitosamente en el fragmento horizontal [${nombreTabla}].`
  };
}

/**
 * Actualiza los datos modificables de una cita (fecha_hora, motivo, estado).
 * Localiza la cita recorriendo los fragmentos activos.
 */
async function actualizarCita(idCita, payload) {
  const fragmentoAfectado = await citaRepo.ejecutarEnFragmentoActivo(async (tabla) => {
    return await citaRepo.actualizarEnFragmento(tabla, idCita, {
      fecha_hora: payload.fecha_hora,
      motivo: payload.motivo,
      estado: payload.estado
    });
  });

  if (!fragmentoAfectado) {
    throw httpError(404, `No se encontró ninguna cita con el ID ${idCita} en ninguno de los fragmentos horizontales.`);
  }

  return {
    ok: true,
    fragmento: fragmentoAfectado,
    mensaje: `Cita ${idCita} actualizada en su fragmento [${fragmentoAfectado}].`
  };
}

/**
 * Elimina una cita de su fragmento correspondiente.
 */
async function eliminarCita(idCita) {
  const fragmentoAfectado = await citaRepo.ejecutarEnFragmentoActivo(async (tabla) => {
    return await citaRepo.eliminarEnFragmento(tabla, idCita);
  });

  if (!fragmentoAfectado) {
    throw httpError(404, `No se encontró la cita ${idCita} para eliminar.`);
  }

  return {
    ok: true,
    fragmento: fragmentoAfectado,
    mensaje: `Cita ${idCita} eliminada exitosamente del fragmento [${fragmentoAfectado}].`
  };
}

module.exports = {
  listarCitas,
  registrarCita,
  actualizarCita,
  eliminarCita
};
