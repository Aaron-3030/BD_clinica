// =====================================================================
// BD-CLINICA · Capa de Middlewares
// Archivo: src/middlewares/validators.js
// Propósito: Sanitización y validación estricta de datos de entrada y parámetros
// =====================================================================

// Constantes de dominio de la clínica
const SEDES_VALIDAS = [1, 2, 3];
const SEXOS_VALIDOS = ['M', 'F'];
const ESTADOS_CITA = ['PROGRAMADA', 'ATENDIDA', 'CANCELADA'];
const GRUPOS_SANGUINEOS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
const REGEX_DNI = /^[0-9]{8}$/;
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Crea un objeto Error con un código de estado HTTP asignado.
 */
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

/**
 * Valida que un valor recibido sea un identificador numérico entero y positivo.
 * @param {any} valor - Valor a validar
 * @param {string} nombreCampo - Nombre del parámetro para el mensaje descriptivo
 * @returns {number} - El ID convertido a número entero
 */
function validarId(valor, nombreCampo = 'ID') {
  const num = Number(valor);
  if (!Number.isInteger(num) || num <= 0) {
    throw httpError(400, `El ${nombreCampo} proporcionado no es un identificador válido (debe ser un número entero positivo).`);
  }
  return num;
}

/**
 * Middleware para validar parámetros de ruta (:id, :sedeId)
 */
function validarParamId(nombreParam, etiqueta = 'ID') {
  return (req, res, next) => {
    try {
      req.params[nombreParam] = validarId(req.params[nombreParam], etiqueta);
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Sanitiza cadenas de texto eliminando espacios sobrantes.
 */
function sanitizarString(valor) {
  return typeof valor === 'string' ? valor.trim() : valor;
}

/**
 * Convierte strings vacíos en valores nulos (null) de base de datos.
 */
function sanitizarNulo(valor) {
  if (valor === '' || valor === undefined || valor === null) return null;
  return typeof valor === 'string' ? valor.trim() : valor;
}

/**
 * Valida los datos requeridos y formatos para el registro/actualización de pacientes.
 * Cumple con las restricciones de paciente_publico y paciente_sensible.
 */
function validarPacientePayload(body, esActualizacion = false) {
  const errores = [];

  // Campos obligatorios en creación
  const camposObligatorios = ['nombres', 'apellidos', 'fecha_nacimiento', 'sexo', 'id_sede_registro', 'dni'];
  if (!esActualizacion) {
    for (const campo of camposObligatorios) {
      const v = body[campo];
      if (v === undefined || v === null || (typeof v === 'string' && v.trim() === '')) {
        errores.push(`Falta el campo obligatorio: ${campo}`);
      }
    }
  }

  // Si hay errores de campos faltantes, lanzar 400
  if (errores.length > 0) {
    throw httpError(400, errores.join('. '));
  }

  // Validación de formatos
  if (body.dni !== undefined) {
    const dniLimpio = sanitizarString(body.dni);
    if (!REGEX_DNI.test(dniLimpio)) {
      throw httpError(400, 'El DNI debe tener exactamente 8 dígitos numéricos.');
    }
  }

  if (body.sexo !== undefined && !SEXOS_VALIDOS.includes(body.sexo)) {
    throw httpError(400, `El sexo debe ser 'M' (Masculino) o 'F' (Femenino).`);
  }

  if (body.id_sede_registro !== undefined) {
    const sedeNum = Number(body.id_sede_registro);
    if (!SEDES_VALIDAS.includes(sedeNum)) {
      throw httpError(400, `La sede de registro no es válida (debe ser 1: Ica, 2: Lima o 3: Arequipa).`);
    }
  }

  if (body.correo && !REGEX_EMAIL.test(sanitizarString(body.correo))) {
    throw httpError(400, 'El formato del correo electrónico es inválido.');
  }

  if (body.grupo_sanguineo && !GRUPOS_SANGUINEOS.includes(body.grupo_sanguineo)) {
    throw httpError(400, `Grupo sanguíneo no permitido. Válidos: ${GRUPOS_SANGUINEOS.join(', ')}.`);
  }

  // Retornar payload sanitizado
  return {
    nombres: sanitizarString(body.nombres),
    apellidos: sanitizarString(body.apellidos),
    fecha_nacimiento: body.fecha_nacimiento || null,
    sexo: body.sexo || null,
    id_sede_registro: (body.id_sede_registro !== undefined && body.id_sede_registro !== null) ? Number(body.id_sede_registro) : null,
    dni: sanitizarString(body.dni),
    telefono: sanitizarNulo(body.telefono),
    correo: sanitizarNulo(body.correo),
    direccion: sanitizarNulo(body.direccion),
    grupo_sanguineo: sanitizarNulo(body.grupo_sanguineo),
    alergias: sanitizarNulo(body.alergias)
  };
}

/**
 * Valida los datos requeridos para registrar o editar una cita.
 */
function validarCitaPayload(body, esActualizacion = false) {
  if (!esActualizacion) {
    const campos = ['id_paciente', 'id_medico', 'id_sede', 'fecha_hora', 'motivo'];
    for (const c of campos) {
      if (body[c] === undefined || body[c] === null || (typeof body[c] === 'string' && body[c].trim() === '')) {
        throw httpError(400, `Falta el campo obligatorio para la cita: ${c}`);
      }
    }
    validarId(body.id_paciente, 'ID de paciente');
    validarId(body.id_medico, 'ID de médico');
    const sedeId = Number(body.id_sede);
    if (!SEDES_VALIDAS.includes(sedeId)) {
      throw httpError(400, 'La sede de la cita debe ser 1 (Ica), 2 (Lima) o 3 (Arequipa).');
    }
  }

  if (body.fecha_hora && isNaN(Date.parse(body.fecha_hora))) {
    throw httpError(400, 'La fecha y hora de la cita son inválidas.');
  }

  if (body.estado !== undefined && !ESTADOS_CITA.includes(body.estado)) {
    throw httpError(400, `Estado no permitido. Debe ser: ${ESTADOS_CITA.join(', ')}.`);
  }

  return {
    id_paciente: body.id_paciente ? Number(body.id_paciente) : null,
    id_medico: body.id_medico ? Number(body.id_medico) : null,
    id_sede: body.id_sede ? Number(body.id_sede) : null,
    fecha_hora: body.fecha_hora || null,
    motivo: sanitizarString(body.motivo),
    estado: body.estado !== undefined ? body.estado : (esActualizacion ? null : 'PROGRAMADA')
  };
}

module.exports = {
  validarId,
  validarParamId,
  sanitizarString,
  sanitizarNulo,
  validarPacientePayload,
  validarCitaPayload,
  httpError,
  SEDES_VALIDAS,
  SEXOS_VALIDOS,
  ESTADOS_CITA,
  GRUPOS_SANGUINEOS
};
