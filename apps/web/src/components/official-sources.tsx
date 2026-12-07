/** Enlaces a la fuente oficial, a la copia archivada y a la copia en archive.org: para que se vea de dónde sale cada dato. */

import { listRowVariants, listVariants } from "@mt/ui/components/card";
import { Section } from "@mt/ui/components/section";
import { SkeletonText } from "@mt/ui/components/skeleton";
import { cx } from "@mt/ui/lib/cx";
import { RiArchiveLine, RiBugLine, RiExternalLinkLine } from "@remixicon/react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { formatDate, loadSources } from "@/lib.ts";
import { loadPageDates, updatedText } from "@/page-dates.ts";
import { normalizePath } from "@/seo.ts";
import type { SourceCatalog, SourceMeta } from "@/types.ts";

export const REPO = "https://github.com/unllamas/mendoza-transparente";
export const archivoUrl = (sourceId: string) => `${REPO}/tree/main/data/raw/${sourceId}`;

/** El catálogo de fuentes (fuentes.json), cargado una vez y compartido; `null` mientras carga. Es dato de tercera capa: nunca frena una página. */
export function useSourceCatalog(): SourceCatalog | null {
  const [catalog, setCatalog] = useState<SourceCatalog | null>(null);
  useEffect(() => {
    loadSources().then(setCatalog, () => {});
  }, []);
  return catalog;
}

/** Metadatos de las fuentes (organismo, URL oficial, última descarga); `null` mientras cargan. */
export function useFuentes(ids: string[]): SourceMeta[] | null {
  const catalog = useSourceCatalog();
  if (!catalog) return null;
  return ids.map((id) => catalog.sources.find((s) => s.id === id)).filter((s) => s !== undefined);
}

/** La fecha de la fuente de esta página (la del sitemap), o null mientras carga o si no figura. */
function usePageDate(pathname: string): string | null {
  const [dates, setDates] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    loadPageDates().then(setDates, () => {});
  }, []);
  return dates?.[normalizePath(pathname)] ?? null;
}

const LINK = "inline-flex min-h-11 items-center gap-1 text-text-link hover:underline sm:min-h-0";

/**
 * Sección «Fuentes oficiales de esta página», siempre al final: quién publica cada dato, el link al sitio oficial y a
 * nuestra copia archivada, y un link para reportar un error en esta página. La abre poca gente, pero es como cualquiera
 * puede comprobar que lo que mostramos es correcto. El HTML prerenderizado usa el mismo título (`cuerpo()` en
 * scripts/paginas.ts).
 */
export function FuentesOficiales({ ids }: { ids: string[] }) {
  const fuentes = useFuentes(ids);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const updated = usePageDate(pathname);
  if (fuentes?.length === 0) return null;
  return (
    <Section id="fuentes" title="Fuentes oficiales de esta página">
      <p className="-mt-2 max-w-2xl text-body-regular text-text-tertiary text-pretty">
        De dónde sale cada dato de esta página. Guardamos una copia de lo que descargamos, por si el original cambia o se borra.
      </p>
      {/* La línea está siempre (vacía mientras carga), así la sección no crece cuando llega la fecha. */}
      <p className="-mt-2 min-h-[1lh] text-body-regular text-text-secondary">{updated && `${updatedText(updated)}.`}</p>
      <ul className={listVariants()}>
        {/* Mientras carga el catálogo, una fila por fuente mantiene el alto de la sección: la página no se mueve cuando llega. */}
        {fuentes === null &&
          ids.map((id) => (
            <li key={id} className={cx(listRowVariants({ interactive: false }), "flex-col items-start gap-1 sm:flex-row sm:items-center")}>
              <SkeletonText className="w-2/3 sm:w-1/3" />
              <SkeletonText className="w-1/2 sm:ml-auto sm:w-1/4" />
            </li>
          ))}
        {fuentes?.map((s) => (
          <li
            key={s.id}
            className={cx(
              listRowVariants({ interactive: false }),
              "flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4",
            )}
          >
            <span className="text-body-regular text-text-primary text-pretty">{s.organismo || s.nombre}</span>
            <span className="flex shrink-0 flex-wrap gap-x-4 text-body-regular">
              {s.url && (
                <a href={s.url} target="_blank" rel="noreferrer" className={LINK}>
                  Sitio oficial <RiExternalLinkLine className="size-3.5" aria-hidden />
                </a>
              )}
              <a href={archivoUrl(s.id)} target="_blank" rel="noreferrer" className={LINK}>
                <RiArchiveLine className="size-3.5" aria-hidden />
                {s.raw.lastFetch ? `Copia del ${formatDate(s.raw.lastFetch)}` : "Copia archivada"}
              </a>
              {s.archiveOrg && (
                <a href={s.archiveOrg} target="_blank" rel="noreferrer" className={LINK}>
                  <RiArchiveLine className="size-3.5" aria-hidden /> archive.org
                </a>
              )}
            </span>
          </li>
        ))}
      </ul>
      <Link
        to="/participar"
        search={{ tipo: "error", pagina: pathname }}
        className="inline-flex min-h-11 w-fit items-center gap-1.5 text-body-regular text-text-link hover:underline sm:min-h-0"
        data-track="sources.report_error"
      >
        <RiBugLine className="size-4" aria-hidden /> ¿Ves un error? Avisanos
      </Link>
    </Section>
  );
}
