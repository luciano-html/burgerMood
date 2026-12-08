# Referencias de diseño — Burger Mood

Material para armar el `DESIGN.md` de Burger Mood con impeccable. Fue la fuente del `DESIGN.md` actual.

## Archivos

| Archivo | Qué es |
|---|---|
| `carta-hamburguesas.png` | Carta impresa del local: hamburguesas (incluye la "Línea Premium"). |
| `carta-bebidas.png` | Carta impresa: gaseosas, jugos, aguas y cervezas. |
| `carta-especiales-extras-postres.png` | Carta impresa: especiales, bandejas, extras, dips y postres. |
| `diamantitos.png` | Guarda de rombos que usa la tienda (reemplaza al damero). |
| Logo (OlaClick) | `https://assets.olaclick.app/companies/logos/8068c99a-7ef2-4a07-9b16-e36a39d3d365.png` (475 px). También se sube al bucket como `productos/logo.png`. Pedir SVG o alta resolución. |

## Lo que se ve en la marca (observado en la carta impresa y el logo)

**Color**
- Fondo **crema / blanco cálido**, papel.
- **Naranja rojizo** como color de marca: títulos de sección en píldora, bloque "Línea Premium", detalles, logo. Tono aproximado `#E8552B`–`#F05A28` (medido a ojo: las fotos tienen sombra; confirmar con el archivo del logo).
- **Negro / marrón muy oscuro** para nombres de productos y textos.
- Verde suave solo para acentos puntuales (ícono veggie, "Liso Heineken").

**Tipografía**
- Nombres de producto en una **display serif/condensada en mayúsculas, gruesa** ("CALIFORNIA", "OKLAHOMA", "PERSA").
- Logotipo en **minúsculas con punto medio: `burger·mood`**, con un trazo/sonrisa curvo arriba.
- Descripciones en **mayúsculas, sans de cuerpo chico**.
- Precios en línea: `simple - $ 15.500  doble - $ 17.500  triple - $ 19.500`.

**Recursos gráficos**
- **Damero naranja y blanco** (tipo mantel) en el borde derecho y en guardas superiores.
- **Píldoras / chips redondeados** con borde naranja para títulos de sección ("BEBIDAS", "Gaseosas y Jugos", "Cervezas").
- Bloque destacado con fondo naranja para la **Línea Premium** (California, Oklahoma, Tramposa).
- Íconos de línea simples: hamburguesa, hoja (veggie), pollo, badge "BEST SELLER" (Crispy), destellos ✦.
- "ME / NU" apilado con una estrella naranja detrás.
- Leyendas al pie en recuadro redondeado: "Todas vienen con papas" · "Todas pueden hacerse con medallón veggie (consultar precio)".
- Muñequitos/juguetes ilustrados en el menú infantil.

**Tono**
- Cercano y simple: "¡Bienvenidos a Burger Mood!", "Seguinos en Instagram".

## Diferencias entre la carta impresa y la carta cargada (de OlaClick)

Datos de negocio para revisar con el dueño antes de tocar `src/data/initial-catalog.ts`:

- **Línea Premium:** California, Oklahoma y Tramposa aparecen como línea aparte (fondo naranja).
- **Crispy (BEST SELLER):** pan de papa, **medallón de carne**, cheddar, cebolla crispy, panceta y salsa crispy. → En la app está cargada como **pollo** y sin receta: corregir a carne.
- **Oklahoma:** "medallón de carne blend smash 120 g", cebolla cocida (en OlaClick: smash).
- **Tramposa:** "medallón de carne blend smash 120 g" (en la app: carne).
- **BLT:** salsa **Savory** (en OlaClick: aderezo gourmet).
- **Glitch:** no aparece en la carta impresa.
- **Medallón veggie** disponible en todas (consultar precio), salvo los especiales.
- **Cheese / Cheese Bacon** ("Especiales"): "cheddar x2" → 2 fetas por medallón; no disponibles con medallón veggie.
- **Bandeja de papas con cheddar y bacon** $13.000 (no está en la app).
- **Extras:** "Swap pan de papa x pan de queso" $5.000 (fuera del MVP).
- **Dips:** solo cheddar, barbacoa, mayonesa y alioli (sin ketchup ni bacon picado).
- **Postres:** Oreo, Nutella y Chocotorta, $5.500 cada uno (en la app hay uno genérico).
- **Bebidas:** la carta impresa tiene muchas más (vidrio 375 ml, 1,25 l, jugo Cepita, Levité, soda, agua Villa del Sur, Heineken 0.0, pintas, Imperial, Santa Fe, Pinina, lisos). Confirmar cuáles se venden también por delivery.
