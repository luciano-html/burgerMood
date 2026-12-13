import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BurgerMoodEmblem, Wordmark } from "@/components/BurgerMoodEmblem";

/** Menú de demos para que el dueño compare los diseños. Se reemplaza por la tienda elegida. */
const DEMOS = [
  {
    href: "/v1",
    title: "Versión 1 · Portada gigante",
    body: "Burger enorme al entrar, cinta con los nombres, carta sobre fondo oscuro y pedido paso a paso.",
  },
  {
    href: "/v2",
    title: "Versión 2 · Menú con buscador",
    body: "Buscador, tarjetas con «+», carrito que entra desde el costado y pedido en dos pasos.",
  },
  {
    href: "/v3",
    title: "Versión 3 · Con movimiento",
    body: "Portada negra, apariciones al bajar, carta desplegable, carrito lateral y pedido en dos pasos.",
  },
];

export default function DemoMenuPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className="flex items-center gap-3">
        <BurgerMoodEmblem className="h-14 w-14" />
        <Wordmark className="text-3xl text-orange-deep" />
      </div>
      <h1 className="mt-6 text-2xl font-extrabold">Elegí qué versión de la tienda ver</h1>
      <p className="mt-1 text-ink-soft">Las tres tienen la misma carta y los pedidos llegan al mismo panel.</p>
      <ul className="mt-5 space-y-3">
        {DEMOS.map((demo) => (
          <li key={demo.href}>
            <Link
              href={demo.href}
              className="flex items-center justify-between gap-4 rounded-2xl border border-line-strong bg-surface p-4 transition-colors hover:bg-sunken"
            >
              <span>
                <span className="block text-lg font-extrabold">{demo.title}</span>
                <span className="block text-sm text-ink-soft">{demo.body}</span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-orange-deep" />
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/admin" className="mood-link mt-5 self-start">
        Panel de gestión
      </Link>
    </main>
  );
}
