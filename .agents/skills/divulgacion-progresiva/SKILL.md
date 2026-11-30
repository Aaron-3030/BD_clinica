---
name: divulgacion-progresiva
description: Patrones de interfaz para reducir la carga cognitiva mediante divulgación progresiva (Progressive Disclosure). Máximo 3 a 4 datos por tarjeta/fila, paneles laterales para detalles y steppers en formularios.
---

# Skill: Divulgación Progresiva (Progressive Disclosure)

Esta skill define cómo estructurar la información en la aplicación clínica para evitar la sobrecarga cognitiva del usuario, priorizando lo esencial a primera vista y revelando el detalle solo cuando se solicita intencionalmente.

---

## 1. La Regla de los 3 a 4 Datos Esenciales

En vistas principales (tablas resumen, tarjetas del dashboard, listados rápidos), cada elemento debe presentar **únicamente entre 3 y 4 datos prioritarios** para una lectura rápida:

### A. Para Pacientes (Vista Principal):
1. **Identidad del paciente:** Nombres y apellidos (con avatar o iniciales).
2. **Sede de atención:** Insignia de la sede donde se atiende.
3. **Edad / Nacimiento:** Edad calculada o fecha en formato legible.
4. **Acción principal:** Botón claro *"Ver ficha completa"*.
*(Datos como DNI, dirección, teléfono, grupo sanguíneo y alergias NO saturan la tabla principal; se revelan en la ficha detallada).*

### B. Para Citas Médicas (Vista Principal):
1. **Paciente y Especialista:** Quién consulta y con quién se atiende.
2. **Fecha y Hora:** Cuándo se realizará la atención.
3. **Sede / Consultorio:** Dónde se llevará a cabo.
4. **Estado:** Insignia visual clara (Programada, Atendida, Cancelada).

---

## 2. Paneles Laterales Desplegables (*Drawers*) y Fichas en Capas

- **Ficha del Paciente:** Al hacer clic en un paciente o presionar *"Ver ficha"*, se abre un panel lateral o modal enfocado que expone:
  - Pestaña / Sección 1: *Datos de Identificación y Contacto* (DNI, Teléfono, Correo, Dirección).
  - Pestaña / Sección 2: *Ficha Médica* (Grupo sanguíneo, Alergias, Observaciones clínicas).
  - Pestaña / Sección 3: *Historial de Consultas*.
- Esto mantiene las pantallas principales limpias y libres de 10 columnas apretadas en tablas interminables.

---

## 3. Formularios Guiados en Pasos Cortos (*Steppers*)

Los formularios con múltiples campos (como el alta de pacientes o la programación de citas) se dividen en **pasos cortos y digeribles (2 a 3 pasos máximo)**:

### Ejemplo: Registro de Paciente en 2 Pasos
- **Paso 1: ¿Quién es el paciente? (Datos Personales)**
  - Nombres, Apellidos, Fecha de nacimiento, Sexo y Sede de registro.
  - Botón: *"Continuar a datos de contacto →"*
- **Paso 2: Contacto y Antecedentes Clínicos**
  - Documento de identidad (DNI), Teléfono, Correo, Dirección, Grupo sanguíneo y Alergias.
  - Botones: *"← Volver"* y *"Completar registro clínico"*.

### Ejemplo: Agendamiento de Citas en 2 Pasos
- **Paso 1: ¿Dónde y con quién?**
  - Selección de paciente, sede de atención y médico especialista asignado.
- **Paso 2: ¿Cuándo y motivo?**
  - Selección de fecha y hora, motivo de consulta médica y confirmación.

---

## 4. Acordeones y Secciones Colapsables
En paneles de monitoreo técnico o vistas complejas, las secciones explicativas o avanzadas (como esquemas de fragmentación o demostradores de base de datos) deben permanecer agrupadas de forma ordenada o colapsadas por defecto, permitiendo al evaluador expandirlas con un clic.
