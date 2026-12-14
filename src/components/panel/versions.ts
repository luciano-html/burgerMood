/** Los cinco diseños del panel en prueba. Se borran los que no se elijan. */
export const PANEL_VERSIONS = [
  { id: "1", name: "Cola de turno", body: "Una sola fila ordenada por lo que más apura, con el detalle al costado." },
  { id: "2", name: "Bandeja", body: "Lista a la izquierda y pedido completo a la derecha, con atajos de teclado." },
  { id: "3", name: "Comandera", body: "Cada pedido es una comanda colgada en el riel de su etapa." },
  { id: "4", name: "Salón", body: "Mesas, retiros y envíos como fichas de un mismo plano." },
  { id: "5", name: "Planilla", body: "Tabla densa que se filtra, se ordena y se opera fila por fila." },
] as const;
