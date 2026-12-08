# Product

<!-- impeccable:product-schema 1 -->

> Ante cualquier contradicción de reglas de negocio, mandan `docs/ADAPTACION_burgerMood.md` y `src/types/domain.ts`. El aspecto visual vive en `DESIGN.md`.

## Platform

web

## Stack

Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS 3.4. Supabase (Postgres y Storage, solo desde el servidor), desplegado en Vercel. Sin variables cloud, cae a un respaldo local (`data/demo-db.json`).

## Users

- **Cliente:** pide desde el celular, llegando por Instagram (`@burger.mood_`) o WhatsApp, casi siempre a la noche y con hambre. Quiere ver fotos, precios claros y mandar el pedido armado sin escribirlo a mano.
- **Empleado de caja (PC):** recibe pedidos, contesta y cobra por WhatsApp, carga ventas de mostrador, imprime comandas y cierra la caja. Trabaja apurado y con interrupciones.
- **Mozo (celular):** abre mesas y carga rondas de pie, con una mano. Ve Mesas y Pedidos; no borra ni edita pedidos y no ve ganancias, carta ni configuración.
- **Dueño:** define carta, agregados, mesas, zonas, horarios y PIN, y revisa ganancias e insumos.

El planchero no usa pantalla: trabaja con la comanda impresa en 80 mm.

## Product Purpose

Reemplazar a OlaClick (`burgermood.ola.click`) con una tienda propia y un panel que cubra delivery, retiro, mostrador y salón.

Éxito:
- El cliente arma y manda un pedido desde el celular en menos de un minuto, y el pedido queda guardado en el servidor **antes** de abrir WhatsApp.
- La caja ve cada pedido y cada mesa sin releer chats, y el cierre da el mismo total que cobraron.
- El mozo carga una ronda sin volver a la caja.

## Positioning

Lo que se suma sobre OlaClick: seguimiento del pedido en vivo, comanda de 80 mm para la plancha, cuentas de mesa con rondas y cobro mixto, cierre de caja con conteo de insumos por tipo y soporte local.

## Operating Context

- **Local:** Mateo Booz 1745, Santo Tomé (Santa Fe). Delivery, retiro y salón.
- **Horario cargado:** todos los días 18:00–23:30, configurable. *Abierto: la bio dice «miércoles a lunes»; confirmar si cierran los martes.*
- **WhatsApp del local:** `543424674766`. Los clientes mandan su pedido ahí; el envío se confirma y se cobra a mano por ese chat.
- **Pagos:** Efectivo y Transferencia en la web. Tarjeta/QR solo en mostrador y mesas.
- **Mesas:** el mozo carga las rondas desde el panel; cada ronda va directo a cocina. La demo trae 10 mesas en un sector «Salón».
- **Envío:** 8 zonas por precio; en pedidos web nace «a confirmar» y lo fija la caja.

## Capabilities and Constraints

- Hamburguesas en Simple / Doble / Triple, todas con papas. Quita de ingredientes en un toque, agregados con precio (solo categorías con tamaños; nunca combos ni bebidas) y comentario por ítem.
- Promos como combos; fritas, dips, bebidas y postres a precio único.
- El precio lo recalcula siempre el servidor.
- Pedidos `BM-001`; cuentas de mesa `M<mesa>-<correlativo>`.
- Ningún estado avanza solo por tiempo. La app no agrega mensajes automáticos de WhatsApp.
- El navegador no habla con Supabase: todo pasa por `/api`, con sondeo cada 2,5 s.

### Qué no es

- No tiene pagos online.
- No tiene cuentas de cliente ni registro.
- No hay pantalla de cocina (KDS), reservas, facturación AFIP ni división de cuenta por persona.
- Fuera del MVP: autopedido por QR, zona automática por mapa, cambio de pan.

## Brand Commitments

- **Nombre:** Burger Mood. Logotipo `burger·mood`, en minúsculas con punto medio.
- **Logo:** hamburguesa de línea con destellos, tinta sobre naranja (`imagenesBurguers/productos/logo.png`, 475 px). *Pendiente: SVG o alta resolución.*
- **Identidad:** la de la carta impresa del local (`docs/design-referencias/`).
- **Tono:** cercano y simple, español rioplatense con voseo.

## Evidence on Hand

- Mejor hamburguesa del Burger Festival SF 2026.
- Fotos reales de producto (recortes sobre fondo transparente en su mayoría), tomadas de lo que el local publica en OlaClick.
- Carta impresa fotografiada y carta relevada de OlaClick (§8 del plan). Difieren en algunos productos y bebidas: confirmar con el dueño.
- No hay reseñas, testimonios ni cifras de ventas: no inventarlos.

## Product Principles

1. **El pedido primero se guarda, después se conversa.** WhatsApp confirma y cobra; la app es el registro.
2. **El mismo total en todos lados:** tienda, panel, mensaje, precuenta y cierre.
3. **La comanda es para cocinar:** sin precios, con cantidades y comentarios a la vista.
4. **Nada se pierde por un toque de más:** lo destructivo se puede deshacer o pide confirmación, y la sincronización no pisa un formulario abierto.

## Accessibility & Inclusion

WCAG 2.1 AA, foco visible por teclado, controles de 44 px como mínimo, ningún estado comunicado solo por color y respeto de `prefers-reduced-motion`.
