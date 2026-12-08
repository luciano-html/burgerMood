import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/manrope/800.css";

/** El panel conserva su aspecto anterior hasta la Etapa 3 (la tienda ya usa DESIGN.md). */
export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="admin-theme min-h-screen bg-navy-deep font-sans text-[#F8FAFC]">{children}</div>;
}
