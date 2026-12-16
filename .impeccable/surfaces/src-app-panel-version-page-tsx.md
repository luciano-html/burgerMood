---
version: 1
slug: "src-app-panel-version-page-tsx"
primary_target: "src/app/panel/[version]/page.tsx"
related_targets: ["src/components/panel","src/components/admin/hooks"]
---

# Surface Brief: rediseños del panel (`/panel/3` y `/panel/4`, más el gestor original de `/admin`)

- **Mode:** operate
- **Audiencia y tarea:** caja en PC y mozo en el celular por igual; mover pedidos y mesas sin equivocarse.
- **Restricciones:** mismo backend y mismas reglas que `/admin`; colores de la marca; Carta, Ganancias y Configuración sin rediseñar.
- **Estado:** en prueba, solo local. El dueño elige una; se completa y se borran las demás.

## Direction contract

- **Versiones:** Gestor original (`/admin`, 4 columnas) · 3 Comandera · 4 Salón.
- **Común:** un solo próximo paso por pedido, estados con color, ícono y palabra, controles de 44 px.
