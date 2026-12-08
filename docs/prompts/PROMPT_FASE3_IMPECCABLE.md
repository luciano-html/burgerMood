# Prompt — Fase 3 (UI con impeccable)

**Cómo usarlo:** abrí Claude CLI en `F:\Proyectos\burgerMood` y pegá el bloque de abajo tal cual (empieza con `/impeccable`).

**Antes de correrlo:**
1. `git push` de lo último.
2. Correr `supabase/schema.sql` completo en el SQL Editor de Supabase (mesas incluidas).

---

```text
/impeccable Vas a hacer la Fase 3 de Burger Mood: regenerar PRODUCT.md y DESIGN.md, rediseñar la TIENDA (cliente) y agregar lo que falta en el PANEL (empleados). Trabajá en 3 etapas y FRENÁ al final de cada una para que yo apruebe.

## Leé primero
- AGENTS.md
- docs/ADAPTACION_burgerMood.md completo. Lo importante:
  - §2 y §3: decisiones y modelo
  - §9: qué hace ya el backend
  - §10: CHECKLIST DE COMPONENTES. Es tu lista de trabajo: tildá cada ítem ([x]) en el doc cuando lo termines.
- docs/design-referencias/: fotos de la carta impresa (carta-hamburguesas.png, carta-bebidas.png, carta-especiales-extras-postres.png) y README.md con la marca observada. Miralas.
- Logo: https://ikzcrmnklxclqjpxbpuh.supabase.co/storage/v1/object/public/imagenesBurguers/productos/logo.png
- PRODUCT.md, DESIGN.md, .impeccable/design.json y .impeccable/surfaces/ son de CAMPEONES (otra marca). Reemplazalos todos, no los uses de base.

## Identidad de Burger Mood
- Hamburguesería de Santo Tomé (Santa Fe), Mejor hamburguesa del Burger Festival SF 2026. Vende por delivery, retiro y salón. Hoy usa OlaClick; esta app lo reemplaza.
- Fondo crema / papel cálido. Naranja rojizo de marca (aprox. #E8552B–#F05A28; sacá el exacto del logo). Texto casi negro/marrón oscuro. Verde suave solo para veggie.
- Nombres de producto en display gruesa, condensada y en MAYÚSCULAS. Logotipo "burger·mood" en minúsculas con punto medio. Descripciones en sans chica.
- Damero naranja/blanco tipo mantel en bordes y guardas. Títulos de sección en píldoras con borde naranja. Bloque naranja para la "Línea Premium" (California, Oklahoma, Tramposa). Badge "BEST SELLER". Íconos de línea simples.
- Tono cercano, en español rioplatense.

## ETAPA 1 — PRODUCT.md y DESIGN.md (frená y mostrámelos)
1. Regenerá PRODUCT.md para Burger Mood:
   - usuarios: cliente que pide desde el celular por Instagram/WhatsApp; empleado de caja en PC; mozo en el celular; dueño
   - objetivos y tono
   - qué NO es: sin pagos online ni cuentas de cliente
2. Creá DESIGN.md y regenerá .impeccable/ con dos superficies: "tienda" (mobile-first, marca expresiva) y "panel" (operativo: denso, legible con apuro, mismos tokens y menos decoración, para celular del mozo y PC de caja). Incluí:
   - tokens de color con contraste AA verificado
   - fuentes concretas (Google Fonts) con su escala
   - espaciado, radios y sombras
   - componentes: botón, chip, píldora, card de producto, card de promo, badge, sheet/diálogo, input, tabla, tarjeta de estado
   - estados: hover, focus visible, disabled, error, cargando, vacío
   - colores de estado operativo: libre, ocupada, pidió cuenta, en cocina, servida, anulada; Efectivo, Transferencia y Tarjeta/QR
   - motion con prefers-reduced-motion
   - targets ≥ 44 px
   - ticket térmico de 80 mm en blanco y negro

## ETAPA 2 — Tienda (después de mi OK; frená al terminar)
Hacé todos los ítems "Cliente (tienda)" de §10 con un rediseño completo:
- src/components/store/*
- src/app/layout.tsx, page.tsx y privacidad/page.tsx
- globals.css y tailwind.config.ts
- CampeonesEmblem → BurgerMoodEmblem

Puntos clave:
- AddonPicker es un componente compartido (src/components/shared/), porque después lo usan el POS, la edición y las rondas. Usá getAvailableAddonsForProduct de src/lib/addons.ts. Solo aplica a categorías con pricing_mode "burgers"; nunca combos ni bebidas.
- ProductDialog muestra tamaño, quitas, AddonPicker y comentario. El precio es (base + agregados) × cantidad y se manda items[].addons = [{ id, quantity }].
- En el carrito, la misma burger con agregados distintos son líneas separadas.
- El checkout es solo Efectivo y Transferencia (NO Tarjeta/QR: el servidor lo rechaza en la web).
- Que no quede ningún "Campeones" visible (verificalo con grep). El título es "Burger Mood — Pedidos online · Santo Tomé".
- En el seguimiento mantené la espera previa a la confirmación, el polling, el sonido y el vencimiento.

## ETAPA 3 — Panel de empleados (después de mi OK)
Hacé todos los ítems "Gestor" de §10 aplicando el DESIGN.md (superficie panel).
- Acceso:
  - El login lee `role` de /api/admin/auth.
  - El mozo (role "waiter") entra directo a Mesas y solo ve Mesas y Pedidos, en lectura y sin borrar ni editar.
  - Ocultá todo lo demás y mostrá bien los 403.
- Mesas (sección nueva): TablesPanel, TableGrid/TableCard, OpenTableDialog, TableSessionSheet, RoundComposer, RoundRow, PreBillTicketDialog, TablePaymentDialog, MoveTableDialog y el botón Liberar mesa.
  - API: POST /api/tables y GET|POST /api/tables/[id] con action add_round | serve_round | cancel_round | request_bill | close | move | cancel. Leé src/app/api/tables/** y src/lib/tables.ts.
  - Datos: state.settings.tables + state.table_sessions (el mismo polling del panel). El total y las rondas en cocina salen de GET /api/tables/[id].
  - Cobro: lista de pagos { method, amount } con falta/sobra en vivo, y "Cobrar" habilitado solo si suma exacto. Si hay rondas en cocina, mostralo y ofrecé marcarlas servidas.
  - Precuenta: ticket 80 mm CON precios, sin rondas anuladas. Comanda: encabezado grande "MESA 4 · RONDA 2". Reutilizá ThermalTicketDialog.
  - Anular ronda: con confirmación o UndoBanner. Las rondas no se editan ni se borran desde Pedidos.
- Pedidos y cocina:
  - Las rondas aparecen en "En preparación" con "Mesa N · Ronda N" y al pasar a `served` salen.
  - El AddonPicker va en PosOrderDialog y EditOrderDialog.
  - Tarjeta/QR va en el POS y en la edición solo de pedidos de mostrador.
  - En las tarjetas, la etiqueta "Tarjeta / QR" (hoy se ve como Efectivo).
- Ganancias:
  - card_amount, table_sessions_count y cada mesa como un detalle con sus pagos.
  - Aviso de mesas abiertas que no entran en el cierre.
  - Insumos: patties_by_type, cheeses_by_type y panes.
- Carta y Configuración:
  - AddonsEditor (settings.addons), TablesEditor (settings.tables; el orden del array es el orden) y WaiterPinField (mínimo 6; avisa que cierra las sesiones abiertas). Todo vía PATCH /api/settings.
  - En NewDishDialog/EditProductDialog: patty_type, hidden_addons y cheese_type por ingrediente.

## Reglas
- NO toques backend: src/lib/**, src/app/api/**, src/types/**, supabase/**, tests/**. Las reglas de negocio se importan de src/lib, no se duplican. Si falta un dato o un endpoint, FRENÁ y avisame.
- El precio que manda el navegador es solo informativo: el servidor recalcula.
- No auto-avances estados por tiempo. No mandes mensajes de WhatsApp nuevos.
- Sin librerías nuevas salvo que me preguntes.
- Un formulario abierto no se pisa con el polling (guards "dirty", como ya hace el panel).
- Al final de cada etapa:
  - npm run typecheck, npm test y npm run build en verde.
  - impeccable detect --json src tiene que dar [] (si toca .impeccable/hook.cache.json, restauralo).
  - Revisá en 375 px y en desktop, con foco por teclado y con prefers-reduced-motion.
- En la Etapa 3, recorré el circuito completo una vez:
  - pedido web con agregados → confirmación → cocina → cierre
  - mesa con 2 rondas → servir → precuenta → cobro mixto → cierre de caja
  - login de mozo
- Te autorizo a commitear al final de cada etapa (commits por tema en español, explicando el porqué). NO hagas git push: lo hago yo. Nunca commitees data/, .env* ni .impeccable/hook.cache.json.
- Actualizá docs/ADAPTACION_burgerMood.md (tildes de §10 y estado en §9) y AGENTS.md con lo que cambió.
- Hablame en español rioplatense, claro y sin relleno.
```
