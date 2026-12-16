# Prompt — Bajar la carga cognitiva de los paneles de empleados

**Cómo usarlo:** abrí Claude CLI en `F:\Proyectos\burgerMood` y pegá el bloque de abajo tal cual. Correlo **después** de la vista de mozo, así la incluye.

---

```text
/impeccable critique Objetivo: reducir al MÁXIMO la carga cognitiva de todos los paneles de empleados de Burger Mood, sin cambiar lo que hacen. Trabajá en 3 etapas y FRENÁ al final de la 1 y de la 2.

## Alcance
- /admin (panel en uso)
- /panel/1 Cola de turno, /panel/2 Bandeja, /panel/3 Comandera, /panel/4 Salón (src/components/panel/v1..v4 y shared/). El panel 5 ya no existe.
- /mozo (si ya está hecho)
- Configuración → Mozos (alta de mozos con nombre y PIN propio): agregar un mozo tiene que ser un solo formulario corto; los PIN nunca se muestran
- Login por PIN de dueño y de cada mozo, y el "Cambiar de mozo" del celular compartido
- Fuera de alcance: la tienda (/v1, /v2) y el backend.

## Quién lo usa
- Caja en PC con cola de pedidos y teléfono sonando; mozo en el celular caminando; dueño a la noche cerrando caja. Todos con apuro, interrumpidos a cada rato, a veces nuevos en el puesto. La pregunta de cada pantalla es "¿qué hago ahora?", y tiene que contestarse en menos de 2 segundos.

## Leé primero
- AGENTS.md, PRODUCT.md, DESIGN.md, .impeccable/ (surfaces del panel y de admin) y las capturas de .impeccable/review/panel/.
- src/components/panel/shared/flow.ts: las reglas del tablero (etapas, próximo paso, colores de cada etapa). No se cambian.

## ETAPA 1 — Diagnóstico. Frená y mostrámelo
Para CADA superficie, a 1280 px y a 375 px, con datos de turno real (10+ pedidos, 3 mesas abiertas):
1. /impeccable critique con foco en carga cognitiva y /impeccable audit.
2. Medí y anotá:
   - elementos interactivos visibles en el primer viewport,
   - acciones principales que compiten (botones del mismo peso) por tarjeta y por pantalla,
   - textos, números y colores que hay que leer para decidir el próximo paso,
   - pasos y toques de las tareas clave: confirmar un pedido web, mandarlo a cocina, cargar un pedido de mostrador (POS), cobrar una mesa, cerrar caja, dar de alta un mozo nuevo, cambiar de mozo en el celular,
   - palabras distintas para la misma cosa entre paneles (armá un glosario único),
   - cosas que hay que recordar en vez de ver (atajos de teclado ocultos, estados que solo se distinguen por color, íconos sin palabra).
3. Entregá una tabla antes/objetivo por superficie y un plan priorizado (qué se saca, qué se esconde detrás de "más", qué se agrupa, qué se renombra). Decí qué panel queda con menos carga y por qué.

## ETAPA 2 — Aplicar (después de mi OK). Frená al terminar
Usá las herramientas en este orden, superficie por superficie:
1. /impeccable distill: sacá todo lo que no ayude a decidir el próximo paso. Una sola acción principal por tarjeta y por pantalla; lo secundario va al detalle o a un menú. Rieles y filtros vacíos se colapsan o muestran un vacío útil.
2. /impeccable clarify: mismas palabras en todos los paneles (el glosario), botones con verbo + objeto ("Mandar a cocina", no "Confirmar"), números con unidad, errores que digan qué hacer.
3. /impeccable layout: jerarquía para escanear: lo urgente arriba y a la izquierda, el próximo paso siempre en el mismo lugar de cada tarjeta, agrupación por etapa con el color de su divisor.
4. /impeccable quieter: bajá el ruido visual (bordes, badges, sombras, colores que no codifican nada). El color queda solo para la etapa y la acción principal.
5. /impeccable adapt: el celular no es la PC achicada; la acción principal al alcance del pulgar, controles ≥ 44 px.
6. /impeccable harden: estados de vacío, cargando, sin red, 403 y textos largos, sin sumar ruido.
Revisá también que el selector de demos fijo arriba a la izquierda no tape el logo ni botones de los encabezados de los paneles.

## ETAPA 3 — Verificar y documentar
1. Repetí /impeccable critique y las mediciones de la etapa 1 y mostrame la tabla antes/después por superficie. Si una superficie no mejoró, decilo.
2. /impeccable polish de cada superficie.
3. Capturas antes/después a 1280 y 375 px en .impeccable/review/carga-cognitiva/.
4. /impeccable document: DESIGN.md con las reglas que salgan (una acción principal por tarjeta, glosario, uso del color) para que los paneles futuros las sigan.
5. `npm run typecheck`, `npm test` (incluye tests/panel-flow.test.ts) y `npm run build` en verde.

## Reglas
- No cambies qué hace cada panel ni las reglas de flow.ts, la API o el backend. Si una mejora lo necesita, proponela y esperá.
- No borres funciones: escondé o reagrupá. El dueño elige panel después, así que los 4 tienen que seguir distintos entre sí.
- No hagas git push nunca. Commit solo cuando yo diga "commit".
- Español rioplatense, tono de trabajo.
```
