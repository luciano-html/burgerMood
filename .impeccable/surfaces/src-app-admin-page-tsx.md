---
version: 1
slug: "src-app-admin-page-tsx"
primary_target: "src/app/admin/page.tsx"
related_targets: ["src/components/admin"]
---

# Surface Brief: panel (`/admin`)

- **Mode:** operate
- **Audiencia y tarea:** caja en PC y mozo en el celular, con apuro; mover pedidos y mesas sin equivocarse. El dueño además edita y cierra caja.
- **Restricciones:** el mozo solo ve Mesas y Pedidos (lectura); un formulario abierto no se pisa con el sondeo; nada avanza solo por tiempo.

## Direction contract

- **THESIS:** Una planilla de salón: el estado se lee de un vistazo y cada tarjeta ofrece un solo próximo paso. Rechaza el dashboard de métricas gigantes.
- **OWN-WORLD:** Mismos tokens que la tienda (papel, tinta, naranja para la acción), sin damero ni destellos; chips de estado con ícono y palabra; Archivo denso; códigos en mono; ticket 80 mm blanco y negro.
- **STORY:** Entra con PIN según su rol, ve qué está pendiente, avanza, cobra, imprime y cierra.
- **FIRST VIEWPORT:** Cabecera compacta con abierto/cerrado y pestañas; caja: kanban de 4 columnas; mozo: grilla de mesas de a 2 con estado, tiempo y total.
- **FORM:** Kanban, grilla de mesas, tablas y diálogos nativos; seed: none (pinned) — «operativo: denso, legible con apuro, mismos tokens y menos decoración, para celular del mozo y PC de caja».
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
