/**
 * «Actualizado el …» de cada página: la fecha de su fuente, la misma del `lastmod` del sitemap y del `dateModified`
 * del JSON-LD. El HTML prerenderizado la escribe en `cuerpo()` (scripts/paginas.ts) y el build publica todas en
 * /data/fechas.json (scripts/seo.ts), que React lee una vez por visita para mostrarla en «Fuentes oficiales de esta
 * página». Si la fuente no cambió, la fecha no se mueve aunque haya un build nuevo.
 */

const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

/** «2026-11-01» o un ISO completo → «Actualizado el 1 de noviembre de 2026». */
export function updatedText(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `Actualizado el ${d} de ${MONTHS[m! - 1]} de ${y}`;
}

let datesPromise: Promise<Record<string, string>> | null = null;
/** Ruta → fecha (AAAA-MM-DD) de todas las páginas; vacío si el archivo no está (en desarrollo, antes del build). */
export function loadPageDates(): Promise<Record<string, string>> {
  datesPromise ??= fetch("/data/fechas.json")
    .then((r) => (r.ok ? (r.json() as Promise<Record<string, string>>) : {}))
    .catch(() => {
      datesPromise = null;
      return {};
    });
  return datesPromise;
}
