---
version: 1
slug: "src-app-panel-version-page-tsx"
primary_target: "src/app/panel/[version]/page.tsx"
related_targets: ["src/components/panel","src/components/admin/hooks"]
---

# Surface Brief: rediseños del panel (`/panel/1` a `/panel/5`)

- **Mode:** operate
- **Audiencia y tarea:** caja en PC y mozo en el celular por igual; mover pedidos y mesas sin equivocarse.
- **Restricciones:** mismo backend y mismas reglas que `/admin`; colores de la marca; Carta, Ganancias y Configuración sin rediseñar.
- **Estado:** en prueba, solo local. El dueño elige una; se completa y se borran las demás.

## Direction contract

- **Versiones:** 1 Cola de turno · 2 Bandeja · 3 Comandera · 4 Salón · 5 Planilla.
- **Común:** un solo próximo paso por pedido, estados con color, ícono y palabra, controles de 44 px.
