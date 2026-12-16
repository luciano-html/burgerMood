/** Los diseños de gestión en prueba. Se borran los que no se elijan. */
export const PANEL_VERSIONS = [
  {
    id: "admin",
    tag: "G",
    href: "/admin",
    name: "Gestor original",
    body: "El gestor de siempre, de 4 columnas, con los colores de Burger Mood (es el de /admin).",
  },
  { id: "3", tag: "P3", href: "/panel/3", name: "Comandera", body: "Cada pedido es una comanda colgada en el riel de su etapa." },
  { id: "4", tag: "P4", href: "/panel/4", name: "Salón", body: "Mesas, retiros y envíos como fichas de un mismo plano." },
] as const;
