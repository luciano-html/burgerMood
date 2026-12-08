---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/components/store","src/app/p/[code]/page.tsx","src/app/privacidad/page.tsx"]
---

# Surface Brief: tienda (`/`, `/p/…`, `/privacidad`)

- **Mode:** persuade
- **Audiencia y tarea:** cliente en el celular, desde Instagram o WhatsApp; elegir y mandar el pedido en menos de un minuto.
- **Contenido real:** carta y fotos del local; «Mejor hamburguesa Burger Festival SF 2026».
- **Restricciones:** checkout solo Efectivo y Transferencia; el seguimiento conserva la espera previa a la confirmación, el sondeo, el sonido y el vencimiento.
- **Línea Premium y Best Seller:** lista fija en `src/components/store/highlights.ts`.

## Direction contract

- **THESIS:** La carta impresa del local, usable con el pulgar. Rechaza la grilla genérica de delivery con cards iguales sobre gris o negro.
- **OWN-WORLD:** Papel crema, naranja del logo con tinta encima, serif condensada en mayúsculas, guarda de rombos y fotos recortadas.
- **STORY:** Ve si está abierto, elige una promo o una burger, tamaño, quita o agrega, revisa el total, manda por WhatsApp y sigue el pedido.
- **FIRST VIEWPORT:** Logotipo `burger·mood`, estado Abierto/Cerrado y «Mi pedido»; guarda de rombos; escenario naranja con la burger destacada, tamaños y «Agregar» visibles en 375 px; abajo empiezan las promos.
- **FORM:** «Mostrador» (propuesta 4 elegida por el usuario entre cinco): escenario fijo con el producto elegido y nombres en grilla; sheets nativos y barra de carrito fija; rombos de `docs/design-referencias/diamantitos.png`.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
