"use client";

import React, { useEffect, useState } from "react";
import { LifeBuoy, RotateCcw } from "lucide-react";
import { ReportProblemDialog } from "@/components/ReportProblemDialog";
import { rememberClientError } from "@/lib/error-capture";

/**
 * Pantalla amigable cuando una página se rompe (en lugar de la pantalla en blanco).
 * Ofrece reintentar y reportar el error con el detalle técnico ya adjunto.
 */
export function ErrorScreen({
  error,
  reset,
  surface,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  surface: "panel" | "tienda";
}) {
  const [reportOpen, setReportOpen] = useState(false);
  const technical = `${error.name}: ${error.message}${error.digest ? ` (digest ${error.digest})` : ""}`.slice(0, 300);

  useEffect(() => {
    rememberClientError(error);
  }, [error]);

  const t =
    surface === "panel"
      ? {
          main: "bg-navy-deep text-[#F8FAFC]",
          card: "border-navy-border bg-navy-surface",
          title: "text-xl font-extrabold",
          text: "text-celeste-soft",
          primary:
            "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 py-3 text-sm font-extrabold text-navy-deep transition hover:bg-gold-hover",
          secondary:
            "flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-navy-border px-4 py-2.5 text-sm font-bold text-celeste-soft transition hover:border-celeste hover:text-[#F8FAFC]",
        }
      : {
          main: "bg-paper text-ink",
          card: "border-line bg-surface",
          title: "mood-name text-[1.875rem]",
          text: "text-ink-soft",
          primary: "mood-btn w-full",
          secondary: "mood-btn-2 w-full",
        };

  return (
    <main className={`flex min-h-screen flex-col items-center justify-center gap-4 px-5 text-center ${t.main}`}>
      <div className={`w-full max-w-sm rounded-2xl border p-6 ${t.card}`}>
        <h1 className={t.title}>Algo falló</h1>
        <p className={`mt-2 text-sm ${t.text}`}>
          {surface === "panel"
            ? "La pantalla tuvo un error. Probá de nuevo; si sigue pasando, reportalo y seguimos atendiendo."
            : "La página tuvo un error. Probá de nuevo en unos segundos."}
        </p>
        <button type="button" onClick={reset} className={`mt-5 ${t.primary}`}>
          <RotateCcw className="h-4 w-4" />
          Reintentar
        </button>
        <button type="button" onClick={() => setReportOpen(true)} className={`mt-3 ${t.secondary}`}>
          <LifeBuoy className="h-4 w-4" />
          {surface === "panel" ? "Reportar este error" : "Avisarle al local"}
        </button>
      </div>
      <ReportProblemDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        surface={surface}
        section={surface === "panel" ? "Pantalla de error del panel" : "Pantalla de error de la tienda"}
        technicalError={technical}
      />
    </main>
  );
}
