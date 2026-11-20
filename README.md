# BD-CLINICA · Sistema de Gestión de Pacientes y Citas

Sistema integral de gestión de pacientes y citas médicas para una red de clínicas con tres sedes (Ica, Lima y Arequipa), implementando técnicas avanzadas de **fragmentación vertical y horizontal de bases de datos** sobre **PostgreSQL en Neon**.

---

## 1. Descripción del Proyecto

**BD-CLINICA** es un proyecto académico de la asignatura *Base de Datos II* (UTP). Su objetivo es demostrar la aplicación práctica de conceptos de bases de datos distribuidas y particionamiento/fragmentación:

- **Fragmentación Vertical de Pacientes**: Separa los datos de un paciente en dos fragmentos:
  - `paciente_publico`: Contiene datos demográficos y generales de uso frecuente (nombres, apellidos, fecha de nacimiento, sexo, sede de registro).
  - `paciente_sensible`: Protege información personal y médica de acceso restringido (DNI, teléfono, correo electrónico, dirección, grupo sanguíneo, alergias).
  - Ambos fragmentos están vinculados mediante la clave primaria común `id_paciente`.

- **Fragmentación Horizontal de Citas**: Distribuye las citas médicas según la sede de atención mediante el atributo `id_sede`:
  - `cita_ica`: Citas programadas en la Sede 1 (Ica).
  - `cita_lima`: Citas programadas en la Sede 2 (Lima).
  - `cita_arequipa`: Citas programadas en la Sede 3 (Arequipa).
  - Criterio de fragmentación forzado por restricciones `CHECK (id_sede = X)` que garantizan la disyunción y completitud.

---

## 2. Arquitectura Utilizada

El sistema sigue una arquitectura por capas basada en el patrón cliente-servidor:

```
┌─────────────────────────────────────────────────────────────┐
│                 FRONTEND (Dashboard Web)                    │
│   HTML5 Semántico · CSS3 Moderno · Vanilla JavaScript (ES6) │
│       - Panel Principal (Métricas en tiempo real)           │
│       - Módulo CRUD Pacientes (Filtro público/sensible)     │
│       - Módulo CRUD Citas (Filtro dinámico de sedes)        │
│       - Módulo de Distribución (Barras visuales de datos)   │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTP / JSON REST API
┌──────────────────────────────▼──────────────────────────────┐
│                  BACKEND (Node.js + Express)                │
│   - Lista blanca de fragmentos para enrutamiento seguro     │
│   - Transacciones atómicas (BEGIN/COMMIT/ROLLBACK)          │
│   - Validaciones de esquema, tipos y expresiones regulares  │
│   - Cabeceras de seguridad y sanitización contra inyección  │
│   - Conexión mediante pool optimizado ('pg')                │
└──────────────────────────────┬──────────────────────────────┘
                               │ Conexión SSL Pooling
┌──────────────────────────────▼──────────────────────────────┐
│           BASE DE DATOS (PostgreSQL en Neon Cloud)          │
│   ┌──────────────────────────┬──────────────────────────┐   │
│   │  Fragmentación Vertical  │ Fragmentación Horizontal │   │
│   │   - paciente_publico     │      - cita_ica (Sede 1) │   │
│   │   - paciente_sensible    │      - cita_lima (Sede 2)│   │
│   │                          │  - cita_arequipa (Sede 3)│   │
│   └──────────────────────────┴──────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Tecnologías

- **Frontend**:
  - HTML5 semántico (accesibilidad y formularios con validación).
  - CSS3 puro con Custom Properties, Grid, Flexbox y media queries (diseño responsive adaptado a desktop, tablet y móvil).
  - JavaScript ES6+ (Fetch API, eventos delegados, estado reactivo en memoria, renderizado seguro contra XSS).
- **Backend**:
  - Node.js (v18+ / v20+ / v24+)
  - Express.js (v4.21+)
  - Driver PostgreSQL: `pg` (v8.13+) con pool de conexiones y analizadores de tipos de datos de fecha.
  - `dotenv` (v16.4+) para gestión segura de variables de entorno.
- **Base de Datos**:
  - PostgreSQL 16+ alojado en **Neon Serverless Postgres**.

---

## 4. Estructura de Carpetas

```
bd-clinica/
├── .agents/                          # Agent Skills para asistencia técnica
│   └── skills/
│       ├── frontend-design/
│       ├── impeccable/
│       ├── nodejs-backend-patterns/
│       └── supabase-postgres-best-practices/
├── node_modules/                     # Dependencias instaladas (omitidas en entrega)
├── public/                           # Frontend estático servido por Express
│   ├── css/
│   │   └── styles.css                # Estilos profesionales del dashboard
│   ├── js/
│   │   └── app.js                    # Lógica modular de la interfaz y llamadas API
│   └── index.html                    # Estructura principal de la aplicación
├── sql/                              # Scripts SQL organizados por orden de ejecución
│   ├── 01_esquema_origen.sql         # Tablas originales y esquemas base
│   ├── 02_datos_prueba.sql           # Datos iniciales simulados
│   ├── 03_fragmentos.sql             # Creación de fragmentos y vistas de reconstrucción
│   ├── 04_verificacion.sql           # Pruebas de completitud, disyunción y reconstrucción
│   ├── 05_transacciones.sql          # Transacciones concurrentes y manejo de rollback
│   └── 06_optimizaciones.sql         # Nuevos índices recomendados (no destructivo)
├── .env.example                      # Plantilla de variables de entorno sin secretos
├── .gitignore                        # Reglas de exclusión de Git (node_modules, .env)
├── package.json                      # Metadatos del proyecto y dependencias
├── package-lock.json                 # Árbol de dependencias bloqueado
├── README.md                         # Documentación completa del proyecto
└── server.js                         # Servidor Express, endpoints REST y transacciones
```

---

## 5. Instalación de Dependencias

1. Asegúrese de contar con **Node.js** instalado (versión 18 o superior).
2. Desde la raíz del proyecto (`bd-clinica`), ejecute:

```bash
npm install
```

---

## 6. Configuración de Variables de Entorno

Cree un archivo `.env` en la raíz del proyecto basándose en `.env.example`:

```bash
cp .env.example .env
```

Edite el archivo `.env` con la cadena de conexión de Neon:

```env
DATABASE_URL="postgresql://usuario:contraseña@ep-ejemplo.us-east-2.aws.neon.tech/neondb?sslmode=require"
PORT=3000
```

> **Nota de Seguridad**: Nunca comparta ni suba el archivo `.env` a repositorios públicos.

---

## 7. Conexión con PostgreSQL

La conexión utiliza el paquete oficial `pg` configurado con:
- `connectionTimeoutMillis: 20000` para tolerar la latencia de servicios serverless como Neon.
- `max: 10` y `idleTimeoutMillis: 30000` para administración eficiente del pool de conexiones.
- Mapeo personalizado de tipos (`types.setTypeParser(1082)` y `(1114)`) para evitar que JavaScript altere las zonas horarias de las fechas almacenadas.

---

## 8. Orden de Ejecución de los Scripts SQL

Para configurar o reiniciar la base de datos, ejecute los scripts en la consola SQL de Neon en el siguiente orden secuencial:

1. **`01_esquema_origen.sql`**: Elimina objetos antiguos y crea las tablas base `sede`, `medico`, `paciente_origen` y `cita_origen`.
2. **`02_datos_prueba.sql`**: Inserta datos iniciales ficticios (3 sedes, 9 médicos, 30 pacientes y 45 citas).
3. **`03_fragmentos.sql`**: Crea las tablas fragmentadas (`paciente_publico`, `paciente_sensible`, `cita_ica`, `cita_lima`, `cita_arequipa`), carga los datos distribuidos, configura secuencias compartidas y define las vistas de reconstrucción (`v_paciente`, `v_cita`).
4. **`04_verificacion.sql`**: Ejecuta las consultas de verificación matemática de completitud, disyunción y reconstrucción.
5. **`05_transacciones.sql`**: Contiene pruebas de transacciones distribuidas (inserciones múltiples, traslados de sede y prueba de atomicidad con `ROLLBACK`).
6. **`06_optimizaciones.sql`**: Aplica índices en claves foráneas, columnas de búsqueda y campos de ordenamiento (`fecha_hora DESC`) para optimizar el rendimiento sin modificar la estructura existente.

---

## 9. Ejecución del Sistema

Para iniciar el servidor:

```bash
npm start
```
O de forma directa:
```bash
node server.js
```

El servidor quedará disponible en:
👉 **`http://localhost:3000`**

---

## 10. Endpoints Disponibles

### Sedes y Médicos
- `GET /api/sedes`: Lista todas las sedes registradas.
- `GET /api/medicos`: Lista todos los médicos con su especialidad y sede.
- `GET /api/medicos/:sedeId`: Filtra médicos asignados a una sede específica.

### Pacientes (Fragmentación Vertical)
- `GET /api/pacientes`: Reconstruye y devuelve los pacientes combinando ambos fragmentos (`paciente_publico` JOIN `paciente_sensible`).
- `GET /api/pacientes?solo=publico`: Retorna únicamente el fragmento público `paciente_publico`.
- `POST /api/pacientes`: Inserta un paciente nuevo de forma atómica en ambos fragmentos mediante una transacción (`BEGIN...COMMIT`).
- `PUT /api/pacientes/:id`: Actualiza los datos de un paciente en ambos fragmentos.
- `DELETE /api/pacientes/:id`: Elimina un paciente de `paciente_publico` (la clave foránea con `ON DELETE CASCADE` elimina automáticamente el registro en `paciente_sensible`).

### Citas (Fragmentación Horizontal)
- `GET /api/citas`: Reconstruye todas las citas realizando `UNION ALL` sobre `cita_ica`, `cita_lima` y `cita_arequipa`.
- `POST /api/citas`: Enruta la inserción hacia el fragmento correcto según `id_sede` mediante una lista blanca segura en el servidor.
- `PUT /api/citas/:id`: Localiza la cita en su fragmento y actualiza `fecha_hora`, `motivo` o `estado`.
- `DELETE /api/citas/:id`: Localiza la cita en su fragmento correspondiente y la elimina.

### Distribución
- `GET /api/distribucion`: Retorna el conteo de filas en tiempo real de cada uno de los 5 fragmentos.

---

## 11. Pruebas Realizadas

Se ejecutó una batería de 10 pruebas automatizadas integrales:

| N° | Prueba | Endpoint / Operación | Resultado |
|---|---|---|:---:|
| 1 | Carga de sedes | `GET /api/sedes` | **Aprobado** (3 sedes encontradas) |
| 2 | Carga de médicos | `GET /api/medicos` | **Aprobado** (9 médicos recuperados) |
| 3 | Filtro de médicos | `GET /api/medicos/1` | **Aprobado** (3 médicos de Ica) |
| 4 | Reconstrucción vertical | `GET /api/pacientes` | **Aprobado** (31 pacientes con DNI integrado) |
| 5 | Fragmento público aislado | `GET /api/pacientes?solo=publico` | **Aprobado** (DNI y sensibles omitidos) |
| 6 | Unión horizontal de citas | `GET /api/citas` | **Aprobado** (46 citas unificadas desde las 3 tablas) |
| 7 | Estadísticas de fragmentación | `GET /api/distribucion` | **Aprobado** (conteos exactos por tabla) |
| 8 | Rechazo de datos inválidos | `POST /api/pacientes` (DNI inválido) | **Aprobado** (Rechazado con 400 Bad Request) |
| 9 | Validación de parámetros | `DELETE /api/pacientes/no-numero` | **Aprobado** (Rechazado con 400 Bad Request) |
| 10 | Cabeceras de seguridad | `X-Content-Type-Options`, `X-Frame-Options` | **Aprobado** (Encabezados estrictos activos) |

---

## 12. Limitaciones Conocidas

1. **Dependencia de Red Externa**: Al estar alojada la base de datos en Neon (AWS us-east-2), la aplicación requiere conexión a Internet para operar.
2. **Restricción de Traslado de Sede en Citas**: En la interfaz, la sede y médico de una cita existente no pueden modificarse directamente mediante `PUT` debido a que implicaría una migración entre fragmentos horizontales (`cita_A` a `cita_B`). Para cambiar de sede, se debe registrar una nueva cita o ejecutar el script de transacción manual `05_transacciones.sql` (T3).
3. **Entorno Académico**: El sistema está diseñado para fines didácticos sobre bases de datos distribuidas y fragmentación; no implementa autenticación mediante JWT o roles clínicos multiusuario de producción.
