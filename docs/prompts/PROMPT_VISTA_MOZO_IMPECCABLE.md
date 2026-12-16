# Prompt — Vista de mozo (`/mozo`) con impeccable

**Cómo usarlo:** abrí Claude CLI en `F:\Proyectos\burgerMood` y pegá el bloque de abajo tal cual. Correlo **antes** del prompt de carga cognitiva, así esa pasada también revisa esta vista.

---

```text
/impeccable shape Vista nueva para el MOZO de Burger Mood: una pantalla propia, en el celular, solo para atender las mesas del salón. Trabajá en 3 etapas y FRENÁ al final de cada una para que yo apruebe.

## Leé primero
- AGENTS.md, PRODUCT.md, DESIGN.md y .impeccable/ (design.json y surfaces/).
- docs/ADAPTACION_burgerMood.md, sobre todo: mesas y rondas, los dos PIN (dueño y mozo) y el acceso por rol.
- Backend que YA existe (no lo reescribas):
  - Rol "waiter" en la cookie firmada. En src/lib/admin-auth.ts: `requireStaff(request)` devuelve `{ denied, role }` (dueño o mozo) y `requireAdminPin(request)` deja pasar solo al dueño. No existe `requireRole()`: si hace falta, crealo ahí como envoltorio de `requireStaff`.
  - POST /api/tables y GET|POST /api/tables/[id] con action add_round | serve_round | cancel_round | request_bill | close | move | cancel. Leé src/app/api/tables/** y src/lib/tables.ts.
  - Cada ronda es un Order con source "table", nace en "preparing" (cocina) y pasa a "served".
- Lógica y piezas para reutilizar: src/components/admin/hooks/ (useAdminSession, useTables, panel-api), TableSessionSheet, TableDialogs, RoundOrderCard, ThermalTicketDialog, src/components/shared/ (AddonPicker, Stepper, Sheet).
- Capturas del flujo de mozo actual: .impeccable/review/panel/m-*.png.

## Qué es
- Ruta nueva `/mozo`. Celular en vertical, una sola mano, con apuro y mala luz.
- Solo mesas. Nada de pedidos web, cocina, Carta, Ganancias ni Configuración.
- Sin sesión: pide el PIN. Cada mozo entra con SU PIN y la app sabe quién es ("Hola, Juan"). Si en /admin entra un PIN de mozo, redirigí a /mozo. El dueño también puede abrir /mozo.
- Mozos con nombre y PIN propio, que el dueño carga desde el panel (ver "Mozos" abajo). Hoy hay un solo PIN de mozo compartido.

## Mozos: cada uno con su nombre y su PIN
Hoy: un solo `waiter_pin` (hash scrypt) en store_settings, comparado en src/lib/admin-auth.ts; la cookie lleva `<vence>.<rol>.<firma>` y `combinedPinVersion` cierra todas las sesiones al cambiar un PIN; se edita con WaiterPinField en src/components/admin/ConfigEditors.tsx y PATCH /api/settings.
Pasalo a varios mozos:
- Datos: tabla `waiters` (id, name, pin_hash, active, created_at), con migración idempotente en supabase/schema.sql y su equivalente en el modo local (data/ JSON). Si ya hay un `waiter_pin`, migralo a un mozo "Mozo" para que nadie quede afuera; dejá la columna vieja sin usar.
- Login: el PIN se compara contra el del dueño y contra los mozos activos. Como se entra solo con el PIN, no puede haber dos iguales (ni igual al del dueño): rechazalo al guardar. Mínimo 6 caracteres. Mantené el límite de intentos que ya existe.
- Sesión: la cookie firmada lleva también el id del mozo. Cambiar el PIN de un mozo o desactivarlo cierra SOLO sus sesiones; cambiar el PIN del dueño las cierra todas. Un mozo desactivado recibe 401 en la próxima llamada.
- API: rutas del dueño para listar, crear, renombrar, cambiar PIN y desactivar/reactivar mozos (solo dueño: `requireAdminPin` o un `requireRole("owner")` nuevo sobre `requireStaff`). El hash nunca sale del servidor. Compatibilidad pre-migración en src/lib/repository.ts: si la tabla `waiters` o las columnas nuevas todavía no existen en Supabase, que siga andando con el `waiter_pin` viejo.
- Historial: guardá `waiter_id` + `waiter_name` (copia del nombre, no solo el id) en la sesión de mesa (quién la abrió), en cada ronda (quién la cargó) y en el cobro (quién cobró). Si se renombra o desactiva un mozo, lo que ya pasó no cambia.
- Se ve en la comanda ("MESA 4 · RONDA 2 · Juan"), en el detalle de la mesa del panel y en la vista del mozo.
- Panel del dueño, Configuración → sección "Mozos": lista con nombre y estado, "Agregar mozo" (nombre + PIN), renombrar, cambiar PIN y desactivar. No se borran (el historial los nombra). Reemplaza a WaiterPinField. Avisá que cambiar un PIN cierra la sesión de ese mozo.
- En /mozo: arriba el nombre del mozo y "Cambiar de mozo" (el celular puede ser compartido), que cierra la sesión y vuelve al PIN.
- Tests (vitest): login con varios PIN, PIN duplicado rechazado, mozo desactivado sin acceso, cambio de PIN que cierra solo esa sesión.
- Actualizá docs/ADAPTACION_burgerMood.md: "usuarios por mozo" deja de estar fuera del MVP. Sumá a AGENTS.md (mapa de arquitectura) /mozo, src/components/mozo/, las rutas de mozos y las de mesas (src/app/api/tables/**, que hoy no figuran).

## ETAPA 1 — Brief (shape). Frená y mostrámelo
Escribí el surface brief en .impeccable/surfaces/ para la superficie "mozo" (mode: operate) con su direction contract, y proponé el flujo pantalla por pantalla:
1. Plano de mesas: fichas grandes por sector (de settings.tables). Estados: libre, ocupada, en cocina, pidió la cuenta. Cada ficha muestra nombre, tiempo abierta y total.
2. Mesa abierta: rondas con su estado, total, y acciones Agregar ronda, Marcar servida, Pedir cuenta, Mover y Cobrar.
3. Cargar ronda: buscador de carta, + / –, agregados (AddonPicker) y comentario por ítem; resumen fijo abajo con "Mandar a cocina".
4. Cobrar: precuenta, pagos mixtos { method, amount } con falta/sobra en vivo; "Cobrar" habilitado solo si suma exacto. Si hay rondas en cocina, avisalo y ofrecé marcarlas servidas.
5. Configuración → Mozos (en el panel del dueño): cómo se agregan, editan y desactivan.
En el brief listá las decisiones abiertas (abajo) y tu recomendación para cada una, y el plan del backend de mozos (tabla, migración, cookie, rutas) antes de tocarlo.

## ETAPA 2 — Construcción (craft). Después de mi OK; frená al terminar
- Primero el backend de mozos (sección "Mozos" de arriba) con sus tests, después la interfaz.
- /impeccable craft sobre el brief aprobado. Componentes nuevos en src/components/mozo/, página en src/app/mozo/.
- Datos: el mismo polling del panel (state.settings.tables + state.table_sessions); total y rondas de GET /api/tables/[id]. El sondeo NUNCA pisa una ronda a medio cargar ni un cobro abierto.
- Una sola acción principal por pantalla; lo secundario va detrás (menú o sheet).
- Controles ≥ 44 px, la acción principal al alcance del pulgar (abajo). Estados con color + ícono + palabra (los mismos colores de etapa de src/components/panel/shared/flow.ts).
- Confirmación o UndoBanner en lo irreversible: anular ronda, cobrar, cerrar o liberar mesa.
- Vacío, cargando, error de red y 403 diseñados, no genéricos.
- Agregá "Mozo" al selector de demos (src/components/DemoSwitcher.tsx) en la línea de "Paneles de gestión", y revisá que el selector fijo no tape nada en /mozo.
- Instalable en el celular: manifest con start_url /mozo y pantalla completa.

## ETAPA 3 — Revisión y cierre
1. /impeccable critique y /impeccable audit de /mozo a 375 px (y 414 px). Arreglá todo P0 y P1.
2. /impeccable harden (textos largos, mesa con 15 rondas, sin red, sesión vencida) y /impeccable polish.
3. Corré el circuito completo en local: el dueño carga 2 mozos → Juan entra con su PIN, abre la mesa y carga una ronda → "Cambiar de mozo" → Ana carga otra ronda → servir → pedir cuenta → cobro mixto → mesa libre; la comanda y el detalle muestran quién hizo cada cosa; el dueño desactiva a Ana y su sesión se cae. Sacá capturas a 375 px y guardalas en .impeccable/review/mozo/.
4. /impeccable document: actualizá DESIGN.md con la superficie mozo, y tildá lo hecho en docs/ADAPTACION_burgerMood.md.
5. `npm run typecheck`, `npm test` y `npm run build` en verde.

## Decisiones abiertas (NO las resuelvas solo, proponé y esperá)
- ¿El mozo cobra o solo pide la cuenta? Hoy el servidor lo deja cobrar.
- "Lista para servir": las rondas pasan de cocina a servida sin un estado intermedio, así que el mozo no se entera cuándo salió el plato. Si proponés un estado nuevo, es un cambio de backend: explicá qué tocás y esperá mi OK.
- ¿Ganancias y el cierre de caja muestran lo cobrado por cada mozo? Proponelo, no lo hagas sin OK.
- Cantidad real de mesas y sectores: todavía no la sabemos; usá settings.tables y que funcione con 4 o con 30.

## Reglas
- No hagas git push nunca. Commit solo cuando yo diga "commit".
- No toques la tienda (/v1, /v2) ni las reglas de src/components/panel/shared/flow.ts.
- El backend de mozos es el único cambio de servidor permitido; todo permiso se chequea en el servidor, no solo escondiendo botones.
- Si tocás supabase/schema.sql: autocontenido e idempotente, y pegá el archivo COMPLETO en tu respuesta, listo para copiar.
- Nada avanza solo por tiempo. Español rioplatense, tono de trabajo, sin chistes.
```
