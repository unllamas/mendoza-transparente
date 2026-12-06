import { buttonClassName } from "@mt/ui/components/base/buttons/button";
import { tileVariants } from "@mt/ui/components/card";
import { Section } from "@mt/ui/components/section";
import { StatusBadge } from "@mt/ui/components/status-badge";
import { cx } from "@mt/ui/lib/cx";
import { RiExternalLinkLine, RiTable2 } from "@remixicon/react";
import { getRouteApi, Link } from "@tanstack/react-router";

import { METHOD_STEPS } from "@/about.ts";
import { formatBytes, formatDate } from "@/lib.ts";
import type { SourceMeta } from "@/types.ts";

const route = getRouteApi("/fuentes");

/** State of a source in sources.yaml, as shown on the page. */
const SOURCE_STATUS: Record<string, { status: "good" | "warning" | "critical"; label: string }> = {
  activo: { status: "good", label: "Activa" },
  pendiente: { status: "warning", label: "Pendiente" },
  roto: { status: "critical", label: "Con errores" },
};

export function FuentesPage() {
  const { sources, datasets } = route.useLoaderData();
  const conDatos = sources.filter((s) => datasets.some((d) => d.source === s.id));
  const pendientes = sources.filter((s) => !datasets.some((d) => d.source === s.id));

  return (
    <div className="flex flex-col gap-12">
      <div className="flex max-w-2xl flex-col gap-2">
        <h1 className="text-display-4-semibold tracking-tight">Fuentes y metodología</h1>
        <p className="text-text-secondary text-pretty">
          De dónde sale cada dato y qué hacemos con él. Descargamos los archivos oficiales de cada organismo y guardamos cada versión con su
          fecha, para que nada se pierda aunque después lo borren o lo cambien.
        </p>
      </div>

      <Section id="con-datos" title="Con datos">
        <ul className="flex flex-col gap-3">
          {conDatos.map((s) => (
            <FuenteItem key={s.id} source={s} tables={datasets.filter((d) => d.source === s.id).length} />
          ))}
        </ul>
      </Section>

      <Section id="metodologia" title="Cómo se procesan los datos">
        <ol className="flex max-w-2xl flex-col gap-4">
          {METHOD_STEPS.map((m, i) => (
            <li key={m.title} className="flex items-start gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-chart-grid text-body-semibold tabular-nums">
                {i + 1}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5 text-body-regular">
                <span className="font-medium">{m.title}</span>
                <span className="text-text-secondary text-pretty">{m.text}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="max-w-2xl text-body-regular text-text-secondary text-pretty">
          Si algo no coincide con la fuente,{" "}
          <Link to="/participar" search={{ tipo: "error", pagina: "/fuentes" }} className="text-text-link hover:underline">
            avisanos
          </Link>
          . El criterio completo está en{" "}
          <Link to="/acerca-de" className="text-text-link hover:underline">
            Acerca de
          </Link>
          .
        </p>
      </Section>

      {pendientes.length > 0 && (
        <Section id="en-preparacion" title="En preparación">
          <ul className="flex flex-col gap-3">
            {pendientes.map((s) => (
              <FuenteItem key={s.id} source={s} tables={0} />
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}

function FuenteItem({ source: s, tables }: { source: SourceMeta; tables: number }) {
  return (
    <li className={cx(tileVariants(), "flex flex-col gap-3 md:flex-row md:items-start md:justify-between")}>
      <div className="flex max-w-2xl flex-col gap-1">
        <span className="font-medium">{s.nombre}</span>
        {s.descripcion && <span className="text-body-regular text-text-secondary text-pretty">{s.descripcion}</span>}
        <span className="flex flex-wrap gap-x-3 gap-y-1 text-body-regular text-text-tertiary">
          {s.organismo && <span>{s.organismo}</span>}
          {s.frecuencia && <span className="sm:whitespace-nowrap">Se publica: {s.frecuencia}</span>}
          {s.raw.lastFetch && (
            <span className="sm:whitespace-nowrap">
              Última descarga: {formatDate(s.raw.lastFetch)} ({formatBytes(s.raw.bytes)})
            </span>
          )}
        </span>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 md:flex-col md:items-end">
        <StatusBadge {...(SOURCE_STATUS[s.estado] ?? { status: "neutral", label: s.estado })} />
        <div className="flex gap-2">
          {/* /datos/poblacion redirige a /poblacion (301): se enlaza directo a la sección. */}
          {tables > 0 &&
            (s.id === "poblacion" ? (
              <Link to="/poblacion" className={buttonClassName({ variant: "secondary" })}>
                <RiTable2 className="size-5" aria-hidden /> Ver datos
              </Link>
            ) : (
              <Link to="/datos/$fuente" params={{ fuente: s.id }} className={buttonClassName({ variant: "secondary" })}>
                <RiTable2 className="size-5" aria-hidden /> Ver datos
              </Link>
            ))}
          {s.url && (
            <a href={s.url} className={buttonClassName({ variant: "secondary" })}>
              Fuente oficial <RiExternalLinkLine className="size-4" aria-hidden />
            </a>
          )}
        </div>
      </div>
    </li>
  );
}
