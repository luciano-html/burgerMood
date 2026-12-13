import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { StoreShell } from "@/components/store/StoreShell";

export const metadata: Metadata = {
  title: "Política de privacidad — Burger Mood",
  description: "Qué datos personales pedimos, para qué los usamos y por cuánto tiempo los guardamos.",
};

const CONTACT_WHATSAPP = "3424674766";

export default function PrivacidadPage() {
  return (
    <StoreShell>
    <main className="mx-auto max-w-2xl px-5 py-6 text-base leading-relaxed text-ink-soft">
      <Link href="/" className="mood-link text-sm">
        <ArrowLeft className="h-4 w-4" />
        Volver a la carta
      </Link>
      <h1 className="poster mt-3 text-[2.5rem] leading-none text-ink">Política de privacidad</h1>
      <p className="mt-1 text-sm">Burger Mood · Santo Tomé, Santa Fe</p>

      <section className="mt-6 space-y-2">
        <h2 className="text-lg font-bold text-ink">Qué datos pedimos</h2>
        <p>
          Tu <strong>nombre</strong>, tu <strong>teléfono</strong> y, si pedís con envío, tu{" "}
          <strong>dirección</strong>, además de lo que pedís y cómo pagás. No pedimos datos de tarjetas ni
          creamos cuentas.
        </p>
      </section>

      <section className="mt-6 space-y-2">
        <h2 className="text-lg font-bold text-ink">Para qué los usamos</h2>
        <p>
          Solo para preparar y entregar tu pedido y escribirte por WhatsApp para confirmarlo y avisarte cómo
          va. No los vendemos ni los usamos para publicidad.
        </p>
      </section>

      <section className="mt-6 space-y-2">
        <h2 className="text-lg font-bold text-ink">Cuánto tiempo los guardamos</h2>
        <p>
          Borramos tu nombre, teléfono y dirección <strong>30 días después de la entrega</strong>. Conservamos
          únicamente lo que nos exige la contabilidad (qué se vendió y por cuánto), sin tus datos
          personales. El link de seguimiento de tu pedido deja de funcionar a las 4 horas de entregado.
        </p>
        <p>
          Si nos avisás de un problema con la página («¿Algo no funciona? Avisanos»), guardamos lo que
          escribiste y datos técnicos del navegador (tipo de dispositivo y errores de la página) para
          poder arreglarlo. Ese reporte se borra a los <strong>90 días de resuelto</strong>.
        </p>
      </section>

      <section className="mt-6 space-y-2">
        <h2 className="text-lg font-bold text-ink">Quién puede verlos</h2>
        <p>
          El personal del local y los servicios que usamos para que la app funcione: Supabase (base de datos),
          Vercel (alojamiento) y WhatsApp (mensajes). Están protegidos con acceso restringido.
        </p>
      </section>

      <section className="mt-6 space-y-2">
        <h2 className="text-lg font-bold text-ink">Tus derechos</h2>
        <p>
          Podés pedirnos ver, corregir o borrar tus datos cuando quieras (Ley 25.326 de Protección de los
          Datos Personales). Escribinos por WhatsApp al{" "}
          <a href={`https://wa.me/549${CONTACT_WHATSAPP}`} className="mood-link">
            {CONTACT_WHATSAPP}
          </a>
          . La Agencia de Acceso a la Información Pública (AAIP) es el organismo que atiende denuncias por
          incumplimientos de esta ley.
        </p>
      </section>

      <p className="mt-8 text-xs">Última actualización: diciembre de 2026.</p>
    </main>
    </StoreShell>
  );
}
