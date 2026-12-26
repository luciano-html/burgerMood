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

<!-- impeccable:design-map -->
Name: Burger Mood
Colors: primary: orange #ff5426; neutral: paper #fbf4e9; semantic: veggie #2f6b3c; primary: orange-deep #b83a12; neutral: ink #1d1d1b; semantic: danger #a3141f
Fonts: Bebas Neue (v3-display, v3-title); Sofia Sans Extra Condensed (v2-display, v2-title); Bebas Neue (poster-hero, poster-title, poster-section, poster-card); Young Serif (wordmark); Noto Serif Display (display, headline, product); Archivo (title, body, small, label); JetBr...
Spacing: xs 4px, sm 8px, md 12px, lg 16px, xl 24px, 2xl 32px, 3xl 48px
Radius: sm 8px, md 12px, lg 16px, pill 9999px
Elevation:
- Barra flotante: 0 8px 24px -8px rgba(61, 35, 15, 0.35)
- Sheet: 0 24px 56px -16px rgba(61, 35, 15, 0.45)
- Levantada: 0 6px 16px -10px rgba(61, 35, 15, 0.30)
Don't:
- Don't usar texto blanco sobre `orange`.
- Don't usar verde para algo que no sea veggie.
- Don't poner antetítulos arriba de un encabezado.
- Don't usar franjas de color de un solo lado: borde completo, tinte o ícono.
- Don't usar emojis como íconos.
- Don't meter rombos en las pantallas operativas del panel ni en la tienda v2 (la v1 los usa como elemento de la marca, ver «Tienda v1»).
- Don't copiar verde, lemas ni fotos de la referencia de la tienda.
- Don't mostrar precios en la comanda de cocina.
- Don't usar grises neutros: todo gris es cálido.
- Don't dejar restos de la marca anterior (azul marino, celeste, dorado, Barlow, emblema de Campeones).
- Don't poner más de una acción principal por tarjeta de pedido ni por pantalla del panel: lo secundario va detrás de «Más» o «Más acciones».
- Don't usar color para el medio de pago ni para datos que no son etapa ni acción.
- Don't esconder atajos de teclado ni dejar botones de solo ícono en los encabezados.
Do:
- Do poner tinta sobre el naranja de marca.
- Do usar `orange-deep` para texto y bordes naranjas sobre papel.
- Do acompañar cada estado con ícono y palabra.
- Do mostrar completos los nombres de zonas, mesas y agregados (sin `truncate`).
- Do apoyar las fotos recortadas sobre la ficha crema, sin marcos ni placas con texto.
- Do escribir los precios entre backticks en Markdown de agentes (`$ 2.000`).
- Do escribir las etapas y los pasos con el glosario de abajo, igual en /admin, los paneles y /mozo.
- Do que el próximo paso de cada pedido esté siempre en el mismo lugar de la tarjeta y diga verbo + objeto.
Map: src/app/tienda.css
Map: src/app/tienda-v2.css
Map: src/app/tienda-comun.css
Map: tailwind.config.ts
Map: src/app/tema.css
Map: src/app/tienda-v1.css
Full: .impeccable/design-full.md (read a section when you need its detail)

## Paneles de empleados: carga cognitiva

Reglas que salieron de reducir la carga de /admin, los paneles de prueba y /mozo (medición en `.impeccable/review/carga-cognitiva/`). La pregunta de cada pantalla es «¿qué hago ahora?» y se contesta en menos de 2 segundos.

- **Una acción principal por tarjeta y por pantalla.** Lo poco frecuente (editar, eliminar, volver, reportar, WhatsApp, sonido, cerrar sesión) va detrás de «Más» (encabezado) o «Más acciones» (pedido).
- **Encabezado corto:** estado del local, búsqueda, «Pedido de mostrador» y «Cerrar caja» a la vista; el resto en «Más». En celular el encabezado no es fijo y la navegación va en un solo renglón.
- **Color solo para la etapa y para la acción principal.** El medio de pago es texto con ícono, sin color. La alerta roja es solo para lo que falla.
- **Estados con ícono, color y palabra;** nada se resuelve solo por color.
- **Sesión y red:** si la sesión se cae, el panel vuelve al PIN (nunca queda un tablero vacío); sin red se avisa con un renglón fijo.
- **Selector de demos:** los encabezados le dejan lugar (`demo-gap`), no lo tapan.

Glosario (una sola palabra por cosa):

| Cosa | Palabra |
|---|---|
| Etapas | Para contestar, Listos para cocina, En plancha, En reparto, Para retirar, Entregados |
| Mesa | Libre, Ocupada, En cocina, Pidió la cuenta, Servida |
| Pasos | Confirmar pedido, Mandar a cocina, Mandar a reparto, Dejar para retirar, Marcar entregado, Marcar servida |
| Otros | Pedido de mostrador, Cerrar caja, Cerrar sesión, Cambiar de mozo, Reportar un problema |

## Tienda v1: identidad de marca

La tienda `/v1` usa la identidad reconstruida de las piezas de Instagram (`referencias/BRAND_IDENTITY/`, mockup en la página 12 de `BRAND_IDENTITY_MASTER.fig`). Todo cuelga de `.tienda-v1` (`src/app/tienda-v1.css`), así la v2, el seguimiento, la privacidad y el panel no cambian. Los tokens `carta` y `night.*` de Tailwind son variables para que la v1 los pise.

| Sección | Claro | Noche |
|---|---|---|
| Portada | Naranja `#FF5426` + textura de plástico arrugado; tinta `#1D1D1B` | Tinta `#1D1D1B` lisa, sin grano; crema `#FCECDC` |
| Palabra script y botón principal | Tinta (botón tinta con texto crema) | Naranja (botón naranja con texto tinta) |
| Cinta de nombres | Tinta con texto crema; damero tinta pegado debajo | Naranja con texto tinta; damero crema |
| Carta | Amarillo mostaza `#FFC502`; rombos rojo `#F42C20`; píldora activa negra con amarillo | Rojo profundo `#8E211A`; rombos naranja; píldora activa crema |
| Promos (carrusel) | Banda de borde a borde rojo `#F42C20` + papel plegado; título tinta, rombos amarillo, fichas crema | Banda negra `#000000` + plástico arrugado; título crema, rombos naranja, fichas tinta con borde salmón `#D27774` |
| Fichas | Crema `#FCECDC`, borde kraft `#CFBBA2` | Tinta `#1D1D1B` |
| Pie | Tinta | Negro `#000000` |

- **Letras:** Space Grotesk (titulares en mayúsculas y cuerpo), Gloock (nombres de producto y de promos), Yellowtail (una sola palabra: «papas»), Space Mono (precios y cifras). Solo en el titular de la portada: BUNKO («Burger Mood») y Rocka & Billy («la mejor del burger festival»); faltan las licencias comerciales de las dos, y Rocka & Billy es una demo sin tildes, números ni puntuación.
- **Titular de la portada:** «BURGER MOOD» en tinta de día (el crema sobre naranja da 2,8:1) y crema de noche; el premio va encima como sticker rojo con troquel crema, girado 6° y pisando apenas la palabra. Entre el titular y el botón quedan unos 24 px visibles: el margen crece con `--v1-t` porque el sticker sobresale en proporción a la letra. Junto al botón, «Smash burgers en Santo Tomé.» y el link a la nota del premio.
- **Logo:** el logotipo trazado de la documentación (`BrandLogo`, máscara de `public/images/brand/logo-horizontal.svg`), nunca el `Wordmark` de texto.
- **Ilustración:** ocho stickers en un mismo formato, troquel crema y trazo naranja (`public/images/brand/sticker-*`: DJ, puño, chica, mascota, mano OK y Papá Noel en SVG; abrazo y chica comiendo en WebP porque conservan la hamburguesa fotográfica de la pieza). Al entrar sale uno al azar (lo elige el servidor en cada visita, así viene en el HTML sin salto; `src/components/store/hero-stickers.ts`) y cada vez que se cambia el modo sale otro al azar, nunca el mismo que se estaba viendo. Papá Noel sale solo en diciembre (hora de Argentina). Se precarga solo la próxima, no las ocho. Sellos «Con papas» y «siempre es un buen momento» (gira lento, se apaga con «reducir movimiento»); destellos de cuatro puntas.
- **Burgers flotando:** de la carta para abajo, algunas `burger-icon` sueltas en los márgenes y huecos, tono sobre tono (`--v1-float`), con deriva lenta. Pocas y separadas (210 px entre centros, 130 en celular), siempre enteras: nunca tocan fichas, títulos, notas ni Promos, y no deben leerse como estampado (`burger-field.ts`). Son solo fondo: el mouse no las mueve (el puntero burger se sacó a pedido del usuario). Con movimiento reducido, quietas.
- **Rombos:** fila de rombos bajo cada título de sección, damero en el pie de marca y fleco de damero paralelo a la cinta.
- **Pastilla de estado:** dice «hasta las HH:MM» solo cuando el horario automático resuelve la hora de cierre; si no, dice «Abierto» o «Cerrado» (es la misma pastilla de las dos tiendas, no se inventa la hora).
- **Alto de la portada:** mide una pantalla exacta (`100svh`) y la cinta va al pie, así se ve completa al entrar, en celular y en compu, abierto o cerrado. El título (`--v1-t`) se calcula con el ancho y el alto, y la ilustración ocupa el lugar que sobra. En vertical (celular y tablet parada) todo va en un solo eje centrado (titular, ilustración, botón y renglón de datos); en apaisado, a la derecha. No sumar elementos a la portada sin revisar 360×640 y 1366×650.
- **Logo de la barra de categorías:** al quedar pegada, el logotipo aparece opaco (tinta de día, blanco de noche), nunca como marca de agua. Solo desde 1600 px, en el margen.
- **Ancho:** toda la página va de borde a borde (portada, barra de categorías, secciones y pie) con un solo margen lateral, `--v1-gutter` / `.v1-wrap` (16 px en el celu, 4,5 vw desde 768, nunca menos de 80 px desde 1280 por el selector de versión). La grilla de burgers suma columnas con el ancho (4 → 5 → 6); las secciones de 3 o menos (Línea Premium) van en 3 columnas grandes. El carrusel de promos sale del margen (`.v1-bleed`) y se desvanece en los bordes.
- **Carta y pedido con ancho y letras de la v2 (decisión del usuario).** El contenido de la carta va a 1120 px (4 columnas como máximo) y las píldoras se alinean a la izquierda con él; la portada, el pie y los fondos siguen de borde a borde. En la carta, «Ver mi pedido», el detalle, el carrito, el checkout, «Seguir pedido» y «Reportar un problema»: títulos en Sofia Sans Extra Condensed y todo lo demás en DM Sans (reemplazan a Space Grotesk, Gloock y Space Mono, que quedan en la portada y el pie).
- **Fichas de la carta:** en el celu, horizontales (foto a la izquierda, ~140 px de alto); desde 640, verticales. Todas las fotos van en el mismo marco crema (recortes y fotos con fondo); sin foto, el ícono de hamburguesa sobre arena. Un «+» en la esquina (tinta con crema de día, naranja con tinta de noche) dice que la ficha se toca.
- **Promos:** el nombre sin «Promo» encima (la sección ya se llama así) y el precio en una pastilla naranja apenas girada (Space Mono 28 de diseño, ~16 px en el celu). De día «N opciones» va en una pastilla crema porque sobre el rojo con textura no llega a 4,5:1.
- **Cabecera:** logo, estado, botón de tema y «Seguir pedido» (antes «Mi pedido», que se confundía con el carrito). El botón de tema es fijo, nunca flota: va en la cabecera y, desde 768 px, también a la derecha de la barra de categorías. En celular está solo en la cabecera (pedido del usuario). Al cambiar de modo, un círculo que nace en el botón destapa la página nueva; es lo único que se mueve: las demás animaciones se pausan y siguen donde estaban, y la ilustración nueva aparece ya puesta.
- **«Subir arriba»:** redondo de 48 px, esquina inferior derecha; entra deslizándose desde abajo al pasar la primera pantalla. En celular, con el carrito activo, se apoya encima de «Ver mi pedido». Igual en la v2. Con el local cerrado, el botón principal dice «Mirá la carta» y baja de peso.
- **Sin** antetítulos (tampoco la etiqueta «PROMO» sobre el nombre de la promo; solo «AGOTADO HOY» como estado) ni números de sección. Crema sobre naranja solo en elementos grandes o decorativos (2,8:1).

