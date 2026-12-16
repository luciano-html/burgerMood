# Adaptación — Burger Mood (MVP)

> Plan surgido de la entrevista (skill `adaptar-logica-de-negocio`) sobre la plantilla **campeonesBurger**.
> Mapa de referencia: `docs/LOGICA_DE_NEGOCIO.md`. Estado: **Fases 0 a 3 hechas (ver §9). La Etapa 3 (panel) espera la aprobación del usuario.**
> Regla del usuario: **no generar interfaz (UI) hasta que él lo indique.** Los push a GitHub los hace él.

---

## 1. El negocio

- **Burger Mood** (`@burger.mood_`), hamburguesería en **Mateo Booz 1745, Santo Tomé (Santa Fe)**.
- Mejor hamburguesa Burger Festival SF 2026. ~20,6 mil seguidores.
- Hoy usa **OlaClick** (`burgermood.ola.click`): checkout por WhatsApp, delivery + retiro + **mesas** (QR de autopedido apagado), pagos efectivo / transferencia / "otro", 17 zonas por polígono.
- WhatsApp del local: `543424674766`. Horario en OlaClick: todos los días 18:00–23:30 (la bio dice "Miércoles a Lunes": **confirmar si cierran los martes**).
- **Argumento de venta:** reemplazar OlaClick, agregando seguimiento en vivo, comanda 80 mm, cierre de caja con insumos y soporte local.

---

## 2. Decisiones por rama

| Rama | Decisión |
|---|---|
| Encaje | Mismo modelo de la plantilla (web arma y guarda, WhatsApp confirma y cobra) + **gestión de mesas**. |
| Mesas | **El mozo carga las rondas desde el panel.** Sin QR en el MVP. La base queda lista para QR: `token` en la sesión de mesa y `source` (`mozo`/`qr`) en cada ronda. |
| Identidad | Marca Burger Mood, como la carta impresa: fondo crema / papel cálido, naranja del logo `#FF5426`, texto casi negro (detalle en `DESIGN.md`). Logo de OlaClick (475 px) para la demo; pedir alta resolución / SVG. |
| Códigos | Pedidos `BM-001`. Cuentas de mesa `M<mesa>-<correlativo>` (ej. `M4-012`). |
| Catálogo | Hamburguesas en Simple/Doble/Triple con papas incluidas (`patties`). Promos = `combos`. Dips, fritas, bebidas, postres = precio único. |
| Agregados | **Nuevo:** agregados con precio **dentro del ítem**. Lista única a nivel de categoría hamburguesas; cada producto puede ocultar los que no aplican. Precio recalculado en el servidor. |
| Pan | **Fijo por producto, sin selector.** El "cambio de pan" queda **fuera del MVP**. |
| Insumos del cierre | **5 tipos de medallón** contados por separado (carne, smash, blend, pollo, lentejas). Panes por tipo. **3 quesos** (cheddar, dambo, azul) con descuento por chip "sin" y suma por agregado. El medallón extra hereda el tipo de su burger. |
| Zonas | **8 zonas, una por precio** ($2.000, 2.500, 3.000, 3.500, 4.000, 5.000, 6.000, 6.500). Se renombran con barrios desde Configuración. Zona automática por mapa: fuera del MVP (primer ítem del completo). |
| Pagos | Efectivo, Transferencia y **Tarjeta/QR** (este último **solo en mesas y mostrador**). |
| Pago de mesa | **Pagos mixtos:** la cuenta se cierra con uno o más pagos `{método, monto}` cuya suma debe ser **exactamente** el total. Sin división por persona. |
| Acceso | **Dos PIN:** dueño (todo) y mozo (Mesas + ver Pedidos, sin borrar; sin Ganancias, Configuración ni Carta). Rol en la cookie y **chequeado en cada ruta de la API**. |
| Flujo de ronda | Al "Enviar a cocina" entra directo a `preparing` + comanda 80 mm con "MESA 4 · RONDA 2" (sin precios). Luego **"Servida"**. **Precuenta** = ticket 80 mm con precios de todas las rondas. |
| WhatsApp | Igual que la plantilla. Las mesas no mandan WhatsApp. |
| Localización | Igual que la plantilla: Argentina, ARS, UTC-3, característica `342`. |
| Mesas de la demo | 10 mesas, sector único "Salón" (Mesa 1 a Mesa 10). Editable desde Configuración. |

---

## 3. Modelo de datos nuevo / modificado

### 3.1 Tablas nuevas

**`tables`** — mesas del local
- `id`, `name`, `area` (sector), `capacity`, `is_active`, `created_at`
- El orden lo da un array en settings (`table_order`), **sin** columna `position`.

**`table_sessions`** — una cuenta de mesa abierta/cerrada
- `id` (UUID), `code` (`M4-012`), `table_id`, `table_name` (snapshot)
- `status`: `open` → `bill_requested` → `closed`
- `guests`, `token` (aleatorio, para QR futuro)
- `payments jsonb`: `[{ method: 'cash'|'transfer'|'card', amount }]`
- `subtotal`, `total` (snapshot al cerrar)
- `status_history jsonb`: `[{ status, at }]`
- `opened_at`, `closed_at`, `closure_id`, `created_at`, `updated_at`
- Regla: **una sola sesión `open|bill_requested` por mesa** (índice único parcial).
- El estado de la mesa (libre / ocupada / pidió cuenta) **se deriva** de la sesión activa; no se guarda en `tables`.

### 3.2 Cambios en `orders`
- `fulfillment_type`: suma `dine_in`.
- `source`: suma `table` (con `table_source`: `mozo` | `qr`, siempre `mozo` en el MVP).
- `table_session_id` (nullable), `round_number`.
- `status`: suma `served` (solo rondas de mesa).
- `payment_method`: suma `card` (solo POS y mesas).
- `status_history jsonb` en **todos** los pedidos desde el día uno.
- `OrderItem.addons`: `[{ id, name, unitPrice, quantity, pattiesDelta?, patty_type?, cheese? }]` (snapshot).

### 3.3 Cambios en `products` / `settings`
- `Product.patty_type`: `carne` | `smash` | `blend` | `pollo` | `lentejas`.
- `Product.hidden_addons: string[]`.
- Módulos de receta: `cheese_type` (`cheddar` | `dambo` | `azul`) en lugar del booleano `isCheddarSlices` (con compatibilidad).
- `settings.addons: AddonConfig[]` (`{id, name, price, effect}`), `settings.table_order`, `settings.waiter_pin` (hash scrypt).

### 3.4 Cierre de caja
- Entran: pedidos `completed` sin `closure_id` **que no sean de mesa** + **sesiones de mesa `closed`** sin `closure_id`.
- Rondas de mesas abiertas: **no entran**.
- `card_amount` nuevo. Invariante: `cash + transfer + card = total`.
- Para mesas, los montos por medio salen de `table_sessions.payments`, no de `orders.payment_method`.
- `supplies_summary`: `patties_by_type`, `breads`, `cheeses_by_type`, más envases y extras como hoy.

### 3.5 Compatibilidad pre-migración
Cada columna / constraint nueva lleva fallback en `repository.ts` (regla de AGENTS.md). `schema.sql` sigue idempotente y autocontenido.

---

## 4. Mapa de cambios (archivo → qué cambia)

| Archivo | Cambio |
|---|---|
| `src/types/domain.ts` | Tipos de §3: `Table`, `TableSession`, `Payment`, `AddonConfig`, `OrderItem.addons`, `patty_type`, `cheese_type`, roles. |
| `supabase/schema.sql` | Tablas `tables`, `table_sessions`; columnas y constraints nuevos en `orders`, `products`, `store_settings`, `cash_closures`; seed Burger Mood. |
| `src/lib/repository.ts` | `createOrder` (prefijo `BM-`, agregados), `openTableSession`, `addRound`, `markRoundServed`, `requestBill`, `closeTableSession` (valida pagos = total), `moveTableSession`, cierre de caja ampliado, fallbacks. Contador atómico para códigos (función SQL) en vez de máximo + 1. |
| `src/lib/addons.ts` (nuevo) | Resolución de agregados visibles por producto y cálculo de precio de línea con agregados (servidor). |
| `src/lib/supplies.ts` | Medallones por tipo, quesos por tipo, panes; agregados suman medallones / quesos. |
| `src/lib/admin-auth.ts` | Rol `owner` / `waiter` en la cookie firmada; `requireRole()`. Cambio de cualquier PIN invalida sesiones. |
| `src/app/api/tables/**` (nuevo) | CRUD de mesas (dueño). |
| `src/app/api/table-sessions/**` (nuevo) | Abrir, agregar ronda, servida, pedir cuenta, cerrar y cobrar, mover (mozo y dueño). |
| Rutas existentes | Revisar cada una con `requireRole` (Ganancias, Configuración, Carta y borrar pedidos: solo dueño). |
| `src/lib/whatsapp.ts` | Nombre "BURGER MOOD", prefijo, agregados en el mensaje del cliente. |
| `api/orders/lookup/route.ts` | `normalizeCode` para `BM-`. |
| `src/data/initial-catalog.ts` | Carta real (§8), agregados, 8 zonas, 10 mesas, settings (WhatsApp, dirección, horario). |
| `src/lib/developer.ts`, `/privacidad` | Contacto y textos de Burger Mood / desarrollador. |
| UI (**solo cuando el usuario lo indique**) | Sección Mesas, chips de agregados, precuenta, cobro mixto, login con rol, marca, comanda con encabezado de mesa, cierre con tarjeta e insumos por tipo. |

---

## 5. Orden de trabajo

### Fase 0 — Base (½ día)
1. Copiar campeonesBurger **sin `.git`** a `F:\Proyectos\burgerMood`.
2. Verificar `.gitignore` con `git check-ignore -v .env.local data/` (y que esté en UTF-8).
3. Commit inicial (push: lo hace el usuario).
4. Proyecto Supabase nuevo + Vercel nuevo + variables (`SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SESSION_SECRET`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`).

### Fase 1 — Adaptación y catálogo (2–3 días, sin UI nueva)
1. Prefijo `BM-`, textos de WhatsApp, settings, privacidad, developer.
2. Carta inicial completa (§8), 8 zonas, horario.
3. `patty_type`, `cheese_type`, panes por producto → `supplies.ts`.
4. Agregados: tipos, `addons.ts`, recálculo en `createOrder` / edición / POS, insumos.
5. Medio `card` (solo POS/mesas) y `card_amount` en el cierre.

### Fase 2 — Mesas, backend (3 días)
1. Schema + tipos + fallbacks.
2. Repositorio y API de mesas y sesiones, con `status_history`.
3. Cierre de caja con sesiones y pagos mixtos.
4. Dos PIN y `requireRole` en todas las rutas.

### Fase 3 — UI (cuando el usuario lo indique; diseñar antes en mockup)
Sección Mesas, agregados en tienda/POS, precuenta, cobro mixto, login con rol, marca.

### Fase 4 — Demo vendible (1 día)
Seed creíble, circuito completo de punta a punta, manual de 1 página, backup de Supabase, canal y horario de soporte definidos.

---

## 6. Tests

**A adaptar (por prefijo, textos o conteos):** `order-trace.test.ts`, `whatsapp-links.test.ts`, `shipping.test.ts`, `unit.test.ts` (insumos), `auth.test.ts` (roles).

**Nuevos (donde se pierde plata):**
- Precio de línea con agregados = base + Σ agregados, recalculado en servidor; un agregado oculto o inexistente se rechaza.
- Agregados suman medallones y quesos del tipo correcto; "sin cheddar" descuenta.
- Cuenta de mesa = Σ rondas (sin las borradas).
- No se puede cerrar una mesa si Σ pagos ≠ total; montos negativos rechazados.
- Cierre: `cash + transfer + card = total`; rondas de mesas abiertas no entran; sesiones cerradas sí, con sus pagos mixtos.
- Una sola sesión activa por mesa.
- Mozo: 403 en Ganancias, Configuración, Carta y borrar pedido.
- `card` rechazado en pedidos web.

---

## 7. Riesgos y pendientes

**Pedirle al dueño:**
- Receta de **Glitch** (sin descripción en OlaClick) y fetas por medallón de **Crispy**.
- Barrios de cada zona de envío.
- Logo en alta resolución / SVG.
- ¿Cierran los martes?
- Cantidad real de mesas y sectores.
- Alias / CBU para transferencias.

**Fuera del MVP (proyecto completo):**
- QR de autopedido en mesa (ronda "a confirmar" por el mozo, token por sesión).
- Zona automática por mapa (OlaClick ya lo tiene: es lo primero que va a extrañar).
- Cambio de pan.
- División de cuenta por persona, propina, juntar mesas, usuarios por mozo, plano visual, KDS, reservas, facturación AFIP.

**Comercial:** Campeones Burger también está en Santo Tomé; definir la postura antes de la reunión.

---

## 8. Carta relevada de OlaClick (2026-12-02)

### Promos (combos)
- PROMO OTOMANA — 2 Persas Dobles + 2 papas — $31.000
- PROMO LEONIDAS — 2 Espartas Dobles + 2 papas — $30.500
- PROMO CHEESE — 2 Cheeses Simples + 2 papas — $23.000
- PROMO NORUEGA — 2 Oslos Simples + 2 papas — $27.000

### Hamburguesas (Simple / Doble / Triple, con papas)
| Producto | Pan | Medallón | Queso (S/D/T) | Resto | Precios |
|---|---|---|---|---|---|
| Cheese | Papa | carne 120 g | cheddar 2/4/4 | sin aderezo | 12.500 / 14.500 / 16.500 |
| Cheese Bacon | Papa | carne | cheddar 2/3/4 | bacon | 13.500 / 15.500 / 17.500 |
| Persa | Papa | carne | cheddar 2/4/4 | panceta, aderezo gourmet, barbacoa | 15.500 / 17.500 / 19.500 |
| Macedonia | Papa | carne | cheddar 2/4/6 | cebolla caramelizada, panceta crispy, alioli, barbacoa | 16.000 / 18.000 / 20.000 |
| BLT | Papa | carne | cheddar 2/4/6 | bacon, lechuga, tomate, gourmet | 15.500 / 17.500 / 19.500 |
| Sumeria | Papa | carne | azul (1 por medallón) | tomate, champiñones, rúcula, alioli | 16.000 / 18.000 / 20.000 |
| Esparta | Papa | carne | cheddar 2/4/6 | cebolla cruda, mostaza, ketchup | 15.000 / 17.000 / 19.000 |
| Griega | Papa | carne | dambo 2/4/6 | lechuga, tomate, huevo, pepinillos, cebolla, gourmet | 15.000 / 17.000 / 19.000 |
| Denver | Papa | smash | cheddar 2/4/6 | sin aderezo | 15.000 / 17.000 / 19.000 |
| Oklahoma | Martin's | smash | cheddar 2/4/6 | cebolla a la plancha | 17.000 / 19.000 / 21.000 |
| California | Martin's | blend 120 g | cheddar 2/4/6 | — | 17.000 / 19.000 / 21.000 |
| Crispy | ? | pollo (a confirmar) | ? | **receta pendiente** | 17.000 / 19.000 / 21.000 |
| Glitch | ? | ? | ? | **receta pendiente** | 16.000 / 18.000 / 20.000 |
| Egipcia | Queso sin TACC | carne | cheddar 2/4/6 | lechuga, tomate, huevo, pepinillos, cebolla, gourmet | 15.500 / 17.500 / 19.500 |
| Inglesa | Papa | lentejas | dambo 2/4 | lechuga, tomate, huevo, pepinillos, cebolla, gourmet | 17.000 / 19.000 (sin triple) |
| Oslo | Papa | pollo | cheddar 2 | lechuga, tomate, pepinillos, cebolla, richeleu | 15.500 (solo simple) |
| Paty Melt | Molde | smash doble | cheddar | cebolla caramelizada, mayonesa | 17.500 (solo doble) |
| Tramposa | Papa | carne doble | cheddar | cebolla caramelizada, mayo chipotle, bacon bits | 19.000 (solo doble) |
| Menú Infantil | Papa | carne | cheddar 2 | mayonesa, jugo en cajita, juguete | 13.000 |

> Nota: la Persa Triple dice "Medallón Doble con 4 fetas" en OlaClick (probable error de carga); confirmar.

### Fritas & aros (precio único)
Caja de aros de cebolla (dip barbacoa) $10.500 · Caja de papas fritas (dip cheddar) $10.500 · Nuggets de pollo $12.000

### Dips — $3.500 c/u
Cheddar · Barbacoa · Alioli · Mayonesa · Ketchup · Bacon picado

### Agregados (lista única)
Medallón extra con cheddar $4.500 · Extra cheddar en fetas $3.000 · Cebolla caramelizada $2.000 · Bacon en tiras $2.000 · Huevo $2.000 · Porción extra de papas $5.000
(*Swap de pan $5.000: fuera del MVP.*)

### Bebidas
Coca Cola 500 ml $3.900 · Fanta 500 ml $3.900 · Sprite 500 ml $3.900 · Heineken lata 500 ml $5.000 · Latas de cerveza 473 ml $4.200

### Postres
Postres $5.500

### Zonas de envío (demo)
Zona 1 $2.000 · Zona 2 $2.500 · Zona 3 $3.000 · Zona 4 $3.500 · Zona 5 $4.000 · Zona 6 $5.000 · Zona 7 $6.000 · Zona 8 $6.500

---

## 9. Estado de la implementación

### Fase 0 — hecha (2026-12-03)
- Repo `luciano-html/burgerMood` con la plantilla sin historial. Supabase `burgerMood` (sa-east-1, ref `ikzcrmnklxclqjpxbpuh`). Vercel `burgermood` (gru1) conectado a GitHub, con todas las variables.

### Fase 1 — hecha (2026-12-05), solo datos, reglas y API (sin UI)
- **Identidad:** `src/lib/brand.ts` (`STORE_NAME`, `ORDER_CODE_PREFIX = "BM"`). Códigos `BM-001`, buscador, reportes, WhatsApp y URL pública.
- **Carta:** `src/data/initial-catalog.ts` con la carta relevada (§8): 19 burgers, 4 promos, fritas, 6 dips, 5 bebidas, postre. Categorías: Hamburguesas, Fritas & Aros, Dips, Bebidas, Postres. Recetas en `KNOWN_BURGER_MODULES`. 8 zonas. Horario todos los días 18:00–23:30.
- **Fotos:** `scripts/olaclick-images.json` + `scripts/upload-images.mjs` (sube las fotos de OlaClick al bucket `imagenesBurguers/productos/`). Dips de ketchup y bacon y el postre usan el logo hasta tener foto.
- **Insumos por tipo:** `Product.patty_type`, `ProductIngredientModule.cheese_type`; el cierre guarda `patties_by_type` y `cheeses_by_type` (además de `total_patties` y `total_cheddar_slices` para la UI actual). Panes nuevos en `normalizeBreadName`.
- **Agregados:** `settings.addons` (`src/lib/addons.ts`), `Product.hidden_addons`, `OrderItem.addons` + `basePrice`. `unitPrice` = base + agregados, así el resto del sistema (totales, cierre, WhatsApp) no cambia. Se anteponen al comentario ("+ Bacon en tiras · Sin cebolla") para que lleguen a la comanda sin tocar la UI. Al editar, un agregado que ya estaba conserva su precio.
- **Tarjeta / QR:** `payment_method: "card"` solo en mostrador (la web y la edición de pedidos web lo rechazan). `cash_closures.card_amount`.
- **Schema:** `addons`, `patty_type`, `hidden_addons`, `card_amount`, constraint de `payment_method`; seed de settings de Burger Mood.
- **Tests:** `tests/burgermood.test.ts` (agregados, insumos por tipo, tarjeta) + los de la plantilla adaptados. 92 en verde.

### Fase 2 — hecha (2026-12-08), mesas: solo backend y API (sin UI)
- **Modelo:** mesas en `settings.tables` (`src/lib/tables-config.ts`; el orden del array es el orden). Cuentas en la tabla `table_sessions` (`TableSession`): `open` → `bill_requested` → `closed` (o `cancelled` si se libera sin rondas), con `status_history`, `token` para el QR futuro y `payments` mixtos. Índice único parcial: **una sola cuenta activa por mesa**.
- **Rondas:** cada ronda es un `Order` con `source: "table"`, `fulfillment_type: "dine_in"`, `table_session_id`, `round_number` y `table_source: "mozo"`. Nace en `preparing` (va directo a cocina y al kanban) y pasa a `served`. Se anulan (`cancelled`), no se borran ni se editan como pedidos sueltos.
- **Historial de estados** (`status_history`) en todos los pedidos desde ahora.
- **Lógica:** `src/lib/tables.ts`. Cobrar exige que no quede ninguna ronda en cocina y que los pagos sumen **exactamente** el total; si dos celulares cobran a la vez, gana uno.
- **API:** `POST /api/tables` (abrir) y `GET|POST /api/tables/[id]` con `action`: `add_round`, `serve_round`, `cancel_round`, `request_bill`, `close`, `move`, `cancel`.
- **Cierre de caja:** suma los pedidos sueltos por su medio de pago y las mesas cobradas por sus pagos. Cada mesa es **un** detalle (todas sus rondas) con `table_session_code` y `payments`. Las mesas abiertas no entran. `table_sessions_count` nuevo.
- **Dos PIN:** `settings.waiter_pin` (hash, nunca sale del servidor). La cookie lleva el rol firmado (`<vence>.<rol>.<firma>`); cambiar cualquiera de los dos PIN cierra todas las sesiones. Todas las rutas existentes quedan **solo para el dueño** (403 al mozo); el mozo usa `/api/tables*` y ve `/api/state` sin cierres de caja.
- **Tests:** `tests/mesas.test.ts` (103 en verde en total).
- **Nota:** al pasar a cookies con rol, las sesiones abiertas antes de este cambio se cierran una vez.

### Fase 3 — Etapa 1 hecha (2026-12-08): documentos de diseño
- `PRODUCT.md`, `DESIGN.md` y `.impeccable/` (superficies tienda y panel) regenerados para Burger Mood. Las pantallas todavía no cambiaron.
- **Línea Premium y Best Seller:** lista fija en `src/components/store/highlights.ts` (decisión del usuario: sin edición del dueño). Veggie sale de `patty_type`.
- **Crispy:** corregida a carne con la receta de la carta impresa (2 fetas de cheddar por medallón, asumido). Falta actualizar la fila en Supabase.

### Fase 3 — Etapa 2 hecha (2026-12-08): tienda
- Diseño «Mostrador» (propuesta 4) con guarda de rombos. Escenario fijo + nombres en grilla; reemplaza al carrusel de promos, a las cards y a la barra de categorías.
- `AddonPicker`, `Sheet` y `Stepper` en `src/components/shared/` (para reusar en el panel).
- Agregados en detalle, carrito, checkout y seguimiento; el navegador manda solo `{ id, quantity }`.
- En esta etapa el panel quedó con el aspecto anterior (se retiró en la Etapa 3).
- Probado en local de punta a punta: pedido con agregados, espera, seguimiento, buscador, local cerrado, 320/375/1280 px.

### Fase 3 — Etapa 3 hecha (2026-12-08): panel (a aprobar)
- Panel completo con `DESIGN.md`; se borraron el tema azul/dorado, Barlow/Manrope y `src/app/admin/layout.tsx`.
- **Acceso por rol:** el mozo entra a Mesas y solo ve Mesas y Pedidos (lectura). En las mesas puede hacer todo, incluido cobrar, porque así lo permite el servidor.
- **Mesas:** grilla por sector, abrir, rondas, servir / anular, comanda "MESA 4 · RONDA 2", precuenta 80 mm, cobro mixto, mover y liberar.
- Rondas en cocina, agregados y Tarjeta / QR en mostrador y edición, cierre con tarjeta, mesas e insumos por tipo, editores de agregados, mesas y PIN del mozo, y `patty_type` / `hidden_addons` / `cheese_type` en el editor de platos.
- La cabecera del panel es fija solo en pantallas anchas (en celular tapaba media pantalla).
- Probado en local (1280 y 375 px): pedido web con agregados → cocina → cierre; mesa con 2 rondas → servir → precuenta → cobro mixto → cierre; login de mozo y su 403.
- **Límites conocidos:** el servidor no informa si ya hay PIN de mozo (el campo arranca vacío); al editar, dos líneas del mismo producto y tamaño toman el precio anterior de la primera; en Supabase el panel recibe los últimos 120 pedidos, así que la vista previa del cierre podría no ver rondas muy viejas (el cierre lo calcula el servidor).
- **Falta probar en el local:** impresión en la térmica de 80 mm (comanda de mesa y precuenta).

### Tienda rehecha (2026-12-12)
- La vista del cliente se rehízo con la estructura de `alfajorconpapas.com` y la marca Burger Mood (reemplaza al «Mostrador»). El panel no cambió.
- Suma: fotos en toda la carta, carrito que sobrevive a recargar, checkout por pasos, «Recibimos tu pedido» con botón para mandar el WhatsApp, «TOTAL sin envío» en el mensaje y contacto de `/privacidad` corregido al del local.
- **Pendiente:** recortes sin fondo de Crispy, Glitch, Tramposa, Macedonia, Paty Melt e Infantil; fotos de los dips (hoy comparten una) y del postre; probar en un teléfono real desde el navegador de Instagram.

### Dos versiones para elegir (2026-12-12)
- `/` es un menú de demos; `/v1` es la tienda con portada gigante y `/v2` la de carrito al costado (referencia `pedidos.capyburgers.com`, sin puntos ni cuentas). Mismos pedidos, carrito guardado y panel.
- **Pendiente:** que el dueño elija; se pone la ganadora en la raíz y se borran la otra, el menú, el selector flotante (`DemoSwitcher`) y la cookie `cb_demo`. No publicar el menú a clientes reales más de lo necesario.

- **Versión 3 (`/v3`):** eliminada el 2026-12-14. Sus piezas que usan V1 y V2 (detalle, carrito, checkout y animaciones) quedaron en `src/components/store/shared/` y `src/app/tienda-comun.css`.

### Rediseño del panel, en prueba (2026-12-12)
- `/panel` ofrece dos diseños (Comandera y Salón) sobre el mismo backend y el selector de versiones suma el gestor original de `/admin`, que sigue siendo el panel en uso. La lógica está en `src/components/admin/hooks/`, así las reglas se cambian una sola vez.
- Carta, Ganancias y Configuración todavía no se rediseñaron. Datos de demo locales: `scripts/seed-demo.mjs`.
- **Pendiente:** que el dueño elija; se completa esa versión, reemplaza a `/admin` y se borran las demás.

### Notas
- El PIN inicial sigue siendo `2022`: cambiarlo desde Configuración apenas se use en producción (mínimo 6 caracteres).
- Las recetas de Cheese (triple 4 fetas) y Cheese Bacon (2/3/4) no son lineales en OlaClick; la app cuenta 2 fetas por medallón. Confirmar con el local.

---

## 10. Checklist de componentes de la Fase 3 (UI)

Qué hace falta en pantalla para usar lo que ya está en el backend. **Nuevo** = componente a crear; **Modificar** = existe y se adapta.

### Cliente (tienda)
- [x] **Nuevo `AddonPicker`**: chips con precio y cantidad 1–5. Solo los agregados de `settings.addons` disponibles y no ocultos (`getAvailableAddonsForProduct`). Se reusa en POS, edición y rondas.
- [x] **Modificar `ProductDialog`**: suma `AddonPicker`; precio = (base + agregados) × cantidad; manda `addons: [{ id, quantity }]`.
- [x] **Modificar carrito (`StorefrontClient`)**: agregados por línea; misma burger con agregados distintos = líneas separadas.
- [x] **Modificar `CheckoutDialog`**: resumen con agregados; **sin** Tarjeta/QR (el servidor lo rechaza en la web).
- [x] **Modificar `OrderTrackingClient`**: agregados en el detalle.
- [x] **Marca**: `layout`, header, `CampeonesEmblem` → `BurgerMoodEmblem`, `/privacidad`.

### Gestor — acceso
- [x] **Modificar login por PIN (`AdminClient`)**: leer `role` de `/api/admin/auth`; el mozo entra directo a Mesas.
- [x] **Modificar navegación (`SectionIndex`)**: al mozo se le ocultan Ganancias, Carta, Configuración y borrar/editar pedidos; manejar el 403.

### Gestor — Mesas (sección nueva)
- [x] **Nuevo `TablesPanel`**: `settings.tables` + `state.table_sessions`, con el polling del panel.
- [x] **Nuevo `TableGrid` / `TableCard`**: estado (libre / abierta / pidió cuenta), tiempo abierta, total, rondas en cocina; agrupadas por sector.
- [x] **Nuevo `OpenTableDialog`**: personas → `POST /api/tables`.
- [x] **Nuevo `TableSessionSheet`**: detalle (`GET /api/tables/[id]`), rondas y acciones.
- [x] **Nuevo `RoundComposer`** (o `PosOrderDialog` adaptado): arma la ronda con agregados → `add_round`.
- [x] **Nuevo `RoundRow`**: Servida (`serve_round`) / Anular (`cancel_round`).
- [x] **Nuevo `PreBillTicketDialog`**: precuenta 80 mm **con precios** (sin rondas anuladas) + `request_bill`.
- [x] **Nuevo `TablePaymentDialog`**: pagos mixtos, falta/sobra en vivo, "Cobrar" solo si suma exacto → `close`; aviso si hay rondas en cocina.
- [x] **Nuevo `MoveTableDialog`**: mesa libre → `move`.
- [x] **Nuevo botón Liberar mesa**: `cancel`, solo sin rondas vigentes.

### Gestor — pedidos y cocina
- [x] **Modificar kanban (`AdminClient`)**: rondas en "En preparación" con "Mesa 4 · Ronda 2"; al pasar a `served` salen; no se editan ni borran como pedido.
- [x] **Modificar `ThermalTicketDialog`**: encabezado "MESA 4 · RONDA 2" en rondas.
- [x] **Modificar `PosOrderDialog`**: `AddonPicker` + Tarjeta/QR.
- [x] **Modificar `EditOrderDialog`**: `AddonPicker` + Tarjeta/QR solo en mostrador.
- [x] **Modificar tarjetas de pedido**: etiqueta "Tarjeta / QR" (hoy cae como Efectivo).

### Gestor — Ganancias
- [x] **Modificar `EarningsPanel` y diálogo de cierre**: `card_amount`, `table_sessions_count`, mesas como un detalle con sus pagos, aviso de mesas abiertas.
- [x] **Modificar insumos del cierre**: `patties_by_type`, `cheeses_by_type` y panes.

### Gestor — Carta y Configuración
- [x] **Nuevo `AddonsEditor`**: `settings.addons` (precio, medallones extra, queso extra, disponible).
- [x] **Nuevo `TablesEditor`**: `settings.tables` (nombre, código, sector, capacidad, activa, orden).
- [x] **Nuevo `WaiterPinField`**: poner/quitar PIN del mozo (mín. 6); avisa que cierra sesiones.
- [x] **Modificar `NewDishDialog` / `EditProductDialog`**: `patty_type`, `hidden_addons` y `cheese_type` por ingrediente.

**Reusar:** `AddonPicker` (tienda, POS, edición, rondas), ticket 80 mm (comanda y precuenta, cambia solo si muestra precios), `UndoBanner` para anular rondas.
