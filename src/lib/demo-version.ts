/** Tres diseños de tienda para que el dueño elija. Se borra cuando quede uno solo. */
export type DemoVersion = "v1" | "v2" | "v3";

export const DEMO_COOKIE = "cb_demo";

export const demoHome = (version: DemoVersion) => `/${version}`;

export function parseDemoVersion(value: string | undefined): DemoVersion {
  return value === "v2" || value === "v3" ? value : "v1";
}

/** Solo en el navegador. La cookie viaja con el pedido de `/p/…` y elige el estilo del seguimiento. */
export function rememberDemo(version: DemoVersion): void {
  document.cookie = `${DEMO_COOKIE}=${version}; path=/; max-age=2592000; samesite=lax`;
}
