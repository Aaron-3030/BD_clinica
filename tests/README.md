# Pruebas automáticas de BD-CLINICA

No necesitan instalar nada nuevo: usan el ejecutor de pruebas que ya trae Node (`node:test`). Se recomienda **Node 20 o superior**
(las pruebas se desarrollaron y verificaron con Node 22).

| Comando | Qué prueba | ¿Necesita internet / Neon? |
|---|---|---|
| `npm test` | **Unitarias + API + frontend** (271 pruebas, ~3 s) | No |
| `npm run test:sql` | El **SQL real** de repositorios y servicios sobre SQLite en memoria (33 pruebas) | No (requiere Node 22.5+; si no está disponible se omite con un aviso) |
| `npm run test:todo` | Todo lo anterior | No |
| `npm run test:e2e` | **Extremo a extremo contra Neon** (24 pruebas) | **Sí**, y el archivo `.env` con `DATABASE_URL` |

Si una prueba falla, el comando termina con código distinto de 0 (los scripts antiguos `test_part4_integration.js` y
`test_part5_end_to_end.js` nunca fallaban aunque hubiera errores: ya se pueden borrar).

## Qué cubre cada nivel

- **`tests/unit/`** · Piezas aisladas: validadores de entrada, reglas de negocio de las citas (transiciones de estado, fechas), traducción de
  errores de PostgreSQL a respuestas HTTP (23505, 23503, 22001, 503...), caché de sedes y el SQL que generan los repositorios.
- **`tests/api/`** · La aplicación real (rutas, validadores, servicios, manejador de errores) con una base de datos **en memoria**
  que respeta las mismas restricciones que `sql/03_fragmentos.sql`: contrato de la API, vistas pública/completa de pacientes,
  filtros de citas, reglas de negocio, atomicidad al registrar un paciente con DNI duplicado, cabeceras de seguridad y verificación
  en vivo. También comprueba que `docs/API_CONTRATO.md` coincide con las rutas registradas.
- **`tests/frontend/`** · `api.js`, `ui.js` y `sedes.js` cargados en un entorno aislado: escape de HTML, fechas, insignias, cliente HTTP
  (tiempo máximo, errores, unión de consultas simultáneas) y una revisión estática que impide que vuelvan los `onclick`, el `innerHTML`
  con datos o los scripts en línea.
- **`tests/sql/`** · El SQL de verdad (JOIN entre fragmentos, `UNION ALL`, clave foránea compuesta médico-sede, índice único parcial,
  `ON DELETE CASCADE`, `ROLLBACK`). SQLite no es PostgreSQL: lo específico de PostgreSQL se confirma en el nivel siguiente.
- **`tests/e2e/`** · Usa la aplicación por HTTP contra **tu base real de Neon**. Ver las precauciones de abajo.

## Pruebas contra Neon (`npm run test:e2e`)

1. Verifica que el archivo `.env` tenga `DATABASE_URL`. Sin él, las pruebas se **omiten** (no fallan).
2. Crea **sus propios** pacientes y citas (nombres marcados, DNI y horarios aleatorios): no depende de los datos de demostración.
3. Borra todo lo que creó, incluso si una prueba falla, y la última prueba comprueba que el número de pacientes y de citas es
   **exactamente el de antes de empezar** y que la fragmentación sigue consistente.
4. Se puede repetir cuantas veces haga falta. Si Neon estaba inactiva, la primera conexión puede tardar unos segundos.

Aun así, escribe en la base real mientras corre: no la ejecutes mientras alguien más esté usando la aplicación en una demostración.

## Estructura

```
tests/
├── ejecutar.js            Ejecutor (busca *.test.js por carpeta y falla si alguna prueba falla)
├── helpers/               Base en memoria, servidor de pruebas, entorno del frontend y SQLite
├── unit/  api/  frontend/  sql/  e2e/
└── README.md
```
