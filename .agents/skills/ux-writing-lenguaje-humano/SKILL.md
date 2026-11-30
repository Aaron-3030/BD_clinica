---
name: ux-writing-lenguaje-humano
description: Directrices de UX Writing y tono comunicacional para interfaces clínicas en español. Sustituye tecnicismos de base de datos por lenguaje cotidiano, claro y orientado a la acción.
---

# Skill: UX Writing y Lenguaje Humano para Interfaces Clínicas

Esta skill establece las pautas para transformar una interfaz técnica o basada en bases de datos en una experiencia clínica humana, empática, comprensible y orientada a la acción para pacientes, médicos y personal administrativo.

---

## 1. Principio Fundamental
**La interfaz habla en el idioma de las personas, no en el idioma del motor de base de datos.**
El usuario final nunca debe ser expuesto a nombres de tablas (`paciente_publico`, `cita_ica`), nombres de columnas (`id_sede`, `id_paciente`), códigos SQL (`23505`, `23514`) ni jerga técnica (`UNION ALL`, `JOIN`).

---

## 2. Diccionario de Traducción Técnica a Humana

| Concepto Técnico / BD | Expresión Humana Recomendada | Contexto de Uso |
|---|---|---|
| `id_paciente` | **Código de paciente** o **Paciente** | Tablas y tarjetas |
| `id_cita` | **N.° de Cita** o **Cita médica** | Fichas y listados |
| `id_sede` / `id_sede_registro` | **Sede de atención** o **¿Dónde te atenderás?** | Selectores y formularios |
| `id_medico` | **Médico especialista** o **¿Quién te atenderá?** | Formularios de cita |
| `motivo` | **Motivo de la consulta** o **¿Qué molestia presentas?** | Formulario de agendamiento |
| `fecha_hora` | **Fecha y hora de la cita** | Planificación de consultas |
| `paciente_publico` | **Datos de identificación** o **Filiación básica** | Formularios y pasos guiados |
| `paciente_sensible` | **Contacto y antecedentes médicos** | Ficha privada del paciente |
| `v_cita (UNION ALL)` | **Citas consolidadas de todas las sedes** | Títulos de panel |
| `v_paciente (JOIN)` | **Ficha completa del paciente** | Ficha clínica unificada |
| `paridad_vertical_exacta` | **Sincronización de registros al 100%** | Monitores y métricas |

---

## 3. Pautas de Redacción para Botones y Acciones

1. **Verbos directos en infinitivo o primera persona**:
   - ❌ *Nuevo*, *Enviar*, *Submit*, *OK*
   - ✅ *Agendar cita médica*, *Registrar nuevo paciente*, *Ver ficha completa*, *Guardar cambios*, *Reprogramar horario*
2. **Claridad sobre consecuencias**:
   - ❌ *Eliminar*
   - ✅ *Cancelar cita*, *Eliminar paciente y antecedentes*
3. **Botones secundarios amables**:
   - *Volver atrás*, *Cerrar ficha*, *Descartar cambios*

---

## 4. Mensajes de Error Empáticos y Resolutivos

Cada mensaje de error debe explicar **qué ocurrió** en lenguaje simple y **qué puede hacer el usuario** para solucionarlo:

- **Conflicto de unicidad (DNI repetido / 23505):**
  - ❌ *Error 23505: duplicate key value violates unique constraint uq_paciente_sensible_dni*
  - ✅ *Este número de DNI ya está registrado a nombre de otro paciente. Por favor, verifica el documento o búscalo en el listado.*
- **Médico ocupado en el mismo horario:**
  - ❌ *Constraint violation: doctor unavailable at schedule*
  - ✅ *El especialista seleccionado ya tiene una consulta reservada a esa hora. Por favor, elige otro horario disponible.*
- **Médico no asignado a la sede:**
  - ❌ *Inconsistencia de fragmentación horizontal en id_sede*
  - ✅ *El médico seleccionado atiende en otra sede. Selecciona un profesional disponible en esta clínica.*
- **Campos faltantes:**
  - ❌ *Validation error: fields missing*
  - ✅ *Por favor completa los siguientes campos obligatorios para continuar: [Nombre, Teléfono].*

---

## 5. Microcopia en Formularios (Ayudas y Placeholders)

- En campos de DNI: *Escribe los 8 dígitos del documento de identidad.*
- En teléfono: *Teléfono celular de contacto para confirmación.*
- En alergias: *Indica alergias conocidas a medicamentos (ej. Penicilina) o escribe "Ninguna".*
- En motivo: *Describe brevemente la razón de la consulta médica.*
