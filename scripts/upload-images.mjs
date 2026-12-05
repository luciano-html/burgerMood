#!/usr/bin/env node
/**
 * Sube al bucket `imagenesBurguers` de Supabase las fotos de la carta que el local ya publica
 * (ver scripts/olaclick-images.json). Quedan en `productos/<id>.<ext>`, que es lo que espera
 * src/data/initial-catalog.ts. Se puede correr más de una vez: pisa los archivos (upsert).
 *
 * Uso: node scripts/upload-images.mjs   (lee NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY de .env.local)
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadEnv() {
  const env = {};
  try {
    for (const line of readFileSync(path.join(root, ".env.local"), "utf8").split(/\r?\n/)) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
      if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    /* sin .env.local: se usan las variables del entorno */
  }
  return { ...env, ...process.env };
}

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const images = JSON.parse(readFileSync(path.join(root, "scripts", "olaclick-images.json"), "utf8"));

function extOf(src) {
  const ext = src.split(".").pop().toLowerCase();
  return ["jpeg", "jfif", "jpg"].includes(ext) ? "jpg" : ext;
}

let ok = 0;
let failed = 0;
for (const [id, src] of Object.entries(images)) {
  const ext = extOf(src);
  const contentType = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error(`descarga ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    const { error } = await supabase.storage
      .from("imagenesBurguers")
      .upload(`productos/${id}.${ext}`, bytes, { contentType, upsert: true });
    if (error) throw new Error(error.message);
    ok++;
    console.log(`✓ ${id}.${ext} (${Math.round(bytes.length / 1024)} KB)`);
  } catch (err) {
    failed++;
    console.error(`✗ ${id}: ${err instanceof Error ? err.message : err}`);
  }
}
console.log(`\n${ok} subidas, ${failed} con error.`);
process.exit(failed > 0 ? 1 : 0);
