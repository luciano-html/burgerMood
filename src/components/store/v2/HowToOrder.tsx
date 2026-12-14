import React from "react";
import { Reveal } from "@/components/store/shared/Reveal";

const STEPS = [
  { title: "Elegí", body: "Buscá en el menú lo que pinta hoy." },
  { title: "Armala", body: "Elegí el tamaño, sacá lo que no quieras y sumá agregados." },
  { title: "Mandala por WhatsApp", body: "El local confirma el pedido y el costo del envío." },
  { title: "Seguila", body: "Mirás en vivo cuando pasa a la plancha y cuando sale." },
];

export function HowToOrder() {
  return (
    <section id="como-pedir" className="scroll-mt-20 border-t border-line pt-8">
      <Reveal>
        <h2 className="text-2xl font-extrabold">Cómo pedir</h2>
      </Reveal>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step, index) => (
          <Reveal as="li" key={step.title} delay={index * 90} className="rounded-2xl bg-sunken p-4">
            <span aria-hidden="true" className="v2-display text-3xl text-orange-deep">
              {index + 1}
            </span>
            <h3 className="mt-1 font-extrabold">{step.title}</h3>
            <p className="text-sm text-ink-soft">{step.body}</p>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
