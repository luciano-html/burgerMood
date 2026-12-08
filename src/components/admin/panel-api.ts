/**
 * Llamadas del panel. 401 = la sesión se cayó (vuelve al PIN); 403 y el resto muestran
 * el mensaje del servidor (por ejemplo «Esta acción es solo para el encargado del local»).
 */
export async function panelFetch<T>(
  url: string,
  options: { method?: string; body?: unknown; onUnauthorized?: () => void } = {}
): Promise<T> {
  const res = await fetch(url, {
    method: options.method ?? "GET",
    cache: "no-store",
    headers: options.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  if (res.status === 401) options.onUnauthorized?.();
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(
      data.error || (res.status === 403 ? "Tu usuario no tiene permiso para esto." : "No se pudo completar la acción.")
    );
  }
  return data as T;
}
