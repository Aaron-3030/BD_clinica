# Contrato de la API REST · BD-CLINICA

Servidor local: `http://localhost:3000`. Todas las rutas de datos cuelgan de `/api` y responden JSON.
Las respuestas de `/api` llevan `Cache-Control: no-store` (contienen datos de pacientes).
Todas las respuestas llevan una `Content-Security-Policy` que solo admite scripts del propio servidor (no se ejecuta JavaScript en línea).
La ruta `GET /api/medicos/:sedeId` (ambigua) fue retirada: se usa `GET /api/medicos?sede=ID` o `GET /api/medicos/sede/:sedeId`.

**Formato de fechas** (la API no aplica zona horaria; devuelve el texto tal cual está en la BD):
`fecha_nacimiento` → `AAAA-MM-DD` · `fecha_hora` → `AAAA-MM-DD HH:MM:SS` (hora local de Lima).

---

## 1. Endpoints

| Método y ruta | Parámetros | Respuesta correcta |
|---|---|---|
| `GET /health` | – | `200` (BD conectada) o `503` (BD sin respuesta) |
| `GET /api/sedes` | – | `200` arreglo de sedes |
| `GET /api/sedes/:id` | – | `200` sede · `404` |
| `GET /api/medicos` | `?sede=ID` (opcional) | `200` arreglo de médicos |
| `GET /api/medicos/sede/:sedeId` | – | `200` arreglo de médicos · `404` sede inexistente |
| `GET /api/medicos/detalle/:id` | – | `200` médico · `404` |
| `GET /api/pacientes` | `?vista=publica\|completa` | `200` arreglo de pacientes |
| `GET /api/pacientes/:id` | `?vista=publica\|completa` | `200` paciente · `404` |
| `POST /api/pacientes` | cuerpo JSON (sección 3) | `201` `{ id_paciente }` |
| `PUT /api/pacientes/:id` | cuerpo JSON parcial | `200` `{ ok, mensaje }` · `404` |
| `DELETE /api/pacientes/:id` | – | `200` `{ ok, mensaje }` · `404` · `409` si tiene citas |
| `GET /api/citas` | `?id_sede=` `?estado=` `?limit=` (todos opcionales) | `200` arreglo de citas |
| `GET /api/citas/:id` | – | `200` cita · `404` |
| `POST /api/citas` | cuerpo JSON (sección 3) | `201` `{ id_cita, fragmento, estado, mensaje }` |
| `PUT /api/citas/:id` | cuerpo JSON parcial | `200` `{ ok, fragmento, estado, cambios, mensaje }` |
| `DELETE /api/citas/:id` | – | `200` `{ ok, fragmento, mensaje }` · `404` |
| `GET /api/distribucion` | `?formato=analytics` (opcional) | `200` arreglo `[{ tabla, filas }]`, o el resumen analítico |
| `GET /api/distribucion/verificacion` | – | `200` verificación en vivo de la fragmentación |

### Parámetros de consulta
- `id_sede` y `sede`: id de una sede existente (se valida contra la tabla `sede`).
- `estado`: `PROGRAMADA`, `ATENDIDA` o `CANCELADA` (no distingue mayúsculas).
- `limit`: entero de 1 a 1000. Devuelve las citas más recientes primero.
- `vista`: `publica` lee **solo** el fragmento `paciente_publico`; `completa` reconstruye al paciente uniendo ambos
  fragmentos (DNI, contacto, grupo sanguíneo, alergias). **Si no se envía, se devuelve `publica`** (mínimo privilegio):
  los datos confidenciales solo se entregan cuando se piden con `?vista=completa`. Los alias antiguos `?solo=publico`
  y `?tipo=publico` se siguen aceptando y equivalen a la vista pública.
- Un parámetro repetido (`?estado=A&estado=B`) o inválido responde `400`. Los parámetros desconocidos se ignoran.

---

## 2. Forma de los objetos devueltos

**Sede** · `{ id_sede, nombre, region }`

**Médico (lista)** · `{ id_medico, nombre, especialidad, id_sede, sede_nombre }`
**Médico (detalle)** · lo anterior más `nombres` y `apellidos`. `nombre` es «nombres apellidos» ya unidos.

**Paciente, vista `publica`**
`{ id_paciente, nombres, apellidos, fecha_nacimiento, sexo, id_sede_registro, sede_nombre }`

**Paciente, vista `completa`** · lo anterior más
`{ dni, telefono, correo, direccion, grupo_sanguineo, alergias }` (los opcionales pueden ser `null`)

**Cita**
`{ fragmento, id_cita, id_sede, sede_nombre, id_paciente, id_medico, paciente, medico, fecha_hora, motivo, estado }`
donde `paciente` y `medico` son el nombre completo ya unido, y `fragmento` es `cita_ica`, `cita_lima` o `cita_arequipa`.

**Distribución, formato `analytics`**
```
{ raw: [{ tabla, filas }],
  totales: { pacientes, citas, paridad_vertical_exacta, publicos_sin_sensible, sensibles_sin_publico },
  citas_por_sede: { ica|lima|arequipa: { filas, porcentaje } } }
```
`paridad_vertical_exacta` compara **identificadores**, no solo cantidades.

**Verificación en vivo** (`/api/distribucion/verificacion`, solo lectura)
```
{ generado_en,
  horizontal: { fragmentos: [{ tabla, id_sede, filas, fuera_de_criterio }],
                suma_fragmentos, total_vista, ids_duplicados, filas_fuera_de_criterio,
                completo, disjunto },
  vertical:   { publico, sensible, reconstruidos, publicos_sin_sensible, sensibles_sin_publico, paridad_exacta },
  consistente }
```
Se calcula con los datos actuales. A diferencia de `sql/04_verificacion.sql` (que compara contra las tablas `*_origen`, válidas solo
antes de usar la aplicación), esta verificación sigue siendo correcta después de insertar, editar o borrar.

---

## 3. Campos de entrada y reglas de validación

**Paciente** (`POST` exige los marcados *; `PUT` acepta cualquier subconjunto)

| Campo | Regla |
|---|---|
| `nombres`*, `apellidos`* | Hasta 80 caracteres. Solo letras (con tildes), espacios, apóstrofe, punto y guion |
| `fecha_nacimiento`* | `AAAA-MM-DD`, fecha real, no futura, no anterior a 1900 |
| `sexo`* | `M` o `F` |
| `id_sede_registro`* | Id de una sede existente |
| `dni`* | Exactamente 8 dígitos, único |
| `telefono` | 6 a 15 caracteres: dígitos, espacios y `+ ( ) -` |
| `correo` | Formato de correo, hasta 100 caracteres |
| `direccion` | Hasta 150 caracteres |
| `grupo_sanguineo` | `O+ O- A+ A- B+ B- AB+ AB-` |
| `alergias` | Hasta 500 caracteres |

En un `PUT`: campo **ausente** = no se toca; campo **vacío o `null`** = se borra (solo los opcionales);
los campos obligatorios no pueden quedar vacíos.

**Cita** (`POST` exige los marcados *)

| Campo | Regla |
|---|---|
| `id_paciente`*, `id_medico`* | Ids existentes. El médico debe pertenecer a la sede de la cita |
| `id_sede`* | Id de sede existente. **No se puede cambiar** en un `PUT` |
| `fecha_hora`* | `AAAA-MM-DD HH:MM[:SS]` (también con `T`), fecha real |
| `motivo`* | Hasta 150 caracteres |
| `estado` | `PROGRAMADA` (por defecto), `ATENDIDA` o `CANCELADA` |

### Reglas de negocio de las citas
1. Una cita `PROGRAMADA` no puede estar en una fecha/hora que ya pasó (hora de Lima). `ATENDIDA` y `CANCELADA` sí pueden registrarse en el pasado.
2. Transiciones de estado: `PROGRAMADA` → `ATENDIDA` o `CANCELADA` · `CANCELADA` → `PROGRAMADA` (reprogramar) · `ATENDIDA` es definitivo.
3. Una cita `ATENDIDA` no se modifica. Una `CANCELADA` solo se modifica si en la misma petición pasa a `PROGRAMADA`.
4. Fecha, médico y paciente solo cambian mientras la cita queda `PROGRAMADA`. El motivo sí puede anotarse al atender o cancelar.
5. Un médico no puede tener dos citas activas (no canceladas) a la misma hora.
6. Un paciente con citas en cualquier sede no se puede eliminar (`409` con el detalle de cuántas y dónde).

---

## 4. Errores

Toda respuesta de error tiene este formato:
```json
{ "success": false, "status": "fail", "error": "Mensaje para el usuario" }
```
`status` es `fail` en errores del cliente (4xx) y `error` en errores del servidor (5xx). Según el caso se añaden:
`detalles` (lista de errores de validación), `tipo`, `codigo_pg` (código SQLSTATE de PostgreSQL) y `restriccion` (nombre de la restricción violada).

| Código | Cuándo |
|---|---|
| `400` | Datos o parámetros inválidos (formato, largo, fecha inexistente, sede inexistente, regla de negocio) |
| `404` | El recurso o la ruta no existe |
| `409` | Conflicto: DNI duplicado, horario del médico ocupado, transición de estado no permitida, paciente con citas |
| `413` | Cuerpo de la petición mayor a 1 MB |
| `503` | La base de datos en la nube no responde (incluye cabecera `Retry-After: 5`) |
| `500` | Error interno inesperado (el detalle solo queda en la consola del servidor) |
