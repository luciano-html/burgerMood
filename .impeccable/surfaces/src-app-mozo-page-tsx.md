---
version: 1
slug: "src-app-mozo-page-tsx"
primary_target: "src/app/mozo/page.tsx"
related_targets: ["src/components/mozo"]
---

# Surface Brief: vista del mozo (`/mozo`)

- **Mode:** operate
- **Estado:** brief de la etapa 1, pendiente de aprobación. Todavía no hay código.
- **Audiencia y escena:** el mozo, con el celular en vertical, de pie, con una mano, poca luz y una mesa que lo llama. El dueño también puede entrar.
- **Pregunta de cada pantalla:** "¿qué mesa me necesita ahora y qué le hago?". Se tiene que contestar en menos de 2 segundos.
- **Éxito:** abrir una mesa, cargar una ronda, marcarla servida y cobrar sin equivocarse de mesa ni de monto, y que quede registrado quién hizo cada cosa.
- **Fuera de alcance:** pedidos web, cocina, Carta, Ganancias y Configuración. La tienda (/v1, /v2) y las reglas de `src/components/panel/shared/flow.ts` no se tocan.

## Direction contract

- **Autoridad visual:** la del panel de DESIGN.md ("El mantel de la casa"): papel cálido, tinta, naranja solo para la acción principal y grises cálidos. No se inventa un mundo nuevo.
- **Tesis:** cada pantalla tiene **una sola acción principal**, siempre en la barra inferior, al alcance del pulgar. Lo secundario va a un menú "Más" o a una hoja.
- **Las fichas no se mueven:** las mesas mantienen su lugar (el orden de `settings.tables`), así el mozo las encuentra de memoria. Lo urgente se nota por el estado de la ficha, no reordenando.
- **Estados de mesa** (color + ícono + palabra, con los tonos de flow.ts):
  - Libre: borde punteado, sin relleno, ícono de círculo.
  - Ocupada: borde de tinta, ícono de personas.
  - En cocina (hay alguna ronda en `preparing`): tono `kitchen` (naranja), ícono de llama y "En cocina · 8 min".
  - Pidió la cuenta: tono `reply` (ámbar), ícono de ticket.
  - El azul de "Ocupada" que se usa hoy sale, porque en flow.ts el azul significa reparto.
- **Tipografía:** nombres de mesa grandes con el estilo de título del panel. Totales y minutos con `tabular-nums`.
- **Tamaños:** controles de 44 px como mínimo, la barra inferior con 56 px de alto útil. Pensado para 360–414 px de ancho.
- **Consecuencia en el código:** `src/app/mozo/page.tsx` y `src/components/mozo/*`. Reutiliza `useAdminSession`, `useTables`, `panel-api`, `AddonPicker`, `Stepper` y `Sheet`, y saca la lógica de `TableSessionSheet` en vez de copiarla.

## Flujo, pantalla por pantalla

### 0. Ingreso
- Un solo campo de PIN con teclado numérico grande (`inputmode="numeric"`) y "Entrar".
- Error: "PIN incorrecto". Bloqueado: "Demasiados intentos, probá en 15 minutos".
- Con un PIN de mozo, `/admin` lleva a `/mozo`. El dueño entra a los dos.

### 1. Plano de mesas
- **Encabezado fijo:** "Hola, Juan" y el botón "Cambiar de mozo", que cierra la sesión y vuelve al PIN. Abajo, un resumen en texto: "2 en cocina · 1 pidió la cuenta · 6 libres".
- **Sectores:** si hay uno solo, no se muestra el nombre. Si hay más, chips arriba para saltar a cada uno y encabezados por sector.
- **Grilla:** 2 columnas a 375 px.
  - Ficha ocupada: nombre, estado, tiempo abierta, total y quién la abrió.
  - Ficha libre: nombre, "Libre" y capacidad.
- **Tocar una mesa libre:** hoja "Abrir Mesa 4" con stepper de personas (arranca en 2) y "Abrir mesa". Entra directo a **Cargar ronda**, para ahorrar un toque.
- **Tocar una mesa ocupada:** pantalla 2.
- No hay acción principal fija: la acción es elegir una mesa.

### 2. Mesa abierta (pantalla completa, con flecha para volver)
- **Encabezado:** "Mesa 7", `M7-005`, 2 personas, abierta hace 25 min, abrió Juan.
- **Rondas**, de la más nueva a la más vieja. Cada una muestra "Ronda 2 · Ana · hace 3 min", su estado y sus ítems con sus agregados y comentarios.
  - Una ronda en cocina tiene **una** acción visible: "Servida".
  - Anular (con confirmación) y Reimprimir comanda van en el menú "⋯" de la ronda.
  - Con más de 3 rondas servidas, se juntan en "8 rondas servidas" y se despliegan al tocar.
- **Barra inferior:** el total y la acción principal según el estado:
  - mesa abierta → **"Cargar ronda"**;
  - pidió la cuenta → **"Cobrar"**.
- **"Más":** Pidió la cuenta, Ver cuenta (precuenta), Cambiar de mesa y Liberar mesa (solo sin rondas, con confirmación).

### 3. Cargar ronda (pantalla completa)
- **Arriba, fijos:** el buscador de la carta y chips de categoría.
- **Filas:** nombre, precio y un "+" de 44 px. Con el producto ya cargado, la fila muestra "– 2 +".
- **Tocar el nombre:** hoja con tamaño, agregados (`AddonPicker`) y comentario.
- **Abajo, fijo:** "3 productos · `$ 25.500`" y **"Mandar a cocina"**.
- **Borrador:** vive solo en el celular (estado local más `sessionStorage` por mesa). El sondeo nunca lo toca y una recarga no lo pierde.
  - Salir con cosas cargadas pregunta "¿Descartar la ronda?".
  - Sin red, el borrador se conserva y el botón dice "Sin conexión, reintentar".
- **Al mandar:** vuelve a la mesa con el aviso "Ronda 2 en cocina".

### 4. Cobrar (pantalla completa)
- Cuenta consolidada (sin las rondas anuladas) y el total grande.
- **Medio de pago:** chips Efectivo / Transferencia / Tarjeta-QR. Elegir uno carga el total entero en ese medio, así el caso común es un toque.
- **"Dividir pago"** suma una línea `{ medio, monto }`. Lo que falta o sobra se ve en vivo ("Falta `$ 2.000`").
- **"Cobrar `$ X`"** se habilita solo si los pagos suman exacto, y pide una confirmación corta porque no se puede deshacer.
- **Efectivo:** campo opcional "Recibido" que calcula el vuelto.
- **Rondas en cocina:** aviso "Hay 1 ronda en cocina" y "Marcar todas servidas" (el servidor no deja cobrar sin eso).
- **Al cobrar:** "Mesa 7 cobrada" y vuelve al plano con la mesa libre.

### 5. Configuración → Mozos (panel del dueño, en `/admin`)
- **Lista:** nombre, estado (Activo / Desactivado, con palabra e ícono) y "Editar".
- **"Agregar mozo":** un formulario corto con Nombre y PIN (mínimo 6, con un ojo para ver lo que se escribe) y "Guardar mozo".
  - Error si el PIN ya existe: "Ese PIN ya lo usa otra persona. Elegí otro." Nunca se dice de quién es.
- **Editar (hoja):** Renombrar, Cambiar PIN (con el aviso "Juan va a tener que volver a entrar") y Desactivar / Reactivar.
- **No hay borrar,** porque el historial nombra a cada mozo.
- Ningún PIN se muestra nunca. Esta sección reemplaza a `WaiterPinField`.

## Estados y rangos
- **Rangos:** de 4 a 30 mesas, de 1 a 4 sectores, de 0 a 15 rondas por mesa, de 1 a 40 ítems por ronda, de 1 a 4 pagos y nombres largos (se cortan en renglones, nunca con `truncate`).
- **Sin mesas configuradas:** "Todavía no hay mesas cargadas. Pedile al dueño que las agregue en Configuración."
- **Cargando:** esqueletos de fichas con su forma real.
- **Sin red:** banda arriba, "Sin conexión. Lo que ves puede estar viejo; reintentamos solos." Las acciones que escriben se deshabilitan y dicen por qué.
- **Sesión vencida o mozo desactivado (401):** vuelve al PIN con "Tu sesión se cerró. Entrá de nuevo." Si había una ronda a medio cargar, queda guardada.
- **Choque entre dos celulares** (otro ya cobró o movió la mesa): se muestra el mensaje del servidor y se refresca la mesa.

## Plan del backend de mozos (antes de tocarlo)

1. **Tabla `waiters`:** `id uuid`, `name text` (1–40), `pin_hash text`, `active boolean default true`, `created_at`, `updated_at`. RLS activo sin políticas.
   - La migración es idempotente en `supabase/schema.sql`.
   - Si existe `store_settings.waiter_pin` y no hay mozos, se crea "Mozo" con ese hash. La columna vieja queda sin usar.
   - **Modo local:** `waiters: []` en el JSON, con la misma migración al leer.
2. **Columnas de historial** (copia del nombre, no solo el id):
   - `table_sessions`: `opened_by_id`, `opened_by_name`, `closed_by_id`, `closed_by_name`;
   - `orders` (rondas): `waiter_id`, `waiter_name`.
   - El dueño queda como "Dueño".
3. **Compatibilidad antes de correr el SQL** (`repository.ts`): sin la tabla, `waiter_pin` funciona como un mozo único "Mozo" (id `legacy`). Si faltan las columnas nuevas, se reintenta sin ellas.
4. **PIN único:** el hash scrypt lleva sal, así que no se puede usar un índice único. Al guardar, el PIN nuevo se compara contra el del dueño y el de todos los mozos, también los desactivados, para que reactivar no choque. Si se repite, la respuesta es 409. Mínimo 6 caracteres.
5. **Login:** un solo campo. Se compara primero con el dueño y después con los mozos activos. El límite de intentos queda igual. Un PIN de mozo desactivado da "PIN incorrecto".
6. **Cookie:** `<vence>.<rol>.<idMozo|->.<firma>`.
   - Las sesiones del dueño se firman con la huella de su PIN.
   - Las de un mozo, con la huella del PIN del dueño más su `pin_hash` y su `active`.
   - Cambiar el PIN de un mozo o desactivarlo cierra solo sus sesiones. Cambiar el PIN del dueño cierra todas.
   - La huella de cada mozo se recuerda 15 s: en otra instancia del servidor el corte puede tardar hasta eso.
   - **Al publicar, todos vuelven a entrar una vez,** porque el formato de la cookie cambia.
7. **Permisos:**
   - `requireStaff` devuelve también `{ waiter: { id, name } }`.
   - Las rutas de mozos usan `requireAdminPin` (solo el dueño).
   - `GET /api/admin/auth` devuelve el rol y el nombre.
   - Las acciones de `src/lib/tables.ts` reciben quién las hace.
8. **API:**
   - `GET /api/waiters` y `POST /api/waiters` (`{ name, pin }`);
   - `PATCH /api/waiters/[id]` (`{ name? , pin? , active? }`);
   - no hay DELETE, y el hash nunca sale del servidor.
9. **Dónde se ve el nombre:** la comanda dice "MESA 4 · RONDA 2 · Juan". También aparece en el detalle de la mesa del panel y en `/mozo`.
10. **Tests (vitest):** login con varios PIN, PIN duplicado rechazado (contra el dueño y contra otro mozo), mozo desactivado que pasa a 401, cambio de PIN que cierra solo esa sesión, cambio del PIN del dueño que cierra todas, migración desde `waiter_pin` y el respaldo sin tabla.

## Decisiones abiertas (cada una con su recomendación)

1. **¿El mozo cobra?** Recomiendo que **sí**, como deja hoy el servidor, y que quede registrado quién cobró.
2. **¿Estado "Lista para servir"?** Recomiendo que **no** en esta etapa.
   - El planchero no usa pantalla, así que alguien de caja tendría que tocar "Lista" en cada ronda: más trabajo justo en el pico.
   - A cambio, el mozo ve "En cocina · 12 min" en la ficha y en la ronda.
   - Si después hace falta, es un estado nuevo en `orders.status` y un paso en flow.ts.
3. **¿Lo cobrado por cada mozo en Ganancias y en el cierre?** Recomiendo que **sí**, como un bloque de solo lectura: "Cobrado por mozo: Juan `$ X` · Ana `$ Y`", que sale de `closed_by_name`. No cambia ningún cálculo. Se haría después del backend.
4. **¿Desde el celular se imprime?** Recomiendo que **no**.
   - La ronda aparece en "En la plancha" del panel y la comanda la imprime la caja.
   - En `/mozo`, "Ver cuenta" muestra la precuenta en pantalla para enseñársela al cliente.
   - La precuenta en papel la imprime la caja desde el detalle de la mesa.
5. **Mesas y sectores:** se usa `settings.tables` y el diseño funciona igual con 4 que con 30 (lo prueba la etapa 3).
6. **¿Abrir una mesa lleva directo a Cargar ronda?** Recomiendo que **sí**.
