---
title: "BD-CLINICA · Mapeo de Arquitectura y Sistema Distribuido"
tags:
  - base-de-datos-2
  - arquitectura-software
  - postgresql
  - neon-cloud
  - fragmentacion
  - express
  - nodejs
date: 2026-11-14
autor: "Equipo BD-CLINICA (UTP Ica)"
status: "En desarrollo - Fase Backend"
---

# 🏥 BD-CLINICA · Mapeo de Arquitectura y Sistema

> [!info] Propósito de este documento
> Este archivo sirve como **mapa conceptual y técnico en Obsidian** para documentar, rastrear y auditar cada módulo implementado en el proyecto final de **Base de Datos II (UTP Ica, 2026)**.

---

## 🧭 1. Problema de Negocio y Solución Distribuida

### ❌ El Problema
1. **Privacidad médica vulnerada:** En un modelo centralizado monolitico, el personal de recepción accede innecesariamente a datos sensibles (DNI, diagnóstico, grupo sanguíneo, alergias) al registrar pacientes.
2. **Cuellos de botella geográficos:** Las citas de la sede Ica colisionan en la misma tabla física con las de Lima y Arequipa, degradando el rendimiento de lectura/escritura y eliminando la autonomía local.

### 💡 La Solución con Fragmentación
- **Fragmentación Vertical (Pacientes):** Separación en `paciente_publico` (recepción) y `paciente_sensible` (médico/privado), unidas por la clave primaria `id_paciente`.
- **Fragmentación Horizontal (Citas):** Partición física por sede (`id_sede`) en `cita_ica`, `cita_lima` y `cita_arequipa`, con restricciones `CHECK` que imponen disyunción matemática.

```mermaid
flowchart TD
    subgraph RedDeClinicas["🏥 Red de Clínicas (Ica, Lima, Arequipa)"]
        BD[("PostgreSQL en Neon Cloud")]
    end

    subgraph FragVertical["🛡️ Fragmentación Vertical (Pacientes)"]
        P_PUB["paciente_publico\n(nombres, fecha_nac, sexo, sede)"]
        P_SEN["paciente_sensible\n(dni, correo, tel, g_sanguineo, alergias)"]
        P_PUB <-->|"PK compartida: id_paciente\n(Reconstrucción con JOIN)"| P_SEN
    end

    subgraph FragHorizontal["📍 Fragmentación Horizontal (Citas)"]
        C_ICA["cita_ica\nCHECK (id_sede = 1)"]
        C_LIM["cita_lima\nCHECK (id_sede = 2)"]
        C_AQP["cita_arequipa\nCHECK (id_sede = 3)"]
        C_ICA & C_LIM & C_AQP -->|"Completitud\n(UNION ALL)"| V_CITA["v_cita (Vista Global)"]
    end

    BD --> FragVertical
    BD --> FragHorizontal
```

---

## 🏛️ 2. Arquitectura de Software por Capas (Backend)

El backend se organiza en capas estrictas desacopladas para garantizar atomicidad transaccional y transparencia en la sustentación:

```mermaid
graph TD
    Client["🌐 Cliente Web / Frontend"] -->|"HTTP / REST (JSON)"| Routes["🔀 Capa de Rutas (routes/)"]
    
    subgraph Middlewares["🛡️ Middlewares"]
        Val["Validadores (Zod / Regex)"]
        Sec["Cabeceras Seguridad (Anti-XSS/Sniffing)"]
        Err["Manejador Central de Errores"]
    end
    
    Routes --> Middlewares
    Middlewares --> Controllers["🎮 Capa Controladores (controllers/)"]
    
    Controllers -->|"Llama caso de uso"| Services["⚙️ Capa Servicios (services/)\n• Transacciones ACID (BEGIN/COMMIT/ROLLBACK)\n• Enrutamiento por Lista Blanca"]
    
    Services -->|"Consultas SQL específicas"| Repositories["📦 Capa Repositorios (repositories/)\n• SQL directo por fragmento\n• Aislamiento de consultas"]
    
    Repositories -->|"Pool de conexiones SSL"| NeonDB[("🐘 PostgreSQL (Neon Cloud)")]
```

---

## 🗺️ 3. Mapa de Componentes del Backend (`src/`)

| Capa | Archivo | Responsabilidad / Descripción | Estado |
|---|---|---|:---:|
| **Config** | `src/config/database.js` | Inicialización del pool `pg`, soporte SSL Neon, timeout y parsers de fecha (`DATE`, `TIMESTAMP`). | ✅ Implementado |
| **Middlewares** | `src/middlewares/security-headers.js` | Deshabilita `X-Powered-By`, inyecta `nosniff`, `DENY` y CSP. | ✅ Implementado |
| **Middlewares** | `src/middlewares/validators.js` | Sanitización (`trim`), validación de DNI (8 dígitos), sexo (`M/F`), IDs numéricos y sedes. | ✅ Implementado |
| **Middlewares** | `src/middlewares/error-handler.js` | Mapeo de códigos de error PostgreSQL (`23505`, `23503`, `23514`, `23502`) a HTTP 400/409/500. | ✅ Implementado |
| **Repositorios**| `src/repositories/sede.repository.js` | Consultas sobre el catálogo de sedes (`id_sede`, `nombre`). | ✅ Implementado |
| **Repositorios**| `src/repositories/medico.repository.js` | Consultas de médicos y filtrado por sede de atención. | ✅ Implementado |
| **Repositorios**| `src/repositories/paciente.repository.js` | Operaciones CRUD sobre `paciente_publico` y `paciente_sensible`. | ✅ Implementado |
| **Repositorios**| `src/repositories/cita.repository.js` | Operaciones CRUD dinámicas sobre `cita_ica`, `cita_lima`, `cita_arequipa` usando lista blanca. | ✅ Implementado |
| **Repositorios**| `src/repositories/distribucion.repository.js` | Conteos de filas en vivo por fragmento para el dashboard. | ✅ Implementado |
| **Servicios**   | `src/services/sede.service.js` | Lógica de consulta y validación de sedes. | ✅ Implementado |
| **Servicios**   | `src/services/medico.service.js` | Lógica de médicos y filtro por sede. | ✅ Implementado |
| **Servicios**   | `src/services/paciente.service.js` | **Transacción vertical:** Inserta en público, recupera ID generado e inserta en sensible (`BEGIN/COMMIT/ROLLBACK`). | ✅ Implementado |
| **Servicios**   | `src/services/cita.service.js` | **Enrutamiento horizontal:** Determina la tabla según `id_sede` e invoca repositorio. Búsqueda y actualización multi-fragmento. | ✅ Implementado |
| **Servicios**   | `src/services/distribucion.service.js` | Consolida métricas y estadísticas de la fragmentación para el frontend. | ✅ Implementado |
| **Controladores**| `src/controllers/*.controller.js` | Reciben `req`, validan entradas, invocan el servicio y retornan respuestas JSON con códigos HTTP estándar (200, 201, 400, 404, 409). | ✅ Implementado |
| **Rutas**       | `src/routes/*.routes.js` | Definición modular de endpoints REST (`/api/sedes`, `/api/medicos`, `/api/pacientes`, `/api/citas`, `/api/distribucion`). | ✅ Implementado |
| **App**         | `src/app.js` | Ensambla Express, middlewares de seguridad, CORS/cabeceras, estáticos SPA, health-check y *graceful shutdown*. | ✅ Implementado |

---

## 🎨 3.1. Mapa de Componentes del Frontend SPA (`public/`)

| Capa | Archivo | Responsabilidad / Descripción | Estado |
|---|---|---|:---:|
| **Semántica HTML** | `public/index.html` | Estructura semántica SPA: Sidebar, 4 Vistas interactivas, modales de CRUD y contenedor de Toasts. | ✅ Implementado |
| **Estilos Base** | `public/css/reset.css` | Reseteo y normalización moderna de márgenes, box-sizing y tipografía. | ✅ Implementado |
| **Tokens Visuales** | `public/css/variables.css` | Paleta de colores clínicos (Slate/Cyan/Teal), temas por sede (Ica, Lima, Arequipa) y variables tipográficas. | ✅ Implementado |
| **Diseño y Layout** | `public/css/styles.css` | Estilos responsivos, tarjetas KPI, barras de porcentaje de fragmentos, tablas con insignias y modales blur. | ✅ Implementado |
| **Cliente HTTP** | `public/js/api.js` | Módulo encapsulado `API.get`, `post`, `put`, `delete` con manejo y tipado de errores de red. | ✅ Implementado |
| **UI & Notificaciones** | `public/js/ui.js` | Controlador de Toasts flotantes, modales, alertas de confirmación y formateadores de fechas y sedes. | ✅ Implementado |
| **Dashboard** | `public/js/modules/dashboard.js` | Cálculo en vivo de KPIs, barras visuales de distribución horizontal y tabla de últimas citas. | ✅ Implementado |
| **Pacientes** | `public/js/modules/pacientes.js` | Buscador en vivo, alternancia visual "Reconstruido (JOIN)" vs "Solo Público", altas atómicas y borrado. | ✅ Implementado |
| **Citas Médicas** | `public/js/modules/citas.js` | Filtros por sede (UNION) y estado, selector dinámico de médicos por sede y agendamiento horizontal. | ✅ Implementado |
| **Monitor Técnico** | `public/js/modules/distribucion.js` | Tabla de auditoría física de fragmentos y simulador interactivo de transacciones ACID con `ROLLBACK`. | ✅ Implementado |
| **Orquestador SPA** | `public/js/main.js` | Inicializador `window.App`, enrutamiento de pestañas, atajos de teclado y sincronización en tiempo real. | ✅ Implementado |

---

## 📋 4. Plan de Implementación por Fases

- [x] **Paso 0:** Limpieza de archivos obsoletos y preservación de Skills y Scripts SQL.
- [x] **Paso 1 (Backend - Núcleo):** Conexión con PostgreSQL en Neon (`src/config/database.js`) y Middlewares de seguridad/errores.
- [x] **Paso 2 (Backend - Acceso a Datos):** Repositorios para sedes, médicos, fragmentos de pacientes y fragmentos de citas.
- [x] **Paso 3 (Backend - Lógica Transaccional):** Servicios de negocio con transacciones atómicas `tx()` y control de lista blanca de sedes.
- [x] **Paso 4 (Backend - API REST):** Controladores y enrutadores modulares. Punto de entrada `src/app.js` y `package.json` actualizado.
- [x] **Paso 5 (Backend - Pruebas):** Ejecución de suite de pruebas automatizadas contra Neon Cloud (12/12 integración + 9/9 E2E superadas al 100%).
- [x] **Paso 6 (Frontend):** Construcción modular de la interfaz administrativa (`public/css/` y `public/js/`).
- [x] **Paso 7 (Documentación):** Informe estructurado con las capturas requeridas para la rúbrica (`docs/INFORME_FINAL_ESTRUCTURADO.md`).

---

## 🛠️ 5. Bitácora de Implementación Detallada

### 📦 Parte 1: Núcleo y Configuración del Backend (Completado)
*Fecha de implementación: 2026-11-14*

1. **`src/config/database.js`**:
   - Inicializa el pool de conexiones con `pg.Pool`.
   - Implementa `types.setTypeParser(1082)` y `(1114)` para evitar que el motor de JavaScript distorsione las fechas de las citas o nacimientos por desfase de zona horaria.
   - Implementa la función de orden superior `tx(callback)` para transacciones ACID automáticas (`BEGIN` ➔ Ejecución ➔ `COMMIT` / `ROLLBACK` en caso de error ➔ `release`).
   - Monitoreo de eventos de conexión con Neon Cloud.

2. **`src/middlewares/security-headers.js`**:
   - Cabeceras defensivas sin dependencias externas: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection: 1; mode=block` y `Referrer-Policy`.

3. **`src/middlewares/validators.js`**:
   - Sanitización de strings (`trim`) y conversión de cadenas vacías a `null`.
   - Validador estricto de parámetros numéricos enteros positivos `validarId(valor)`.
   - Validador de formato de DNI peruano (`/^[0-9]{8}$/`).
   - Validación de restricciones de dominio: sexo (`M`/`F`), sedes permitidas (`1: Ica, 2: Lima, 3: Arequipa`), estados de cita (`PROGRAMADA`, `ATENDIDA`, `CANCELADA`) y grupos sanguíneos.

4. **`src/middlewares/error-handler.js`**:
   - Mapeador de códigos SQLSTATE de PostgreSQL a mensajes claros en español:
     - `23505`: Conflicto de unicidad (DNI repetido o médico ocupado).
     - `23503`: Violación de clave foránea.
     - `23514`: Violación de restricción `CHECK` (criterio de fragmentación horizontal).
     - `23502`: Valor obligatorio nulo.
   - Wrapper asíncrono `wrapAsync(fn)` para controladores limpios sin bloques `try/catch` redundantes.
   - Manejador de rutas 404 estructurado.

### 📦 Parte 2: Capa de Acceso a Datos / Repositorios (Completado)
*Fecha de implementación: 2026-11-14*

1. **`src/repositories/sede.repository.js`**:
   - `obtenerTodas()`: Catálogo ordenado de sedes (`id_sede`, `nombre`, `region`).
   - `obtenerPorId()`: Búsqueda específica por identificador.

2. **`src/repositories/medico.repository.js`**:
   - `obtenerTodos()`: Listado con concatenación de nombres y especialidad.
   - `obtenerPorSede()`: Filtro directo por clave foránea `id_sede` (optimizado para selección en interfaz).

3. **`src/repositories/paciente.repository.js`**:
   - `obtenerSoloPublicos()`: Demostración de consulta restringida al fragmento `paciente_publico`.
   - `obtenerReconstruidos()`: Demostración de **reconstrucción vertical con `JOIN`** entre `paciente_publico` y `paciente_sensible` mediante `id_paciente`.
   - `insertarPublico()` y `insertarSensible()`: Operaciones transaccionales coordinadas para alimentar ambos fragmentos.
   - `actualizarPublico()` y `actualizarSensible()`: Modificación granular por fragmento.
   - `eliminar()`: Borrado en `paciente_publico` que acciona la eliminación en cascada (`ON DELETE CASCADE`) de `paciente_sensible`.

4. **`src/repositories/cita.repository.js`**:
   - **Lista blanca de fragmentos:** `FRAGMENTOS = { 1: 'cita_ica', 2: 'cita_lima', 3: 'cita_arequipa' }`.
   - `obtenerTodas()`: Demostración de **completitud horizontal con `UNION ALL`** recuperando todas las citas con paciente y médico.
   - `insertarEnFragmento()`: Inserción directa en la tabla correspondiente a la sede del médico.
   - `ejecutarEnFragmentoActivo()`: Búsqueda y actualización transversal entre fragmentos.

5. **`src/repositories/distribucion.repository.js`**:
   - `obtenerEstadisticasFragmentos()`: Conteo dinámico de filas de los 5 fragmentos (`cita_ica`, `cita_lima`, `cita_arequipa`, `paciente_publico`, `paciente_sensible`).

> [!check] Verificación de Acceso a Datos (Neon Cloud)
> - Conexión remota verificada: **Sedes (3), Médicos (9), Pacientes reconstruidos (31), Citas unificadas (46)**.
> - Conteo en vivo de fragmentos: `cita_ica: 17`, `cita_lima: 17`, `cita_arequipa: 12`, `paciente_publico: 31`, `paciente_sensible: 31`.

### 📦 Parte 3: Capa de Servicios y Transacciones Distribuidas (Completado)
*Fecha de implementación: 2026-11-14*

1. **`src/services/paciente.service.js`**:
   - **Orquestador transaccional:** Encapsula la escritura coordinada en `paciente_publico` y `paciente_sensible` bajo `tx(async client => ...)`. Si el DNI ya existe en el fragmento sensible, el fallo dispara automáticamente un `ROLLBACK` en Neon, impidiendo registros huérfanos.
   - **Consultas selectivas:** Soporta el parámetro `soloPublico` para aislamiento de datos confidenciales.

2. **`src/services/cita.service.js`**:
   - **Enrutamiento por sede:** Valida que el `id_sede` exista en el diccionario de fragmentos y que el médico pertenezca a dicha sede antes de permitir la inserción en `cita_ica`, `cita_lima` o `cita_arequipa`.
   - **Resolución dinámica:** Permite actualizar y cancelar citas sin que el cliente necesite saber de antemano en qué fragmento físico se encuentra almacenada la fila.

3. **`src/services/distribucion.service.js`**:
   - Agrega cálculos analíticos para el frontend (porcentajes de atenciones por ciudad y verificación matemática de paridad vertical: `total_publico === total_sensible`).

4. **`src/services/sede.service.js` y `src/services/medico.service.js`**:
   - Gestión de catálogos y validación de existencia con errores operacionales `404 Not Found`.

> [!check] Verificación de Servicios (Neon Cloud)
> - Ejecución de transacciones y cálculo de paridad exitoso: `{"pacientes":31,"citas":46,"paridad_vertical_exacta":true}`.

### 📦 Parte 4: Capa de Controladores, Rutas Modulares y Servidor Express (Completado)
*Fecha de implementación: 2026-11-19*

1. **`src/controllers/` (Controladores HTTP Especializados)**:
   - `sede.controller.js`: Exposición de `listarSedes` y `obtenerSedePorId`.
   - `medico.controller.js`: Soporte de listado general y filtrado contextual por sede (`/api/medicos/:sedeId`).
   - `paciente.controller.js`: Soporta consultas completas (reconstruidas) y públicas (`?solo=publico` o `?tipo=publico`), alta atómica (201 Created), modificación parcial (200 OK) y borrado en cascada (200 OK).
   - `cita.controller.js`: Manejo de citas con soporte de filtro opcional por sede (`?id_sede=`), alta en fragmento correspondiente (201 Created), actualización de estado (200 OK) y cancelación física (200 OK).
   - `distribucion.controller.js`: Soporte dual para formato tabular clásico y formato analítico (`?formato=analytics`) para gráficos del dashboard.

2. **`src/routes/` (Enrutamiento Modular REST)**:
   - Rutas desacopladas por dominio: `sede.routes.js`, `medico.routes.js`, `paciente.routes.js`, `cita.routes.js`, `distribucion.routes.js`.
   - `src/routes/index.js`: Ensamblador central que monta los sub-recursos bajo `/api`.
   - Integración con `wrapAsync` para manejo limpio de promesas y `validarParamId` para validación estricta de rutas con parámetros.

3. **`src/app.js` (Punto de Entrada del Servidor)**:
   - Middleware de cabeceras de seguridad y desactivación de `x-powered-by`.
   - Control de carga útil JSON (`limit: '1mb'`) contra ataques de denegación de servicio.
   - Publicación de archivos estáticos del frontend desde la carpeta `public/`.
   - Endpoint de monitoreo `GET /health`.
   - Manejador centralizado de rutas inexistentes (404 Not Found) y errores (500/409/400).
   - *Graceful Shutdown* interceptando señales `SIGINT` y `SIGTERM` para cerrar el servidor HTTP y liberar el pool de conexiones de Neon limpiamente.

---

### 📦 Parte 5: Suite de Pruebas Automatizadas y Verificación contra Neon Cloud (Completado)
*Fecha de verificación: 2026-11-19*

Se desarrollaron y ejecutaron dos baterías de pruebas automatizadas contra la base de datos viva en Neon Cloud:

#### A. Pruebas de Integración de API (`test_part4_integration.js` - 12/12 Superadas)
- [x] `GET /health` responde 200 OK y estado saludable.
- [x] `GET /api/sedes` retorna exactamente las 3 sedes (Ica, Lima, Arequipa).
- [x] `GET /api/medicos` retorna el catálogo de 9 médicos especialistas.
- [x] `GET /api/medicos/1` filtra correctamente los médicos de la sede Ica.
- [x] `GET /api/pacientes` demuestra la **reconstrucción vertical** recuperando datos demográficos + DNI sensible.
- [x] `GET /api/pacientes?tipo=publico` demuestra el **aislamiento vertical** ocultando campos confidenciales.
- [x] `GET /api/citas` demuestra la **completitud horizontal** unificando 46 citas de los 3 fragmentos (`cita_ica`, `cita_lima`, `cita_arequipa`).
- [x] `GET /api/citas?id_sede=2` filtra citas exclusivamente de la sede Lima.
- [x] `GET /api/distribucion?formato=analytics` valida que la paridad vertical es exacta (`paridad_vertical_exacta: true`).
- [x] `POST /api/pacientes` rechaza DNI inválido (< 8 dígitos) con código HTTP 400 Bad Request.
- [x] `POST /api/citas` rechaza inserción en sede no configurada con código HTTP 400 Bad Request.
- [x] `GET /api/no-existe` responde 404 Not Found estandarizado con mensaje descriptivo.

#### B. Pruebas End-to-End Transaccionales (`test_part5_end_to_end.js` - 9/9 Superadas)
- [x] **Transacción Vertical:** Creación de paciente con inserción atómica en `paciente_publico` y `paciente_sensible`.
- [x] **Reconstrucción:** Lectura verificada con `JOIN` vertical.
- [x] **Actualización Parcial:** Modificación coordinada con `COALESCE` en ambos fragmentos sin pérdida de campos existentes.
- [x] **Enrutamiento Horizontal:** Inserción exitosa de cita dirigida al fragmento `cita_ica`.
- [x] **Actualización de Cita:** Transición de estado a `ATENDIDA` en el fragmento activo.
- [x] **Integridad de Fragmentación:** Rechazo automático con HTTP 400 si se intenta registrar una cita en una sede donde el médico no trabaja.
- [x] **Atomicidad y Rollback:** Intento de inserción con DNI duplicado genera HTTP 409 (`UQ_paciente_sensible_dni`) y ejecuta `ROLLBACK` atómico impidiendo registros huérfanos en `paciente_publico`.
- [x] **Eliminación y Limpieza:** Borrado seguro de la cita y del paciente (con borrado en cascada verificado).

> [!success] Estado del Backend
> Todo el Backend (Arquitectura por Capas: Configuración, Middlewares, Repositorios, Servicios, Controladores, Rutas y Servidor Express) se encuentra **100% implementado, probado y enlazado a PostgreSQL en Neon Cloud**.

---

### 📦 Parte 6: Capa de Frontend SPA y Dashboard Clínico (Completado)
*Fecha de implementación: 2026-11-19*

1. **Diseño Visual e Identidad Clínica (`public/css/`)**:
   - `reset.css`: Eliminación de inconsistencias cross-browser y normalización de box-sizing.
   - `variables.css`: Sistema de tokens visuales en modo oscuro clínico (Slate/Navy) con colores semánticos por sede:
     - 🟢 **Sede Ica:** Esmeralda (`#10b981`)
     - 🔵 **Sede Lima:** Azul Océano (`#0284c7`)
     - 🟣 **Sede Arequipa:** Violeta / Púrpura (`#a855f7`)
   - `styles.css`: Tarjetas de resumen con elevación, barras gráficas de progreso animadas para fragmentos horizontales, modales con fondo difuminado (`backdrop-filter: blur`), insignias de estado de citas y sistema de notificaciones flotantes (Toasts).

2. **Estructura Semántica SPA (`public/index.html`)**:
   - Barra lateral fija con estado activo de Neon Cloud Serverless.
   - 4 Vistas desacopladas gestionadas por pestañas:
     - **Dashboard General:** 4 tarjetas KPI, visualizador de particionamiento horizontal con barras CSS, diagrama esquemático de particionamiento vertical y tabla de citas recientes.
     - **Pacientes (Partición Vertical):** Buscador reactivo, botón alternador entre vista reconstruida (`JOIN`) y vista pública confidencial, y modal de registro dividido en dos bloques (`paciente_publico` vs `paciente_sensible`).
     - **Citas (Partición Horizontal):** Filtros rápidos por sede (`UNION ALL`) y por estado de atención, botón de agendamiento y cambio rápido de estado.
     - **Monitor de Fragmentos:** Auditoría técnica con recuento de filas físicas en vivo en Neon y **Simulador Interactivo de Atomicidad / Rollback** para la sustentación oral.

3. **Arquitectura Modular de JavaScript (`public/js/`)**:
   - `api.js`: Abstracción limpia sobre `fetch` que captura excepciones HTTP y retorna payloads JSON estructurados.
   - `ui.js`: Control de toasts, apertura/cierre de modales accesibles (soporta tecla ESC y backdrop click), diálogo modal de confirmación para borrado y formateadores de fecha en hora local.
   - `modules/dashboard.js`: Carga paralela de métricas analíticas y sincronización visual de barras de porcentaje.
   - `modules/pacientes.js`: Implementa el CRUD de pacientes. Al registrar un nuevo paciente, invoca la transacción atómica; al listar, permite demostrar cómo los datos confidenciales se aíslan si no se ejecuta el JOIN.
   - `modules/citas.js`: Al seleccionar una sede en el modal de agendamiento, **filtra dinámicamente el listado de médicos** consultando `/api/medicos/:sedeId`, previniendo en el cliente la violación de consistencia de fragmentación horizontal.
   - `modules/distribucion.js`: Consulta el volumen exacto de cada tabla en Neon Cloud y ejecuta el test interactivo de DNI duplicado para mostrar el error `23505` y la confirmación visual de que no se crearon filas huérfanas tras el `ROLLBACK`.
   - `main.js`: Inicializador central `App` con sincronización global y navegación SPA instantánea sin recarga de página.

> [!success] Estado del Frontend
> La interfaz gráfica SPA está **100% construida, enlazada a la API REST, verificada con entrega HTTP en Express y lista para uso y presentación**.

---

### 📦 Parte 7: Material Académico e Informe Final para la Rúbrica UTP (Completado)
*Fecha de implementación: 2026-11-19*

Se elaboró el documento formal de entrega académica en `docs/INFORME_FINAL_ESTRUCTURADO.md`, estructurado según los 10 puntos exigidos por el sílabo y rúbrica oficial de Base de Datos II (UTP Ica 2026):

1. **Portada Oficial:** Con datos institucionales (UTP Filial Ica, Ciclo VIII), campos para integrantes y docente.
2. **Descripción del Sistema y Justificación:** Argumentación técnica de la necesidad de distribuir datos para la red de clínicas (localidad de accesos, reducción de latencia en Ica/Lima/Arequipa y cumplimiento de la Ley N° 29733 de Protección de Datos Personales).
3. **Arquitectura en Tres Capas:** Diagramas Mermaid de arquitectura lógica y física, especificación del clúster Neon Serverless PostgreSQL en AWS `us-east-2`, backend por capas en Node.js y Frontend SPA.
4. **Diseño de Fragmentación Horizontal:** Criterio formal ($P_i: \text{id\_sede} = i$), verificación matemática de disyunción mediante restricciones `CHECK` y consulta de completitud con `UNION ALL` (`v_cita`, 46 filas).
5. **Diseño de Fragmentación Vertical:** Separación de atributos en `paciente_publico` y `paciente_sensible`, preservación de clave foránea con `ON DELETE CASCADE` y consulta de reconstrucción con `INNER JOIN` (`v_paciente`, 31 filas).
6. **Scripts SQL Completos:** DDL de creación de fragmentos, restricciones, vistas y procedimiento transaccional de atomicidad.
7. **Guía de Capturas de Neon Cloud:** Indicadores de verificación del panel activo, base de datos serverless y explorador de tablas.
8. **Guía de Capturas de la Aplicación:** Recorrido por las 4 pantallas del frontend funcionando.
9. **Conclusiones del Grupo:** Balance técnico sobre el cumplimiento de las 3 reglas de Codd, rendimiento y atomicidad ACID.
10. **Demostración en Vivo (Guion Minuto a Minuto):** Plan de 10 minutos cronometrados para la sustentación oral ante el docente.

Asimismo, se creó la carpeta `docs/capturas/` con el archivo guía `INSTRUCCIONES_CAPTURAS.md` que especifica los 5 nombres de archivo `.png` vinculados directamente al informe.

> [!success] Proyecto Final Concluido
> Todos los requerimientos de código, base de datos en la nube, pruebas automatizadas y documentación académica han sido completados al 100%.

---

> [!tip] Notas para la Sustentación Oral (UTP)
> - **Completitud Horizontal:** Explicar cómo `v_cita` (`UNION ALL`) garantiza que no se pierde ninguna cita entre sedes.
> - **Reconstrucción Vertical:** Explicar cómo `v_paciente` (`JOIN`) reensambla los datos demográficos y confidenciales mediante `id_paciente`.
> - **Disyunción:** Resaltar las restricciones `CHECK (id_sede = X)` en cada tabla de citas que impiden físicamente registros cruzados.

---

### 📦 Parte 8: Refactorización UX/UI y Sistema de Skills Frontend (Completado)
*Fecha de implementación: 2026-11-27*

Se integraron y aplicaron tres skills de experiencia de usuario (UX) en `.agent/skills/` y `.agents/skills/` para optimizar las vistas del frontend sin perder rigor técnico ni atractivo visual:

1. **Skill `ux-writing-lenguaje-humano`**:
   - Sustitución de nombres de columnas técnicas (`id_paciente`, `id_sede`, `id_medico`, `motivo`) por expresiones cotidianas en español ("Código de paciente", "¿Dónde te atenderás?", "Médico especialista", "Motivo de consulta").
   - Sustitución de terminología de base de datos (`v_cita (UNION ALL)`, `v_paciente (JOIN)`, `paciente_publico`, `paciente_sensible`) por conceptos clínicos humanos ("Citas consolidadas", "Ficha unificada", "Identificación básica", "Contacto y salud").
   - Mensajes empáticos y orientados a la solución ante errores de validación o conflictos de unicidad (DNI repetido).

2. **Skill `divulgacion-progresiva` (Progressive Disclosure)**:
   - Presentación de 3 a 4 datos esenciales por fila en tablas principales, complementados con avatares visuales con iniciales para rápida identificación.
   - Implementación de **formularios guiados paso a paso (*steppers*)** de 2 pasos en modales:
     - **Paciente:** Paso 1 (Datos de Identificación) ➔ Paso 2 (Contacto y Antecedentes de Salud).
     - **Cita Médica:** Paso 1 (Sede y Especialista) ➔ Paso 2 (Horario y Motivo de Consulta).
   - Validación progresiva: el usuario solo avanza al siguiente paso si los campos obligatorios del paso actual son válidos (`reportValidity()`).

3. **Skill `paleta-neutra-semantica`**:
   - Paleta clínica luminosa, serena y profesional: fondos blancos (`#ffffff`) y neutros suaves (`#f8fafc`, `#f1f5f9`), acento primario en azul clínico (`#0284c7`).
   - Cumplimiento riguroso de accesibilidad **WCAG AA** con ratios de contraste superiores a 7.2:1 para `--text-faint` sobre fondos claros.
   - Colores intensos reservados exclusivamente para insignias semánticas de estado (*badges*): verde esmeralda para atendida, ámbar para programada, rojo suave para cancelada.

4. **Verificación de Seguridad Estática y Suite de Pruebas**:
   - Cumplimiento de las directrices de seguridad estática: 0 manejadores de eventos en línea (`onclick=`), 0 scripts no autorizados, todas las cabeceras `<th>` con `scope="col"` y uso de `innerHTML` estrictamente restringido a `UI.render`.
   - **271 pruebas automatizadas superadas al 100%** en la suite principal (`node tests/ejecutar.js unit api frontend`).

> [!success] Experiencia de Usuario Optimizada
> La interfaz clínica ahora combina la robustez de la arquitectura distribuida en Neon Cloud con una experiencia de uso amigable, accesible y profesional.
