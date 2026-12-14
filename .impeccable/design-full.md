---
name: "Burger Mood"
description: "Tienda de Burger Mood con fotos grandes para pedir desde el celular, y panel operativo para caja y mozos."
colors:
  paper: "#fbf4e9"
  surface: "#fffcf6"
  sunken: "#f3e9da"
  line: "#e2d4c0"
  line-strong: "#8c7b68"
  ink: "#1d1d1b"
  ink-soft: "#4f433a"
  ink-muted: "#6b5d50"
  orange: "#ff5426"
  orange-hover: "#ff6e45"
  orange-deep: "#b83a12"
  orange-deep-hover: "#9a2f0c"
  orange-tint: "#ffe6dc"
  white: "#ffffff"
  veggie: "#2f6b3c"
  veggie-tint: "#e3f1df"
  danger: "#a3141f"
  danger-tint: "#fce4e4"
  warn: "#6e4b00"
  warn-tint: "#ffedbf"
  amber: "#ffc23d"
  carta: "#efe0c8"
  blue: "#1f4c8f"
  blue-tint: "#e2ecfa"
  indigo: "#45368f"
  indigo-tint: "#ebe7f8"
  void: "#5e544b"
  void-tint: "#ede6dc"
  night: "#1d1d1b"
  night-deep: "#151412"
  night-raised: "#292623"
  night-line: "#453f39"
  night-soft: "#d3c8ba"
  plum: "#7a2466"
  plum-tint: "#f7e3f1"
  petrol: "#0b5563"
  petrol-tint: "#dceff2"
  ticket-paper: "#ffffff"
  ticket-ink: "#000000"
typography:
  v3-display:
    fontFamily: "Bebas Neue, sans-serif"
    fontSize: "7.5rem"
    fontWeight: 400
    lineHeight: 0.88
  v3-title:
    fontFamily: "Bebas Neue, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 400
    lineHeight: 0.95
  v2-display:
    fontFamily: "Sofia Sans Extra Condensed, sans-serif"
    fontSize: "5rem"
    fontWeight: 800
    lineHeight: 0.95
  v2-title:
    fontFamily: "Sofia Sans Extra Condensed, sans-serif"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 0.95
  poster-hero:
    fontFamily: "Bebas Neue, sans-serif"
    fontSize: "6rem"
    fontWeight: 400
    lineHeight: 0.9
  poster-title:
    fontFamily: "Bebas Neue, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 400
    lineHeight: 1
  poster-section:
    fontFamily: "Bebas Neue, sans-serif"
    fontSize: "2rem"
    fontWeight: 400
    lineHeight: 1
  poster-card:
    fontFamily: "Bebas Neue, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1
  wordmark:
    fontFamily: "Young Serif, Georgia, serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.01em"
  display:
    fontFamily: "Noto Serif Display, Georgia, serif"
    fontSize: "2.5rem"
    fontWeight: 900
    lineHeight: 0.98
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 75"
  headline:
    fontFamily: "Noto Serif Display, Georgia, serif"
    fontSize: "1.875rem"
    fontWeight: 800
    lineHeight: 1.05
    fontVariation: "'wdth' 75"
  product:
    fontFamily: "Noto Serif Display, Georgia, serif"
    fontSize: "1.375rem"
    fontWeight: 800
    lineHeight: 1.05
    fontVariation: "'wdth' 75"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.45
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.25
  mono:
    fontFamily: "JetBrains Mono, monospace"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.35
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
  3xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.orange-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  button-ghost:
    textColor: "{colors.orange-deep}"
    height: "44px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    height: "44px"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
  section-pill:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.orange-deep}"
    rounded: "{rounded.pill}"
    padding: "6px 20px"
  badge:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  badge-veggie:
    backgroundColor: "{colors.veggie-tint}"
    textColor: "{colors.veggie}"
  card-product:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "12px"
  card-premium:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
  card-promo:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "16px"
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "48px"
  table-header:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink-soft}"
  status-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "12px"
---

# Design System: Burger Mood

<!-- SEED: definido con el usuario antes de implementar. Los tokens son los que se van a usar; al terminar las etapas 2 y 3, correr `/impeccable document` para ajustarlos a lo construido. -->

## Overview

**Creative North Star de la tienda: "El cartel de la hamburguesería".** La comida se ve primero: portada crema con una burger recortada gigante, cinta naranja en movimiento, carta clara con tarjetas blancas y fichas de foto crema (negra solo en modo oscuro) y letra gorda de cartel en mayúsculas. La estructura y la actitud se tomaron de `alfajorconpapas.com` (decisión del usuario, 2026-12-12); los colores, el logo, los textos y las fotos son de Burger Mood.

**Panel:** "El mantel de la casa", sin cambios: papel, tinta, serif condensada y color reservado para estados.

Hay una sola paleta y dos superficies:

- **Tienda** (`/`, `/p/…`, `/privacidad`): mobile-first, expresiva. Todo cuelga de `.tienda` (`src/app/tienda.css`, `StoreShell`) para no tocar el panel.
- **Panel** (`/admin`): denso y legible de un vistazo.

**Key Characteristics:**
- De día, portada, hojas y carta claras; tinta solo en el pie y la barra de anuncio. La carta se vuelve negra en modo oscuro.
- Naranja de marca como superficie (con tinta encima), no como texto fino sobre claro.
- En la tienda, Bebas Neue en mayúsculas para nombres y títulos; Archivo para todo lo demás. En el panel, Noto Serif Display.
- Cada estado operativo lleva color, ícono y palabra.

## Versión 2 de la tienda (demo)

Mientras el dueño elige, hay dos diseños: `/v1` (el de arriba) y `/v2`; la raíz es un menú para entrar a cada uno. Cuando elija, se pone el ganador en la raíz y se borra el otro.

La versión 2 toma la estructura de `pedidos.capyburgers.com` con la marca Burger Mood: franja naranja con el envío, cabecera fija, portada en tarjeta `sunken` con burger recortada, aros finos y sello «Con papas», buscador, pestañas, tarjetas en dos columnas con «+», carrito y checkout de la versión 3 (botón flotante, panel lateral, dos pasos y sus movimientos, con la letra de la versión 2; pedido del usuario), «Cómo pedir» y seguimiento en línea de tiempo vertical. Todo cuelga de `.tienda-v2` (`src/app/tienda-v2.css`). Títulos en Sofia Sans Extra Condensed; el resto en DM Sans. Radios de 12–16 px; los botones no son píldoras.

El seguimiento (`/p/…`) usa el estilo de la última versión visitada (cookie `cb_demo`).

### Versión 3

Estructura y movimiento de `kupeburgers.com` con la marca Burger Mood (`/v3`, `.tienda-v3`, `src/app/tienda-v3.css`). Los colores de la marca, como las otras versiones: papel crema, naranja con tinta encima en las acciones y la cinta, y tinta en el anuncio y el pie (pedido del usuario: no usar el blanco y negro de la referencia). Bebas Neue y DM Sans. Franja, cabecera, cinta, portada, carta con filtros fijos al bajar, destacados y filas desplegables con «+ / −», «Horarios y ubicación», carrito lateral y checkout en dos pasos.

Movimiento (todo se apaga con `prefers-reduced-motion`): entrada en cascada de la portada, cinta de 20 s, apariciones al bajar (0,7 s), fichas que se elevan y acercan la foto, botón de agregar que salta, filas que se abren (0,4 s) con «+» que se vuelve «−» con rebote, carrito que salta, panel lateral y hojas que entran y salen, aviso «agregado» y pulso en «Continuar». Solo en esta versión: no llevar estos efectos a las otras ni al panel sin pedido.

## Colors

Papel cálido, tinta casi negra y un naranja rojizo sacado del logo. Estrategia: **Committed** en la tienda (el naranja ocupa regiones enteras: cabecera, Línea Premium, acción principal) y **Restrained** en el panel.

### Primary
- **Naranja Mood** (`orange`): color exacto del logo. Relleno de acción principal, cabecera de marca, escenario de la tienda, rombos. Siempre con texto `ink`.
- **Naranja Cocido** (`orange-deep`): el naranja que se puede leer. Texto y bordes naranjas sobre papel, links, precios destacados, borde de las píldoras.
- **Naranja Aguado** (`orange-tint`): fondo de selección suave.

### Neutral
- **Papel** (`paper`): fondo de página. **Hoja** (`surface`): cards y barras. **Hundido** (`sunken`): cabeceras de tabla, columnas, esqueletos de carga.
- **Tinta** (`ink`), **Tinta suave** (`ink-soft`) y **Tinta apagada** (`ink-muted`): tres niveles de texto, todos cálidos.
- **Renglón** (`line`): separadores decorativos. **Renglón fuerte** (`line-strong`): bordes de campos y controles (3:1 o más).

### Semantic
- **Veggie** (`veggie`): únicamente para marcar productos veggie. No significa «ok».
- **Peligro** (`danger`): borrar, anular, errores. **Aviso** (`warn` sobre `warn-tint`).

### Estados operativos (panel)

| Estado | Texto / fondo | Ícono (lucide) | Etiqueta |
|---|---|---|---|
| Mesa libre | `ink-soft` / `surface`, borde `line-strong` punteado | `Circle` | Libre |
| Mesa ocupada | `blue` / `blue-tint` | `Users` | Ocupada |
| Pidió la cuenta | `ink` / `amber` | `Receipt` | Pidió cuenta |
| En cocina | `orange-deep` / `orange-tint` | `Flame` | En cocina |
| Servida / entregada | `indigo` / `indigo-tint` | `Check` | Servida |
| Anulada | `void` / `void-tint`, texto tachado en el detalle | `Ban` | Anulada |
| Pendiente de confirmar | `warn` / `warn-tint` | `Clock` | Pendiente |

| Medio de pago | Texto / fondo | Ícono |
|---|---|---|
| Efectivo | `warn` / `warn-tint` | `Banknote` |
| Transferencia | `plum` / `plum-tint` | `ArrowRightLeft` |
| Tarjeta / QR | `petrol` / `petrol-tint` | `CreditCard` |

### Contraste verificado (WCAG)

| Par | Ratio |
|---|---|
| `ink` sobre `paper` / `surface` / `sunken` | 15.45 / 16.49 / 14.05 |
| `ink-soft` sobre `paper` | 8.75 |
| `ink-muted` sobre `paper` / `surface` / `sunken` | 5.81 / 6.20 / 5.29 |
| `ink` sobre `orange` / `orange-hover` | 5.26 / 6.08 |
| `orange-deep` sobre `paper` / `surface` / `orange-tint` | 5.26 / 5.62 / 4.82 |
| `white` sobre `orange-deep` / `danger` | 5.75 / 7.84 |
| `veggie` sobre `veggie-tint` | 5.45 |
| `danger` sobre `danger-tint` | 6.48 |
| `warn` sobre `warn-tint` | 6.79 |
| `ink` sobre `amber` | 10.48 |
| `blue`, `indigo`, `void`, `plum`, `petrol` sobre su tinte | 7.08, 7.95, 5.96, 7.58, 7.09 |
| `line-strong` sobre `paper` (borde de control) | 3.73 |
| `white` sobre `orange` | 3.21, **no usar** |
| `orange` como texto sobre `paper` | 2.94, **no usar** |

### Named Rules
**La regla del logo.** Sobre el naranja de marca va tinta, nunca blanco.

**La regla del naranja que se lee.** Si el naranja es texto, ícono fino o borde sobre papel, es `orange-deep`.

**La regla del verde.** El verde quiere decir veggie y nada más.

## Typography

**Logotipo:** Young Serif, `burger·mood` en minúsculas con punto medio.
**Display:** Noto Serif Display, ancho 75, pesos 800 y 900, en mayúsculas.
**Cuerpo e interfaz:** Archivo (400–800).
**Mono:** JetBrains Mono.

Todas de Google Fonts, cargadas con el cargador de fuentes de Next (se auto-hospedan; no suma librerías ni toca la CSP).

**Character:** la serif condensada y gorda es la voz de la carta impresa; Archivo es la letra de las descripciones, limpia a tamaño chico.

### Hierarchy
- **Display** (900, 2.5rem; 3rem desde `md`): nombre de la promo y título de pantalla del seguimiento.
- **Headline** (800, 1.875rem): títulos de diálogo y de la Línea Premium.
- **Product** (800, 1.375rem, mayúsculas): nombre de cada producto y texto de las píldoras de sección.
- **Title** (Archivo 700, 1.125rem): subtítulos, totales, nombre de mesa y cliente.
- **Body** (400, 1rem): texto corrido y campos de formulario (16 px evita el zoom de iOS). Máximo 70ch.
- **Small** (500, 0.875rem): descripciones de producto y datos densos del panel.
- **Label** (700, 0.75rem): badges y chips de estado. Es el tamaño mínimo.
- **Mono** (700): códigos `BM-001` y `M4-012`, alias de transferencia y ticket.

### Named Rules
**La regla de la carta.** Mayúsculas en nombres de producto y títulos; las descripciones van en oración.

**La regla de las cifras quietas.** Todo precio, contador y hora usa `tabular-nums`.

**La regla del título solo.** Nada de antetítulos chicos arriba de un encabezado.

## Layout

Escala de espaciado de 4 px: `4, 8, 12, 16, 24, 32, 48`. Grupos apretados, secciones separadas, y más aire arriba de un título que abajo.

**Tienda:** ancho máximo 1120 px, en este orden:
1. Cabecera (logo, estado con horario, «Mi pedido»; en menos de 430 px queda solo el ícono).
2. Portada: título gigante, burger recortada (`HERO_SLUG`), «Elegí tu burger» y el premio. Desde 768 px, texto a la izquierda y foto a la derecha.
3. Cinta naranja inclinada con los nombres de las burgers (decorativa).
4. Carta sobre `night`: píldoras de categoría fijas y secciones numeradas con cantidad de opciones. Burgers, promos y fritas en 1 / 2 / 4 columnas; dips, bebidas y postres en 2 / 3 / 5.
5. Pie sobre `night-deep`: acciones, dirección, horarios por día y legales.

La barra del carrito flota abajo solo si hay productos y respeta `env(safe-area-inset-bottom)`.

**Panel:** `max-width: 1280px`. PC de caja: kanban de 4 columnas y grillas de mesas. Celular del mozo: una columna, mesas de a 2, acción principal pegada abajo. Sin rombos (solo la pantalla del PIN).

**Breakpoints:** 375 px (base de diseño), `sm` 640, `md` 768, `lg` 1024, `xl` 1280.

**Controles:** 44 × 44 px como mínimo; 48 px los principales y los campos. Separación mínima entre objetivos: 8 px.

## Elevation & Depth

Papel sobre papel: la profundidad sale del tono (`paper` → `surface`) y de un borde fino. Solo flota lo que tapa contenido. Cada elemento usa **borde o sombra**, no los dos.

### Shadow Vocabulary
- **Barra flotante** (`box-shadow: 0 8px 24px -8px rgba(61, 35, 15, 0.35)`): carrito y acción fija del mozo.
- **Sheet** (`box-shadow: 0 24px 56px -16px rgba(61, 35, 15, 0.45)`): diálogos, sobre un fondo `rgba(29, 29, 27, 0.55)` sin desenfoque.
- **Levantada** (`box-shadow: 0 6px 16px -10px rgba(61, 35, 15, 0.30)`): hover de card tocable, en lugar de su borde.

### Motion
- Duraciones: 120 ms (toque), 200 ms (diálogo y selección), 320 ms (barra de carrito).
- Curva: `cubic-bezier(0.22, 1, 0.36, 1)`.
- Tienda: la burger de la portada llega desde abajo una vez, la cinta avanza sin parar, la foto de la ficha se acerca al pasar el mouse, y el carrito sube y salta al agregar. Sin animaciones de entrada por sección.
- Panel: solo el borde que late en un pedido recién entrado.
- Con `prefers-reduced-motion: reduce`: sin desplazamientos ni escalas, sin scroll suave; el pedido nuevo queda con un anillo fijo.

## Shapes

- `sm` 8 px: miniaturas y celdas. `md` 12 px: campos y tarjetas de estado. `lg` 16 px: cards y diálogos.
- `pill`: botones, chips, badges y títulos de sección.
- En celular los diálogos suben desde abajo (16 px arriba, 0 abajo); desde `sm` van centrados.
- **Título de sección de la tienda:** número en una placa naranja y nombre en cartel, sobre una regla clara.
- **Destellos** (estrella de 4 puntas del logo): separan los nombres en la cinta.
- La guarda de rombos ya no se usa en la tienda.
- Íconos de línea: `lucide-react`, trazo 2.

## Components

### Buttons
- **Primario:** píldora `orange` con texto `ink` 800, 48 px. Uno por vista: agregar, confirmar, próximo paso, cobrar.
- **Secundario:** píldora `surface` con borde `line-strong`.
- **Ghost:** texto `orange-deep` subrayado al hover.
- **Peligro:** `danger` con texto blanco; en reposo, las acciones destructivas van como ghost en `danger`.
- **WhatsApp:** secundario con ícono; no suma un verde nuevo.

### Chips
- **Agregado (AddonPicker):** chip con nombre y precio. Elegido: `ink` con texto `surface`, `Check` y un paso a paso de 1 a 5 con botones de 44 px.
- **Quitar ingrediente:** chip normal; quitado queda `danger-tint`, texto `danger` tachado y `X`.
- **Tamaño:** opciones en fila con nombre y precio; la elegida con fondo `orange-tint` y borde de 2 px `orange-deep`.

### Badges
- **Best Seller:** `ink` con texto `surface`.
- **Veggie:** `veggie-tint` con `Leaf`.
- **Con papas:** se dice una vez por sección y en el detalle del producto.

### Cards
- **Ficha de producto (tienda):** `night-raised`, foto sobre `surface` (4:3; cuadrada en las chicas), nombre en cartel, badges, ingredientes hasta 3 líneas y precio. Toda la ficha abre el detalle. Agotado: foto apagada y etiqueta.
- **Fotos:** los PNG recortados se apoyan sobre la ficha; una promo se arma con los recortes de sus burgers; una foto con fondo propio llena la ficha; sin foto (logo de relleno) la ficha es solo texto.
- **Detalle:** foto arriba, tamaños en filas, quitas, agregados, comentario y «Agregar» fijo.
- **Checkout:** carrito → Entrega → Datos → Dirección (solo envío) → Pago → Revisar, con barra de progreso, volver y errores bajo cada campo.
- Nunca una card dentro de otra.

### Sheet / diálogo
`<dialog>` nativo abierto con `showModal()`, `closedby="any"` y `overscroll-behavior: contain`. Cabecera con título Headline y cerrar de 44 px; cuerpo con scroll; acción principal fija al pie.

### Inputs
Fondo `white`, borde de 1 px `line-strong`, 48 px, etiqueta siempre visible arriba. Placeholder en `ink-muted`.

### Tabla
Cabecera `sunken` en Label, filas separadas por `line`, números a la derecha con `tabular-nums`, filas tocables de 48 px. En celular cada fila pasa a ser un bloque etiqueta / valor.

### Tarjeta de estado (mesa y pedido)
`status-card` con borde completo del color del estado, chip con ícono y palabra, código en mono, tiempo transcurrido, total y **un solo** botón con el próximo paso. Los comentarios van encuadrados en `warn-tint`.

### Estados de interacción
- **Hover:** primario `orange-hover`; secundario fondo `sunken`; card, sombra Levantada.
- **Focus visible:** `outline: 3px solid` `ink` con `outline-offset: 2px`. Sobre fondos `ink`, el anillo es `orange`.
- **Disabled:** fondo `sunken`, texto `ink-muted`, borde punteado, y al lado el motivo cuando no es obvio.
- **Error:** borde `danger`, mensaje `danger` con ícono debajo del campo, diciendo qué pasó y cómo seguir.
- **Cargando:** el botón mantiene su ancho, muestra `Loader2` y un verbo («Enviando…»). Listas: esqueletos `sunken`.
- **Vacío:** ícono de línea, una frase y la acción para salir de ahí.
- **Selección de texto y caret:** `orange` con `ink`; caret `orange-deep`.

### Deshacer
`UndoBanner` en línea, dentro de la vista o del diálogo activo, nunca un toast fuera de un modal abierto.

### Ticket térmico de 80 mm
Blanco y negro puros, JetBrains Mono, 72 mm imprimibles, sin grises ni rombos.
- **Comanda:** sin ningún precio. Encabezado grande con el código o «MESA 4 · RONDA 2», ítems con agregados y quitas, comentarios en caja de 2 px, dirección encuadrada en delivery y total de medallones.
- **Precuenta:** mismo ticket **con** precios, total de la mesa y sin rondas anuladas.

## Do's and Don'ts

### Do:
- **Do** poner tinta sobre el naranja de marca.
- **Do** usar `orange-deep` para texto y bordes naranjas sobre papel.
- **Do** acompañar cada estado con ícono y palabra.
- **Do** mostrar completos los nombres de zonas, mesas y agregados (sin `truncate`).
- **Do** apoyar las fotos recortadas sobre la ficha crema, sin marcos ni placas con texto.
- **Do** escribir los precios entre backticks en Markdown de agentes (`$ 2.000`).

### Don't:
- **Don't** usar texto blanco sobre `orange`.
- **Don't** usar verde para algo que no sea veggie.
- **Don't** poner antetítulos arriba de un encabezado.
- **Don't** usar franjas de color de un solo lado: borde completo, tinte o ícono.
- **Don't** usar emojis como íconos.
- **Don't** meter rombos en la tienda ni en las pantallas operativas del panel.
- **Don't** copiar verde, lemas ni fotos de la referencia de la tienda.
- **Don't** mostrar precios en la comanda de cocina.
- **Don't** usar grises neutros: todo gris es cálido.
- **Don't** dejar restos de la marca anterior (azul marino, celeste, dorado, Barlow, emblema de Campeones).

## Modo oscuro e inclinaciones (tienda)

- Los tokens de color viven en `tailwind.config.ts`.
- Las tres versiones y el seguimiento tienen modo oscuro (`src/app/tema.css`, botón `ThemeToggle`). Sigue al sistema hasta que la persona elige; el cambio se abre en círculo desde el botón y sin animación con `prefers-reduced-motion`. El panel no cambia.
- Los colores `paper`, `surface`, `sunken`, `line`, `ink`, `orange-deep` y `danger` son variables. Los bloques negros (`on-ink`), las fichas de foto y todo lo que va sobre naranja o tinte claro mantienen los valores claros.
- Los cortes y las cintas inclinadas bajan de izquierda a derecha. Las tarjetas de producto van derechas.
- De día, la carta va en `carta` (`#efe0c8`), un tono más oscuro que la portada, para que el corte inclinado se lea sin líneas agregadas; las tarjetas son blancas.
- La versión 1 usa las letras de la 3 (Bebas Neue y DM Sans, no Archivo) y sus mismos detalle de producto, carrito lateral y checkout. Su marca de agua «Burger Mood» va chica, a la izquierda, apoyada en la cinta.
