import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BurgerMoodEmblem } from "@/components/BurgerMoodEmblem";
import { PANEL_VERSIONS } from "@/components/panel/versions";

export default function PanelMenuPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <BurgerMoodEmblem className="h-14 w-14" />
      <h1 className="mt-4 text-2xl font-extrabold">Elegí qué panel probar</h1>
      <p className="mt-1 text-ink-soft">Los cuatro trabajan sobre los mismos pedidos, mesas y carta.</p>
      <ul className="mt-5 space-y-2">
        {PANEL_VERSIONS.map((v) => (
          <li key={v.id}>
            <Link href={`/panel/${v.id}`} className="flex items-center gap-4 rounded-2xl border border-line-strong bg-surface p-4 hover:bg-sunken">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange text-lg font-extrabold">{v.id}</span>
              <span className="flex-1">
                <span className="block text-lg font-extrabold">{v.name}</span>
                <span className="block text-sm text-ink-soft">{v.body}</span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-orange-deep" />
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/admin" className="mood-link mt-5 self-start">
        Panel actual
      </Link>
    </main>
  );
}
