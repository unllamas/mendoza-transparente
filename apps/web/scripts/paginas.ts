/**
 * Registro de todas las páginas del sitio, con su SEO y GEO:
 * - título y descripción armados con el dato real de cada página;
 * - imagen para compartir (cifra principal);
 * - datos estructurados (schema.org): Person, Organization, GovernmentOrganization, AdministrativeArea,
 *   Legislation, Dataset, BreadcrumbList y FAQPage;
 * - contenido escrito en el HTML (`html`), para buscadores, redes y motores de IA que no ejecutan JavaScript.
 *
 * Lo usan scripts/seo.ts (HTML por ruta, imágenes, sitemap, robots, llms.txt) y scripts/build-data.ts
 * (public/data/meta.json, que la web usa para actualizar los metadatos al navegar).
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ABOUT_POINTS, METHOD_STEPS, REPO_URL } from "../src/about.ts";
import { chamberSummary } from "../src/chamber-summary.ts";
import { faqPairs } from "../src/faq.ts";
import { GLOSSARY } from "../src/glossary.ts";
import { limpiarOrganismo } from "../src/lib.ts";
import { budgetYearSummary, feesComparison, municipalitySummary } from "../src/municipality-summary.ts";
import { NO_PUBLICADO_CATEGORIES } from "../src/no-publicado-categories.ts";
import { NOINDEX } from "../src/noindex.ts";
import { officialQuestions, officialSeoTitle, SALARY_REQUEST } from "../src/official-questions.ts";
import {
  dataAnswer,
  debtAnswers,
  municipalitiesAnswer,
  populationAnswer,
  publicEmploymentAnswer,
  revenueShareAnswer,
  roleAnswer,
  taxRevenueAnswer,
  universitiesAnswer,
} from "../src/section-answers.ts";
import { datosMeta, descripcionSinElipsis, ogImageUrl, PAGES, SITE_NAME, SITE_URL, TITLE_SUFFIX, tituloSinElipsis } from "../src/seo.ts";
import { ROLES } from "../src/slug.ts";
import {
  agencyProfile,
  agencySummary,
  agencySuppliers,
  governmentAgencyProfile,
  officialContext,
  officialPlace,
  officialProfile,
  officialSummary,
  pesosText,
  supplierBuyers,
  supplierName,
  supplierProfile,
  supplierSummary,
} from "../src/summaries.ts";
import { suppliersSummary } from "../src/suppliers-summary.ts";
import type {
  AgencyDetail,
  AgencySummary,
  CoparticipacionTema,
  DataIndex,
  DeudaTema,
  EmpleoTema,
  FuncionariosTema,
  HistoryTema,
  LeyDetalle,
  LeyResumen,
  MunicipalBudget,
  MunicipalFees,
  MunicipalProcedure,
  MunicipioPagina,
  NoPublicado,
  OnlineStatus,
  OrganismoDetalle,
  OrganismoResumen,
  PartyDetail,
  PartySummary,
  PoblacionTema,
  ProcedureGuide,
  ProcedureStep,
  ProveedorDetalle,
  ProveedorResumen,
  RecaudacionTema,
  SenalesTema,
  TripsTema,
  UniversidadesTema,
  WeeklyUpdate,
} from "../src/types.ts";

export interface Pagina {
  path: string;
  title: string;
  description: string;
  /** Imagen para compartir. */
  og: { slug: string; eyebrow: string; titulo: string; figura: string; bajada: string };
  /** Datos estructurados (sin @context: se agrega al escribir). */
  ld: Record<string, unknown>[];
  /** Contenido principal en HTML semántico (h1, resumen, datos, enlaces). */
  html: string;
  lastmod: string;
  /** Prioridad relativa para el sitemap. */
  prioridad: number;
  /**
   * `false`: la página existe y se enlaza, pero no se ofrece a los buscadores (`noindex, follow` y fuera del sitemap)
   * hasta que tenga contenido propio. Criterios en docs/planes/recuperar-busquedas.md, etapa 1.
   */
  indexar?: boolean;
  /** Ruta canónica cuando no es la propia (una página que redirige a otra con la misma intención). */
  canonical?: string;
}

/** Procesos de compra mínimos para que la ficha de un proveedor se ofrezca a los buscadores (plan recuperar-busquedas, etapa 1). */
const SUPPLIER_INDEX_MIN_PROCESSES = 10;

const nf = new Intl.NumberFormat("es-AR");
const nf1 = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fechaLarga = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} de ${MESES[m! - 1]} de ${y}`;
};
const pesos = pesosText;
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pesosCorto = (v: number) =>
  Math.abs(v) >= 1e9
    ? `$ ${nf1.format(v / 1e9)} mil M`
    : Math.abs(v) >= 1e6
      ? `$ ${nf1.format(v / 1e6)} M`
      : `$ ${nf.format(Math.round(v))}`;

/** What the municipality's sheet says about starting the habilitación online (src/features/procedures/utils/format.ts). */
const ONLINE_TEXT: Record<OnlineStatus, string> = {
  online: "Se puede iniciar en línea.",
  in_person: "Se inicia en persona.",
  unknown: "La ficha oficial no dice cómo se inicia.",
  not_published: "El municipio no publica si se puede hacer completo en línea.",
};
const periodoTexto = (period: string) =>
  period
    ? `El monto es ${period === "año" ? "anual" : period === "mes" ? "mensual" : "bimestral"}.`
    : "La ordenanza no aclara si el monto es mensual o anual.";

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const url = (path: string) => (path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`);

/** Recorta a `max` caracteres sin cortar palabras. */
export function recortar(texto: string, max: number): string {
  const t = texto.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const corte = t.slice(0, max - 1);
  return `${corte.slice(0, corte.lastIndexOf(" ") > 0 ? corte.lastIndexOf(" ") : corte.length).replace(/[\s,.;:]+$/, "")}…`;
}
/**
 * El `<title>`, de hasta 60 caracteres. Las opciones van de la mejor a la más corta: cada una lleva la marca si
 * entra y, si no, va sola (prima el contenido, que es lo que se busca). Si ninguna entra, la última se corta por
 * palabra, nunca con «…».
 */
const titulo = (...opciones: string[]) => {
  for (const t of opciones) {
    if (t.length + TITLE_SUFFIX.length <= 60) return t + TITLE_SUFFIX;
    if (t.length <= 60) return t;
  }
  return tituloSinElipsis(opciones.at(-1)!, 60);
};
const descripcion = (t: string) => descripcionSinElipsis([t]);

// ------------------------------------------------------------------ piezas de HTML y JSON-LD

const NAV = [
  ["/senales", "Para mirar de cerca"],
  ["/funcionarios", "Funcionarios"],
  ["/partidos", "Partidos"],
  ["/gobierno", "Gobierno por dentro"],
  ["/municipios", "Municipios"],
  ["/leyes", "Leyes"],
  ["/proveedores", "Proveedores del Estado"],
  ["/organismos", "Organismos que compran"],
  ["/deuda", "Deuda"],
  ["/coparticipacion", "Coparticipación"],
  ["/recaudacion", "Recaudación"],
  ["/universidades", "Universidades"],
  ["/empleo-publico", "Empleo público"],
  ["/poblacion", "Población"],
  ["/no-publicado", "Lo que no se publica"],
  ["/pedir", "Pedí información"],
  ["/cartel", "Hacé un cartel"],
  ["/participar", "Participá"],
  ["/como-leer", "Cómo leer estos datos"],
  ["/novedades", "Novedades"],
  ["/fuentes", "Fuentes y metodología"],
  ["/acerca-de", "Acerca de"],
] as const;

type Miga = [string, string];

function cuerpo(o: {
  migas: Miga[];
  h1: string;
  /** La pregunta que responde la página, visible como `<h2>` antes de la respuesta (la misma del `FAQPage`). */
  pregunta?: string;
  resumen: string;
  /** Filas de la tabla: etiqueta, valor y, si hace falta, un link en el valor. */
  datos?: [string, string, string?][];
  secciones?: { titulo: string; items: { texto: string; href?: string }[] }[];
  /** Preguntas con su respuesta, al final: las mismas que van en el JSON-LD `FAQPage`. */
  preguntas?: [string, string][];
  fuente?: { nombre: string; url?: string };
  actualizado?: string;
}): string {
  const migas = o.migas.map(([href, t]) => `<a href="${href}">${esc(t)}</a>`).join(" › ");
  const datos = o.datos?.length
    ? `<dl>${o.datos.map(([k, v, href]) => `<dt>${esc(k)}</dt><dd>${href ? `<a href="${href}">${esc(v)}</a>` : esc(v)}</dd>`).join("")}</dl>`
    : "";
  const secciones = (o.secciones ?? [])
    .filter((s) => s.items.length)
    .map(
      (s) =>
        `<section><h2>${esc(s.titulo)}</h2><ul>${s.items
          // Las fichas fuera del índice (src/noindex.ts) se listan como texto, sin enlace.
          .map((i) => `<li>${i.href && !NOINDEX.has(i.href) ? `<a href="${i.href}">${esc(i.texto)}</a>` : esc(i.texto)}</li>`)
          .join("")}</ul></section>`,
    )
    .join("");
  const preguntas = o.preguntas?.length
    ? `<section><h2>Preguntas frecuentes</h2>${o.preguntas.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}</section>`
    : "";
  // El mismo título que la sección de React (FuentesOficiales), con el link para reportar un error en esta página.
  const path = o.migas.at(-1)?.[0] ?? "/";
  const fuente = o.fuente
    ? `<section><h2>Fuentes oficiales de esta página</h2><p>${o.fuente.url ? `<a href="${esc(o.fuente.url)}" rel="noopener">${esc(o.fuente.nombre)}</a>` : esc(o.fuente.nombre)}.${
        o.actualizado ? ` Actualizado el ${fechaLarga(o.actualizado)}.` : ""
      }</p><p><a href="/participar?tipo=error&amp;pagina=${encodeURIComponent(path)}">Reportar un error en esta página</a></p></section>`
    : "";
  const nav = `<nav aria-label="Secciones"><ul>${NAV.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join("")}</ul></nav>`;
  return `<div class="prerender">${nav}<main><nav aria-label="Ruta">${migas}</nav><h1>${esc(o.h1)}</h1>${o.pregunta ? `<h2>${esc(o.pregunta)}</h2>` : ""}<p>${esc(o.resumen)}</p>${datos}${secciones}${preguntas}${fuente}</main></div>`;
}

const breadcrumb = (migas: Miga[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: migas.map(([href, name], i) => ({ "@type": "ListItem", position: i + 1, name, item: url(href) })),
});

const faq = (preguntas: [string, string][]) => ({
  "@type": "FAQPage",
  mainEntity: preguntas.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
});

const MENDOZA = {
  "@type": "AdministrativeArea",
  name: "Provincia de Mendoza",
  containedInPlace: { "@type": "Country", name: "Argentina" },
};
const publisher = { "@id": `${SITE_URL}/#organization` };
/** The same @id on the party page and on each person's affiliation: search engines join them as one entity. */
const partyId = (slug: string) => `${SITE_URL}/partidos/${slug}#partido`;

// ------------------------------------------------------------------ construcción

export async function construirPaginas(dataDir: string): Promise<Pagina[]> {
  const json = async <T>(p: string, fallback?: T): Promise<T> => {
    try {
      return JSON.parse(await readFile(join(dataDir, p), "utf8")) as T;
    } catch (err) {
      if (fallback !== undefined) return fallback;
      throw err;
    }
  };
  const index = await json<DataIndex>("index.json");
  const deuda = await json<DeudaTema | null>("temas/deuda.json", null);
  const copa = await json<CoparticipacionTema | null>("temas/coparticipacion.json", null);
  const empleo = await json<EmpleoTema | null>("temas/empleo.json", null);
  const poblacion = await json<PoblacionTema | null>("temas/poblacion.json", null);
  const recaudacion = await json<RecaudacionTema | null>("temas/recaudacion.json", null);
  const universidades = await json<UniversidadesTema | null>("temas/universidades.json", null);
  const funcionarios = await json<FuncionariosTema>("temas/funcionarios.json", { personas: [] });
  const historial = await json<HistoryTema>("temas/history.json", { people: [], elections: [], formerCount: 0 });
  const viajes = await json<TripsTema>("temas/viajes.json", { trips: [] });
  const municipios = await json<MunicipioPagina[]>("temas/municipios.json", []);
  const partidos = await json<PartySummary[]>("temas/partidos.json", []);
  const organismos = await json<OrganismoResumen[]>("temas/organismos.json", []);
  const proveedores = (await json<ProveedorResumen[]>("temas/proveedores.json", [])).filter((p) => p.indexable);
  const leyes = await json<LeyResumen[]>("temas/leyes.json", []);
  const senales = await json<SenalesTema>("temas/senales.json", { generado: "", senales: [] });
  const noPublicado = await json<NoPublicado[]>("temas/no-publicado.json", []);
  const novedades = await json<WeeklyUpdate[]>("temas/novedades.json", []);
  const hoy = index.generatedAt.slice(0, 10);
  const fuente = (id: string) => index.sources.find((s) => s.id === id);
  const lastFetch = (id: string) => fuente(id)?.raw.lastFetch?.slice(0, 10) ?? hoy;
  // Fechas del sitemap: la de la última descarga de las fuentes de cada página, nunca la del build. Una fecha que
  // cambia sin que cambie la página le resta confianza al sitemap (docs/procesos/web.md, «SEO y GEO»).
  const newestFetch = (...ids: string[]) =>
    ids
      .map((id) => fuente(id)?.raw.lastFetch?.slice(0, 10))
      .filter((d): d is string => !!d)
      .sort()
      .at(-1) ?? hoy;
  const siteUpdated = newestFetch(...index.sources.map((s) => s.id));
  const officialsUpdated = newestFetch("legislatura", "autoridades", "etica-publica");
  const partiesUpdated = newestFetch("junta-electoral", "legislatura", "autoridades");
  const governmentUpdated = newestFetch("designaciones", "boletin-oficial", "compras-ocds", "etica-publica", "lrf-personal");
  const municipalitiesUpdated = newestFetch("municipios-lrf", "poblacion", "hacienda-participacion-municipal", "junta-electoral");
  const paginas: Pagina[] = [];

  const estatica = (path: string, o: Omit<Pagina, "path" | "title" | "description" | "og"> & { figura: string; bajada: string }) => {
    const m = PAGES[path]!;
    paginas.push({
      path,
      title: m.title,
      description: m.description,
      og: { slug: m.ogSlug, eyebrow: m.eyebrow, titulo: m.ogTitle, figura: o.figura, bajada: o.bajada },
      ld: o.ld,
      html: o.html,
      lastmod: o.lastmod,
      prioridad: o.prioridad,
    });
  };

  // ---------------------------------------------------------------- portada y temas
  // The share image leads with the number of records analyzed: more striking than the number of sources.
  const records = index.datasets.reduce((sum, d) => sum + d.rowCount, 0);
  estatica("/", {
    figura: `${nf.format(records)} registros`,
    bajada: `De ${index.sources.length} fuentes oficiales: funcionarios, leyes, compras del Estado, deuda y municipios.`,
    ld: [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: SITE_NAME,
        url: url("/"),
        description: PAGES["/"]!.description,
        inLanguage: "es-AR",
        publisher,
        about: MENDOZA,
      },
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: url("/"),
        logo: `${SITE_URL}/favicon.svg`,
        areaServed: MENDOZA,
        sameAs: [REPO_URL],
      },
    ],
    html: cuerpo({
      migas: [["/", "Inicio"]],
      h1: "Mendoza Transparente: los datos públicos de Mendoza, ordenados y explicados",
      resumen:
        "Proyecto ciudadano e independiente que reúne los datos públicos de la provincia de Mendoza (Argentina) para mirar en qué se gasta la plata, quién decide y qué falta publicar: quiénes son los funcionarios y cuánto declaran, qué leyes se sancionan, a quién le compra el Estado, cuánto debe la provincia, cuánta gente trabaja en cada organismo y cuánta plata recibe cada municipio. Cada número enlaza a su fuente oficial.",
      datos: [
        ...(deuda
          ? ([["Deuda pública", `US$ ${nf.format(Math.round(deuda.totalUsd))} millones (${fechaLarga(deuda.corte)})`]] as [
              string,
              string,
            ][])
          : []),
        ...(poblacion ? ([["Habitantes", `${nf.format(poblacion.actual)} (${poblacion.anioActual})`]] as [string, string][]) : []),
        ["Funcionarios relevados", nf.format(funcionarios.personas.length)],
        ["Fuentes oficiales", nf.format(index.sources.length)],
      ],
      secciones: [{ titulo: "Secciones", items: NAV.map(([href, texto]) => ({ texto, href })) }],
    }),
    lastmod: siteUpdated,
    prioridad: 1,
  });

  if (deuda) {
    // La pregunta y la respuesta que muestra la sección en React (src/section-answers.ts).
    const [respuesta, ...otras] = debtAnswers(deuda);
    const resumen = respuesta!.answer;
    estatica("/deuda", {
      figura: `US$ ${nf.format(Math.round(deuda.totalUsd))} M`,
      bajada: `Deuda total al ${fechaLarga(deuda.corte)}: unos US$ ${nf.format(Math.round(deuda.porHabitanteUsd))} por habitante.`,
      ld: [
        breadcrumb([
          ["/", "Inicio"],
          ["/deuda", "Deuda pública"],
        ]),
        faq(faqPairs([respuesta!, ...otras])),
      ],
      html: cuerpo({
        migas: [
          ["/", "Inicio"],
          ["/deuda", "Deuda pública"],
        ],
        h1: "¿Cuánto debe Mendoza? Deuda pública de la provincia",
        pregunta: respuesta!.question,
        resumen,
        preguntas: faqPairs(otras),
        datos: deuda.mandatos.map((m) => [
          `${m.gobierno} ${m.desde.slice(0, 4)}–${m.hasta?.slice(0, 4) ?? "hoy"}`,
          `de US$ ${nf.format(Math.round(m.inicio.usd))} M a US$ ${nf.format(Math.round(m.fin.usd))} M`,
        ]),
        secciones: [
          {
            titulo: "A quién le debe",
            items: deuda.porAcreedor.map((a) => ({ texto: `${a.nombre}: US$ ${nf.format(Math.round(a.usd))} millones` })),
          },
        ],
        fuente: { nombre: "Ministerio de Hacienda y Finanzas de Mendoza", url: fuente("hacienda-deuda-stock")?.url },
        actualizado: lastFetch("hacienda-deuda-stock"),
      }),
      lastmod: lastFetch("hacienda-deuda-stock"),
      prioridad: 0.8,
    });
  }

  if (copa) {
    const ranking = [...copa.municipios].sort((a, b) => b.perCapita - a.perCapita);
    const respuesta = revenueShareAnswer(copa);
    const resumen = respuesta.answer;
    estatica("/coparticipacion", {
      figura: `$ ${nf.format(Math.round(copa.totalReal / 1e9))} mil M`,
      bajada: `Repartido entre los municipios en ${copa.anioCompleto}, en pesos de ${copa.referencia}.`,
      ld: [
        breadcrumb([
          ["/", "Inicio"],
          ["/coparticipacion", "Coparticipación"],
        ]),
        faq(faqPairs([respuesta])),
      ],
      html: cuerpo({
        migas: [
          ["/", "Inicio"],
          ["/coparticipacion", "Coparticipación"],
        ],
        h1: "Coparticipación a los municipios de Mendoza",
        pregunta: respuesta.question,
        resumen,
        secciones: [
          {
            titulo: "Por habitante",
            items: ranking.map((m) => ({
              texto: `${m.municipio}: ${pesos(m.perCapita)} por habitante`,
              href: `/municipios/${slugMunicipio(m.municipio)}`,
            })),
          },
        ],
        fuente: { nombre: "Ministerio de Hacienda y Finanzas de Mendoza", url: fuente("hacienda-participacion-municipal")?.url },
        actualizado: lastFetch("hacienda-participacion-municipal"),
      }),
      lastmod: lastFetch("hacienda-participacion-municipal"),
      prioridad: 0.8,
    });
  }

  if (empleo) {
    const respuesta = publicEmploymentAnswer(empleo);
    const resumen = respuesta.answer;
    estatica("/empleo-publico", {
      figura: `${nf1.format(empleo.cadaMilMendoza)} cada mil`,
      bajada: `Empleados públicos cada mil habitantes en ${empleo.anio}. Promedio del país: ${nf1.format(empleo.promedioPais)}.`,
      ld: [
        breadcrumb([
          ["/", "Inicio"],
          ["/empleo-publico", "Empleo público"],
        ]),
        faq(faqPairs([respuesta])),
      ],
      html: cuerpo({
        migas: [
          ["/", "Inicio"],
          ["/empleo-publico", "Empleo público"],
        ],
        h1: "Empleo público en Mendoza comparado con las demás provincias",
        pregunta: respuesta.question,
        resumen,
        secciones: [
          {
            titulo: "Empleados públicos cada mil habitantes",
            items: empleo.ranking.map((r) => ({ texto: `${r.provincia}: ${nf1.format(r.cadaMil)}` })),
          },
        ],
        fuente: { nombre: "Dirección Nacional de Asuntos Provinciales", url: fuente("dnap-ocupacion")?.url },
        actualizado: lastFetch("dnap-ocupacion"),
      }),
      lastmod: lastFetch("dnap-ocupacion"),
      prioridad: 0.7,
    });
  }

  if (poblacion) {
    const respuesta = populationAnswer(poblacion);
    const resumen = respuesta.answer;
    estatica("/poblacion", {
      figura: nf.format(poblacion.actual),
      bajada: `Habitantes estimados en ${poblacion.anioActual}, repartidos en 18 departamentos.`,
      ld: [
        breadcrumb([
          ["/", "Inicio"],
          ["/poblacion", "Población"],
        ]),
        faq(faqPairs([respuesta])),
      ],
      html: cuerpo({
        migas: [
          ["/", "Inicio"],
          ["/poblacion", "Población"],
        ],
        h1: "Población de Mendoza por departamento",
        pregunta: respuesta.question,
        resumen,
        secciones: [
          {
            titulo: "Habitantes por departamento",
            items: [...poblacion.departamentos]
              .sort((a, b) => b.actual - a.actual)
              .map((d) => ({
                texto: `${d.municipio}: ${nf.format(d.actual)} habitantes`,
                href: `/municipios/${slugMunicipio(d.municipio)}`,
              })),
          },
        ],
        fuente: { nombre: "INDEC, censos y proyecciones de población", url: fuente("poblacion")?.url },
      }),
      lastmod: lastFetch("poblacion"),
      prioridad: 0.6,
    });
  }

  if (recaudacion) {
    const r = recaudacion;
    const respuesta = taxRevenueAnswer(r);
    const resumen = respuesta.answer;
    const migas: Miga[] = [
      ["/", "Inicio"],
      ["/recaudacion", "Recaudación"],
    ];
    estatica("/recaudacion", {
      figura: pesosCorto(r.total.actual),
      bajada: `Recaudado de ${r.periodo} de ${r.anio}, en pesos de ${r.referencia}.`,
      ld: [breadcrumb(migas), faq(faqPairs([respuesta]))],
      html: cuerpo({
        migas,
        h1: "Recaudación de impuestos de Mendoza",
        pregunta: respuesta.question,
        resumen,
        datos: r.porImpuesto.map((i) => [i.nombre, pesos(i.actual)]),
        fuente: { nombre: "Administración Tributaria Mendoza (ATM)", url: fuente("atm-recaudacion")?.url },
        actualizado: lastFetch("atm-recaudacion"),
      }),
      lastmod: lastFetch("atm-recaudacion"),
      prioridad: 0.7,
    });
  }

  if (universidades) {
    const u = universidades;
    const students = u.estudiantes.at(-1);
    const hubMigas: Miga[] = [
      ["/", "Inicio"],
      ["/universidades", "Universidades"],
    ];
    const hubRespuesta = universitiesAnswer(u);
    const hubResumen = hubRespuesta.answer;
    estatica("/universidades", {
      figura: "UNCuyo y UTN",
      bajada: "Cuánto les transfiere Nación y qué datos faltan.",
      ld: [breadcrumb(hubMigas), faq(faqPairs([hubRespuesta]))],
      html: cuerpo({
        migas: hubMigas,
        h1: "Universidades nacionales en Mendoza",
        pregunta: hubRespuesta.question,
        resumen: hubResumen,
        secciones: [{ titulo: "Universidades", items: [{ texto: "Universidad Nacional de Cuyo", href: "/universidades/uncuyo" }] }],
        fuente: { nombre: "Presupuesto Abierto, Ministerio de Economía", url: fuente("universidades-presupuesto")?.url },
        actualizado: lastFetch("universidades-presupuesto"),
      }),
      lastmod: lastFetch("universidades-presupuesto"),
      prioridad: 0.6,
    });

    const migas: Miga[] = [...hubMigas, ["/universidades/uncuyo", "UNCuyo"]];
    const resumen = `Para ${u.enCurso.anio} la Universidad Nacional de Cuyo tiene presupuestados ${pesos(u.enCurso.presupuestado)} del Tesoro nacional (en pesos de ${u.referencia}), y al ${fechaLarga(u.enCurso.corte)} ya recibió ${pesos(u.enCurso.devengado)}.${students ? ` En ${students.anio} tuvo ${nf.format(students.estudiantes)} estudiantes de pregrado y grado y ${nf.format(students.egresados)} egresados.` : ""}`;
    estatica("/universidades/uncuyo", {
      figura: pesosCorto(u.enCurso.presupuestado),
      bajada: `Presupuesto de Nación para ${u.enCurso.anio}, en pesos de ${u.referencia}.`,
      ld: [breadcrumb(migas), faq([["¿Cuánta plata recibe la UNCuyo?", resumen]])],
      html: cuerpo({
        migas,
        h1: "¿Cuánto recibe la UNCuyo y a cuántos forma?",
        resumen,
        datos: u.transferencias.map((t) => [`Recibido en ${t.anio}`, pesos(t.real)]),
        secciones: u.disciplinas
          ? [
              {
                titulo: `Estudiantes por disciplina (${u.disciplinas.anio})`,
                items: u.disciplinas.items.map((d) => ({
                  texto: `${d.disciplina}: ${nf.format(d.estudiantes)} estudiantes y ${nf.format(d.egresados)} egresados`,
                })),
              },
            ]
          : [],
        fuente: { nombre: "Presupuesto Abierto y Anuario de Estadísticas Universitarias", url: fuente("universidades-presupuesto")?.url },
        actualizado: lastFetch("universidades-presupuesto"),
      }),
      lastmod: lastFetch("universidades-presupuesto"),
      prioridad: 0.6,
    });
  }

  estatica("/senales", {
    figura: `${senales.senales.length} señales`,
    bajada: "Contrataciones directas, una sola oferta, empresas nuevas: patrones que merecen explicación.",
    ld: [
      breadcrumb([
        ["/", "Inicio"],
        ["/senales", "Para mirar de cerca"],
      ]),
    ],
    html: cuerpo({
      migas: [
        ["/", "Inicio"],
        ["/senales", "Para mirar de cerca"],
      ],
      h1: "Señales en el gasto público de Mendoza",
      resumen:
        "Patrones en los datos oficiales de compras del Estado de Mendoza que merecen una explicación. No son acusaciones: son preguntas con los casos concretos para revisar.",
      secciones: [{ titulo: "Señales", items: senales.senales.map((s) => ({ texto: `${s.cifra} ${s.titulo}. ${s.matiz}` })) }],
      fuente: { nombre: "COMPR.AR Mendoza (contrataciones abiertas) y Registro Nacional de Sociedades", url: fuente("compras-ocds")?.url },
    }),
    lastmod: lastFetch("compras-ocds"),
    prioridad: 0.9,
  });

  estatica("/no-publicado", {
    figura: `${noPublicado.length} datos`,
    bajada: "Que deberían ser públicos y no lo son. Te explicamos cómo pedirlos con la Ley 9070.",
    ld: [
      breadcrumb([
        ["/", "Inicio"],
        ["/no-publicado", "Lo que no se publica"],
      ]),
    ],
    html: cuerpo({
      migas: [
        ["/", "Inicio"],
        ["/no-publicado", "Lo que no se publica"],
      ],
      h1: "Lo que el Estado de Mendoza no publica",
      resumen:
        "Datos que deberían ser públicos y no están en ningún sitio oficial de Mendoza. Cualquier persona puede pedirlos con la Ley 9070 de Acceso a la Información Pública.",
      secciones: Object.entries(NO_PUBLICADO_CATEGORIES)
        .map(([c, cat]) => ({
          titulo: cat.label,
          items: noPublicado
            .filter((n) => n.categoria === c)
            .map((n) => ({ texto: `${n.titulo}: ${n.que_es} Debería publicarlo: ${n.organismo}.` })),
        }))
        .filter((g) => g.items.length),
    }),
    lastmod: siteUpdated,
    prioridad: 0.7,
  });

  estatica("/pedir", {
    figura: "Nota en PDF",
    bajada: "Un pedido de acceso a la información pública, listo para presentar. Gratis y sin abogado.",
    ld: [
      breadcrumb([
        ["/", "Inicio"],
        ["/pedir", "Pedí información"],
      ]),
      faq([
        [
          "¿Cómo pido información pública en Mendoza?",
          "Con una nota de acceso a la información pública (Ley 9070): se indica a quién se pide, qué información y los datos de quien la pide (nombre, domicilio y un correo o teléfono). Se presenta en mesa de entradas o en el canal en línea del organismo, es gratis y no hace falta abogado.",
        ],
        [
          "¿Cuánto tienen para responder?",
          "Quince días hábiles desde que reciben el pedido (artículo 13 de la Ley 9070), que se pueden prorrogar una sola vez por otros quince con una explicación.",
        ],
        [
          "¿Tengo que explicar para qué quiero la información?",
          "No. La Ley 9070 dice que no hace falta justificar el pedido (artículo 9).",
        ],
      ]),
    ],
    html: cuerpo({
      migas: [
        ["/", "Inicio"],
        ["/pedir", "Pedí información"],
      ],
      h1: "Pedí información pública",
      resumen:
        "Armá una nota formal de acceso a la información pública para cualquiera de los 18 municipios de Mendoza o para un organismo de la provincia, completala en la página y descargala en PDF para presentarla. Tus datos no salen de tu dispositivo.",
    }),
    lastmod: siteUpdated,
    prioridad: 0.7,
  });

  estatica("/cartel", {
    figura: "Para imprimir o compartir",
    bajada: "Qué publica tu municipio, cuánta plata recibe, en qué gasta y cuántos empleados tiene.",
    ld: [
      breadcrumb([
        ["/", "Inicio"],
        ["/cartel", "Hacé un cartel"],
      ]),
    ],
    html: cuerpo({
      migas: [
        ["/", "Inicio"],
        ["/cartel", "Hacé un cartel"],
      ],
      h1: "Hacé un cartel con datos de tu municipio",
      resumen:
        "Elegí tu municipio y qué querés mostrar: qué datos publica, uno que no publica, cuánta plata recibe de la Provincia, en qué gasta o cuántas personas trabajan. Descargalo en PDF para imprimir o como imagen para WhatsApp e Instagram, con su fuente y un código QR.",
    }),
    lastmod: siteUpdated,
    prioridad: 0.6,
  });

  estatica("/acerca-de", {
    figura: "Independiente y apartidario",
    bajada: "Quién lo hace, cómo se sostiene y cómo avisar un error.",
    ld: [
      breadcrumb([
        ["/", "Inicio"],
        ["/acerca-de", "Acerca de"],
      ]),
      { "@type": "AboutPage", url: url("/acerca-de"), about: { "@id": `${SITE_URL}/#organization` } },
    ],
    html: cuerpo({
      migas: [
        ["/", "Inicio"],
        ["/acerca-de", "Acerca de"],
      ],
      h1: "Acerca de Mendoza Transparente",
      resumen: ABOUT_POINTS.map((p) => p.text).join(" "),
      secciones: [
        {
          titulo: "Más sobre el proyecto",
          items: [
            { texto: "De dónde sale cada dato y cómo se procesa", href: "/fuentes" },
            { texto: "Cómo usar el sitio y glosario", href: "/como-leer" },
            { texto: "Avisar un error o sugerir un dato", href: "/participar?tipo=error" },
            { texto: "Código y archivos en GitHub", href: REPO_URL },
          ],
        },
      ],
    }),
    lastmod: siteUpdated,
    prioridad: 0.5,
  });

  estatica("/como-leer", {
    figura: "Guía y glosario",
    bajada: "Para qué sirve, cómo empezar y qué significan los términos que más confunden.",
    ld: [
      breadcrumb([
        ["/", "Inicio"],
        ["/como-leer", "Cómo leer estos datos"],
      ]),
      faq([
        [
          "¿Para qué sirve Mendoza Transparente?",
          "Reúne los datos públicos de la provincia de Mendoza, dispersos en decenas de sitios oficiales, y los ordena para entender en qué se gasta la plata, quién decide y qué falta publicar. Cada número enlaza a su fuente oficial.",
        ],
        ...GLOSSARY.map((g) => [`¿Qué es ${g.term.replace(/\s*\(.*\)$/, "").toLowerCase()}?`, g.definition] as [string, string]),
      ]),
      {
        "@type": "DefinedTermSet",
        name: "Glosario de Mendoza Transparente",
        url: url("/como-leer"),
        hasDefinedTerm: GLOSSARY.map((g) => ({
          "@type": "DefinedTerm",
          name: g.term,
          description: g.definition,
          url: url(`/como-leer#${g.id}`),
        })),
      },
    ],
    html: cuerpo({
      migas: [
        ["/", "Inicio"],
        ["/como-leer", "Cómo leer estos datos"],
      ],
      h1: "Para qué sirve Mendoza Transparente y cómo usarlo",
      resumen:
        "Mendoza Transparente reúne los datos públicos de la provincia de Mendoza y los ordena para que cualquier persona pueda entender en qué se gasta la plata, quién decide y qué falta publicar. Cada número enlaza a su fuente oficial.",
      secciones: [{ titulo: "Glosario", items: GLOSSARY.map((g) => ({ texto: `${g.term}: ${g.definition}` })) }],
    }),
    lastmod: siteUpdated,
    prioridad: 0.7,
  });

  // ---------------------------------------------------------------- novedades semanales
  if (novedades.length) {
    const migasIndice: Miga[] = [
      ["/", "Inicio"],
      ["/novedades", "Novedades"],
    ];
    const semana = (u: WeeklyUpdate) => `Semana del ${fechaLarga(u.week)}`;
    const cantidad = (u: WeeklyUpdate) => `${u.items.length} ${u.items.length === 1 ? "novedad" : "novedades"}`;
    const ultima = novedades[0]!;
    estatica("/novedades", {
      figura: cantidad(ultima),
      bajada: `Esta semana: ${ultima.summary.charAt(0).toLowerCase()}${ultima.summary.slice(1)}`,
      ld: [
        breadcrumb(migasIndice),
        {
          "@type": "Blog",
          name: "Novedades de Mendoza Transparente",
          url: url("/novedades"),
          publisher,
          blogPost: novedades.map((u) => ({
            "@type": "BlogPosting",
            headline: u.title,
            url: url(`/novedades/${u.week}`),
            datePublished: u.week,
          })),
        },
      ],
      html: cuerpo({
        migas: migasIndice,
        h1: "Novedades",
        resumen: "Cada semana contamos qué sumamos al sitio: datos nuevos, páginas nuevas y lo que mejoramos a partir de lo que nos piden.",
        secciones: [
          { titulo: "Semanas", items: novedades.map((u) => ({ texto: `${semana(u)}: ${u.title}`, href: `/novedades/${u.week}` })) },
        ],
      }),
      lastmod: ultima.week,
      prioridad: 0.5,
    });
    for (const u of novedades) {
      const path = `/novedades/${u.week}`;
      const [, m, d] = u.week.split("-").map(Number);
      paginas.push({
        path,
        title: titulo(u.title),
        description: descripcion(`${semana(u)} en Mendoza Transparente: ${u.summary}`),
        og: {
          slug: `novedades-${u.week}`,
          eyebrow: `NOVEDADES · SEMANA DEL ${d} ${MESES[m! - 1]!.slice(0, 3).toUpperCase()}`,
          titulo: u.title,
          figura: cantidad(u),
          bajada: u.summary,
        },
        ld: [
          breadcrumb([...migasIndice, [path, semana(u)]]),
          {
            "@type": "BlogPosting",
            headline: u.title,
            description: u.summary,
            url: url(path),
            datePublished: u.week,
            image: ogImageUrl(`novedades-${u.week}`),
            inLanguage: "es-AR",
            publisher,
          },
        ],
        html: cuerpo({
          migas: [...migasIndice, [path, semana(u)]],
          h1: u.title,
          resumen: u.summary,
          secciones: [{ titulo: "Novedades", items: u.items.map((i) => ({ texto: `${i.title}: ${i.text}`, href: i.link?.to })) }],
        }),
        lastmod: u.week,
        prioridad: 0.4,
      });
    }
  }

  estatica("/participar", {
    figura: "Participá",
    bajada: "Registrá tu pedido de información y contanos qué te respondió el Estado.",
    ld: [
      breadcrumb([
        ["/", "Inicio"],
        ["/participar", "Participá"],
      ]),
    ],
    html: cuerpo({
      migas: [
        ["/", "Inicio"],
        ["/participar", "Participá"],
      ],
      h1: "Sumate a Mendoza Transparente",
      resumen:
        "Registrá los pedidos de acceso a la información pública que presentaste en Mendoza (Ley 9070) con su número de trámite, contanos qué te respondieron, reportá errores o sugerí datos. Publicamos cuántos pedidos hay y cuánto responde el Estado.",
    }),
    lastmod: siteUpdated,
    prioridad: 0.6,
  });

  estatica("/fuentes", {
    figura: `${index.sources.length} fuentes`,
    bajada: "Oficiales y abiertas: de dónde sale cada dato, cada cuánto se actualiza y cómo bajarlo.",
    ld: [
      breadcrumb([
        ["/", "Inicio"],
        ["/fuentes", "Fuentes"],
      ]),
    ],
    html: cuerpo({
      migas: [
        ["/", "Inicio"],
        ["/fuentes", "Fuentes"],
      ],
      h1: "Fuentes y metodología de los datos públicos de Mendoza",
      resumen:
        "Todas las fuentes oficiales que usa Mendoza Transparente, con su organismo, frecuencia y descarga en CSV, y qué se hace con cada archivo desde que se descarga hasta que llega a la página.",
      secciones: [
        { titulo: "Cómo se procesan los datos", items: METHOD_STEPS.map((m) => ({ texto: `${m.title}. ${m.text}` })) },
        {
          titulo: "Fuentes",
          items: index.sources.map((s) => ({
            texto: `${s.nombre} (${s.organismo})`,
            href: s.id === "poblacion" ? "/poblacion" : `/datos/${s.id}`,
          })),
        },
      ],
    }),
    lastmod: siteUpdated,
    prioridad: 0.5,
  });

  // ---------------------------------------------------------------- funcionarios
  const GRUPO: Record<string, string> = {
    ejecutivo: "Poder Ejecutivo provincial",
    intendentes: "Intendentes",
    diputados_provincial: "Diputados provinciales",
    senado_provincial: "Senadores provinciales",
    diputados_nacional: "Diputados nacionales por Mendoza",
    senado_nacional: "Senadores nacionales por Mendoza",
  };
  estatica("/funcionarios", {
    figura: `${funcionarios.personas.length} funcionarios`,
    bajada: "Gobierno, Legislatura, intendentes y Congreso: partido, mandato, patrimonio y sueldo.",
    ld: [
      breadcrumb([
        ["/", "Inicio"],
        ["/funcionarios", "Funcionarios"],
      ]),
    ],
    html: cuerpo({
      migas: [
        ["/", "Inicio"],
        ["/funcionarios", "Funcionarios"],
      ],
      h1: "Funcionarios públicos de Mendoza",
      resumen:
        "Quiénes representan a Mendoza: gobernador, ministros, diputados y senadores provinciales, intendentes y legisladores nacionales, con su partido o bloque, mandato, declaración jurada y sueldo cuando es público.",
      secciones: Object.entries(GRUPO).map(([g, t]) => ({
        titulo: t,
        items: funcionarios.personas
          .filter((p) => p.grupo === g)
          .map((p) => ({ texto: `${p.nombre}, ${p.cargo}`, href: `/funcionarios/${p.role}/${p.slug}` })),
      })),
    }),
    lastmod: officialsUpdated,
    prioridad: 0.9,
  });

  // Who held each position before: /funcionarios/historial (ex officials open in a sheet, so they have no page).
  if (historial.people.length || historial.elections.length) {
    const path = "/funcionarios/historial";
    const migas: Miga[] = [
      ["/", "Inicio"],
      ["/funcionarios", "Funcionarios"],
      [path, "Historial"],
    ];
    const governors = historial.elections.filter((e) => e.governor);
    const firstYear = historial.elections.at(-1)?.year;
    const resumen = `Quiénes ganaron cada elección en Mendoza${firstYear ? ` desde ${firstYear}` : ""} y por qué partido, según las actas de la Junta Electoral${historial.formerCount ? `, y ${nf.format(historial.formerCount)} ex funcionarios con los cargos que ocuparon y sus fechas, según la Oficina de Ética Pública` : ""}.`;
    paginas.push({
      path,
      title: titulo("Quién ocupó cada cargo en Mendoza"),
      description: descripcion(resumen),
      og: {
        slug: "funcionarios-historial",
        eyebrow: "FUNCIONARIOS",
        titulo: "¿Quién ocupó cada cargo?",
        figura: `${nf.format(historial.people.length)} personas`,
        bajada: "Gobernadores, elecciones y ex funcionarios de Mendoza, con sus fechas.",
      },
      ld: [
        breadcrumb(migas),
        faq(
          governors.map((e) => [
            `¿Quién ganó la elección a gobernador de Mendoza en ${e.year}?`,
            `${e.governor!.name}${e.governor!.party ? `, por ${e.governor!.party}` : ""}, según el acta de proclamación de la Junta Electoral.`,
          ]),
        ),
      ],
      html: cuerpo({
        migas,
        h1: "¿Quién ocupó cada cargo?",
        resumen,
        secciones: [
          {
            titulo: "Gobernadores",
            items: governors.map((e) => ({
              texto: `${e.year}: ${e.governor!.name}${e.governor!.party ? ` (${e.governor!.party})` : ""}`,
              href: e.governor!.href,
            })),
          },
          ...historial.elections.map((e) => ({
            titulo: `Elección del ${fechaLarga(e.date)}`,
            items: e.offices.map((o) => ({
              texto: `${o.label} (${o.total}): ${o.parties.map((x) => `${x.nombre} ${x.valor}`).join(", ")}`,
            })),
          })),
        ],
        fuente: { nombre: "Junta Electoral de Mendoza y Oficina de Ética Pública" },
      }),
      lastmod: newestFetch("junta-electoral", "etica-publica"),
      prioridad: 0.7,
    });
  }

  // Viajes oficiales: /funcionarios/viajes (cada viaje se abre en una hoja, así que no tiene página propia).
  if (viajes.trips.length) {
    const path = "/funcionarios/viajes";
    const migas: Miga[] = [
      ["/", "Inicio"],
      ["/funcionarios", "Funcionarios"],
      [path, "Viajes oficiales"],
    ];
    const trips = viajes.trips;
    const people = new Set(trips.flatMap((t) => t.travelers.map((x) => x.name))).size;
    const countries = [...new Set(trips.flatMap((t) => t.countries))];
    const paid = trips.filter((t) => t.cost === "paga_provincia").length;
    const silent = trips.filter((t) => t.cost === "no_informa").length;
    const firstYear = trips.map((t) => (t.from ?? t.normDate ?? t.published).slice(0, 4)).sort()[0];
    const resumen = `${nf.format(trips.length)} viajes en misión oficial autorizados por decreto desde ${firstYear}: ${nf.format(people)} personas a ${nf.format(countries.length)} países. En ${nf.format(paid)} el decreto dice que paga la Provincia; ${nf.format(silent)} no dicen nada sobre el costo y ninguno trae el monto.`;
    paginas.push({
      path,
      title: titulo("Viajes oficiales de funcionarios de Mendoza"),
      description: descripcion(resumen),
      og: {
        slug: "funcionarios-viajes",
        eyebrow: "FUNCIONARIOS",
        titulo: "Viajes oficiales",
        figura: `${nf.format(trips.length)} viajes`,
        bajada: "A dónde viajaron los funcionarios de Mendoza, para qué y quién lo pagó.",
      },
      ld: [
        breadcrumb(migas),
        {
          "@type": "Dataset",
          name: "Misiones oficiales de funcionarios de Mendoza",
          description: resumen,
          url: url(path),
          license: "https://creativecommons.org/licenses/by/4.0/",
          creator: { "@type": "Organization", name: "Mendoza Transparente" },
          isBasedOn: "https://boe.mendoza.gov.ar/",
        },
        faq([
          [
            "¿Cuánto cuestan los viajes oficiales de los funcionarios de Mendoza?",
            `Ningún decreto de misión oficial publicado en el Boletín Oficial trae el monto. En ${nf.format(paid)} de ${nf.format(trips.length)} el decreto dice que la Provincia paga pasajes, estadía o viáticos, y ${nf.format(silent)} no dicen nada sobre el costo. El gasto se puede pedir con la Ley 9070.`,
          ],
          [
            "¿A qué países viajan los funcionarios de Mendoza?",
            `Según los decretos de misión oficial: ${countries.slice(0, 10).join(", ")}.`,
          ],
        ]),
      ],
      html: cuerpo({
        migas,
        h1: "Viajes oficiales",
        resumen,
        secciones: [
          {
            titulo: "Todos los viajes",
            items: trips.map((t) => ({
              texto: `${t.from ? `${fechaLarga(t.from)}, ` : ""}${t.destination}: ${t.travelers.map((x) => x.name).join(", ")}${t.reason ? ` (${t.reason})` : ""}`,
              href: `${path}?viaje=${t.id}`,
            })),
          },
        ],
        fuente: { nombre: "Boletín Oficial de Mendoza", url: "https://boe.mendoza.gov.ar/" },
      }),
      lastmod:
        trips
          .map((t) => t.published)
          .sort()
          .at(-1) ?? hoy,
      prioridad: 0.7,
    });
  }

  // Una página por cargo: /funcionarios/diputados-provinciales
  for (const [key, role] of Object.entries(ROLES)) {
    const people = funcionarios.personas.filter((p) => p.grupo === key);
    if (!people.length) continue;
    const path = `/funcionarios/${role.slug}`;
    // Las dos cámaras de la Legislatura responden primero cuántos son y de qué bloque (src/chamber-summary.ts).
    const chamber = key === "diputados_provincial" || key === "senado_provincial" ? chamberSummary(key, funcionarios.personas) : null;
    // Los otros cargos responden la pregunta con la que se los busca, visible como <h2> (src/section-answers.ts).
    const answer = chamber ? null : roleAnswer(key as Parameters<typeof roleAnswer>[0], people);
    const preguntas = chamber ? faqPairs(chamber.questions) : answer ? faqPairs([answer]) : undefined;
    const migas: Miga[] = [
      ["/", "Inicio"],
      ["/funcionarios", "Funcionarios"],
      [path, role.title],
    ];
    paginas.push({
      path,
      title: titulo(chamber?.seoTitle ?? role.title),
      description: chamber
        ? descripcion(chamber.description)
        : descripcionSinElipsis([
            role.description,
            answer!.answer,
            ["Cada ficha trae su declaración jurada y las elecciones que ganó.", "Con su declaración jurada."],
          ]),
      og: {
        slug: `cargo-${role.slug}`,
        eyebrow: "FUNCIONARIOS",
        titulo: role.title,
        figura: `${people.length} ${people.length === 1 ? "persona" : "personas"}`,
        bajada: role.description,
      },
      ld: preguntas ? [breadcrumb(migas), faq(preguntas)] : [breadcrumb(migas)],
      html: cuerpo({
        migas,
        h1: role.title,
        ...(answer ? { pregunta: answer.question } : {}),
        resumen: chamber?.intro ?? `${answer!.answer} ${role.description}`,
        ...(chamber ? { preguntas } : {}),
        secciones: [
          {
            titulo: role.title,
            items: people.map((p) => ({
              // En las cámaras el cargo es el título de la página: repetirlo («Diputado/a provincial») en cada fila no suma.
              texto: `${p.nombre}, ${[chamber ? null : p.cargo, p.bloque ?? p.partido, p.seccion].filter(Boolean).join(", ")}`,
              href: `/funcionarios/${p.role}/${p.slug}`,
            })),
          },
        ],
      }),
      lastmod: officialsUpdated,
      prioridad: 0.8,
    });
  }

  for (const p of funcionarios.personas) {
    const path = `/funcionarios/${p.role}/${p.slug}`;
    const lugar = officialPlace(p);
    const filiacion = p.partido ?? p.bloque;
    // El mismo resumen que muestra la ficha debajo del nombre (src/summaries.ts).
    const resumen = officialSummary(p);
    // El texto propio de la ficha, comparado con su cámara o su cargo (el mismo que muestra React).
    const perfil = officialProfile(p, officialContext(p, funcionarios.personas));
    // Las mismas preguntas que muestra la ficha en React (src/official-questions.ts).
    const questions = officialQuestions(p);
    const migas: Miga[] = [
      ["/", "Inicio"],
      ["/funcionarios", "Funcionarios"],
      [`/funcionarios/${p.role}`, ROLES[p.grupo].title],
      [path, p.nombre],
    ];
    const pedidoSueldo = SALARY_REQUEST[p.grupo];
    const datos: [string, string, string?][] = [
      ["Cargo", p.cargo],
      ["Organismo", p.organismo],
      ...(p.partido ? ([["Partido o frente", p.partido]] as [string, string][]) : []),
      ...(p.bloque ? ([["Bloque", p.bloque]] as [string, string][]) : []),
      ...(p.seccion ? ([["Electo por", p.seccion]] as [string, string][]) : []),
      ...(p.mandatoDesde || p.mandatoHasta
        ? ([["Mandato", `${p.mandatoDesde ?? "?"}–${p.mandatoHasta ?? "?"}`]] as [string, string][])
        : []),
      ...(p.ddjj ? ([["Bienes declarados (valor fiscal)", pesos(p.ddjj.totalBienes)]] as [string, string][]) : []),
      p.remuneracion.length
        ? ["Sueldo", p.remuneracion.map((r) => `${r.concepto}: ${pesos(r.monto)}`).join("; ")]
        : ["Sueldo", "No publicado: se puede pedir con la Ley 9070", `/no-publicado${pedidoSueldo ? `?dato=${pedidoSueldo}` : ""}`],
    ];
    paginas.push({
      path,
      title: titulo(
        officialSeoTitle(p) ??
          `${p.nombre}: ${p.grupo === "intendentes" ? `intendente de ${p.organismo}` : p.cargo.includes("/") ? p.organismo : p.cargo.replace(/\s*\(.*\)$/, "")}`,
        p.nombre,
      ),
      description: descripcion(resumen),
      og: {
        slug: `funcionario-${p.id}`,
        eyebrow: GRUPO[p.grupo]!.toUpperCase(),
        titulo: p.nombre,
        figura: p.ddjj ? pesosCorto(p.ddjj.totalBienes) : (filiacion ?? upperFirst(lugar)),
        bajada: p.ddjj
          ? `Inmuebles y vehículos declarados, en pesos a valor fiscal. ${upperFirst(lugar)}.`
          : `${upperFirst(lugar)}${p.mandatoHasta ? `, mandato hasta ${p.mandatoHasta}` : ""}.`,
      },
      ld: [
        {
          "@type": "Person",
          name: p.nombre,
          jobTitle: p.cargo,
          url: url(path),
          ...(p.foto ? { image: `${SITE_URL}${p.foto}` } : {}),
          worksFor: { "@type": "GovernmentOrganization", name: p.organismo, areaServed: MENDOZA },
          ...(p.party ? { affiliation: { "@type": "PoliticalParty", "@id": partyId(p.party.slug), name: p.party.name } } : {}),
          description: resumen,
        },
        breadcrumb(migas),
        faq(faqPairs(questions)),
      ],
      html: cuerpo({
        migas,
        h1: `${p.nombre}, ${lugar}`,
        resumen: [resumen, ...perfil].join(" "),
        datos,
        preguntas: faqPairs(questions),
        secciones: [
          ...(p.party
            ? [{ titulo: "Partido, frente o bloque", items: [{ texto: filiacion ?? p.party.name, href: `/partidos/${p.party.slug}` }] }]
            : []),
          ...(p.municipalities.length
            ? [
                {
                  titulo: p.grupo === "intendentes" ? "Gobierna" : `Representa a la ${p.seccion?.toLowerCase() ?? "sección"}`,
                  items: p.municipalities.map((m) => ({ texto: m.name, href: `/municipios/${m.slug}` })),
                },
              ]
            : []),
          ...(p.municipalBudget
            ? [
                {
                  titulo: "Presupuesto a cargo",
                  items: [
                    {
                      texto: `Presupuesto ${p.municipalBudget.year} de ${p.municipalBudget.name}`,
                      href: `/municipios/${p.municipalBudget.slug}/presupuesto/${p.municipalBudget.year}`,
                    },
                  ],
                },
              ]
            : []),
          ...(p.agency ? [{ titulo: "Organismo a cargo", items: [{ texto: p.agency.name, href: `/gobierno/${p.agency.slug}` }] }] : []),
          {
            titulo: "Elecciones que ganó",
            items: (p.elected ?? []).map((e) => ({
              texto: `${e.date.slice(0, 4)}: ${e.role}, ${e.place}${e.party ? ` (${e.party})` : ""}`,
            })),
          },
          {
            titulo: "Viajes oficiales",
            items: (p.trips ?? []).map((t) => ({
              texto: `${t.from ? `${fechaLarga(t.from)}: ` : ""}${t.destination}${t.reason ? `, ${t.reason}` : ""}`,
              href: `/funcionarios/viajes?viaje=${t.id}`,
            })),
          },
          {
            titulo: "Cargos anteriores",
            items: (p.pastPositions ?? []).map((c) => ({
              texto: `${[c.role, c.agency].filter(Boolean).join(", ")}${c.from ? ` (${c.from.slice(0, 4)}–${c.to?.slice(0, 4) ?? ""})` : ""}`,
            })),
          },
        ],
        fuente: {
          nombre: "Legislatura, Gobierno de Mendoza, Junta Electoral, Congreso y Oficina de Ética Pública",
          url: p.fuenteUrl,
        },
      }),
      lastmod: p.ddjj?.fecha ?? officialsUpdated,
      prioridad: 0.7,
    });
  }

  // ---------------------------------------------------------------- partidos, frentes y bloques
  if (partidos.length) {
    const migasIndice: Miga[] = [
      ["/", "Inicio"],
      ["/funcionarios", "Funcionarios"],
      ["/partidos", "Partidos"],
    ];
    const conCargos = partidos.filter((x) => x.inOffice > 0);
    const linea = (x: PartySummary) =>
      [
        x.inOffice > 0 && `${nf.format(x.inOffice)} en funciones`,
        x.seatsWon > 0 && `${nf.format(x.seatsWon)} ${x.seatsWon === 1 ? "cargo ganado" : "cargos ganados"} desde 2015`,
      ]
        .filter(Boolean)
        .join(", ");
    estatica("/partidos", {
      figura: `${conCargos.length} con cargos hoy`,
      bajada: "Quiénes ocupan un cargo con cada partido, frente o bloque, y qué ganó cada uno desde 2015.",
      ld: [
        breadcrumb(migasIndice),
        {
          "@type": "ItemList",
          name: "Partidos, frentes y bloques de Mendoza",
          itemListElement: partidos.map((x, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: x.name,
            url: url(`/partidos/${x.slug}`),
          })),
        },
      ],
      html: cuerpo({
        migas: migasIndice,
        h1: "Partidos, frentes y bloques de Mendoza",
        resumen: `${conCargos.length} partidos, frentes o bloques tienen hoy a alguien en un cargo electo en Mendoza: Legislatura, intendencias, gobernación y Congreso. Para cada uno, quiénes son y cuántas bancas y cargos ganó en las elecciones desde 2015, según las actas de la Junta Electoral. Los cargos designados, como los ministros, no tienen partido en ninguna fuente oficial.`,
        secciones: [
          { titulo: "Con cargos hoy", items: conCargos.map((x) => ({ texto: `${x.name}: ${linea(x)}`, href: `/partidos/${x.slug}` })) },
          {
            titulo: "En elecciones anteriores",
            items: partidos.filter((x) => x.inOffice === 0).map((x) => ({ texto: `${x.name}: ${linea(x)}`, href: `/partidos/${x.slug}` })),
          },
        ],
        fuente: { nombre: "Legislatura de Mendoza, Gobierno de Mendoza y Junta Electoral de Mendoza" },
      }),
      lastmod: partiesUpdated,
      prioridad: 0.8,
    });

    /** El cargo, corto, para nombrar a cada persona en funciones. */
    const CARGO_CORTO: Record<string, string> = {
      ejecutivo: "Ejecutivo provincial",
      intendentes: "intendencia",
      diputados_provincial: "Diputados de Mendoza",
      senado_provincial: "Senado de Mendoza",
      diputados_nacional: "Diputados de la Nación",
      senado_nacional: "Senado de la Nación",
    };
    for (const summary of partidos) {
      const x = await json<PartyDetail>(`temas/partidos/${summary.slug}.json`);
      const path = `/partidos/${x.slug}`;
      const migas: Miga[] = [...migasIndice, [path, x.name]];
      // "UCR" is how people search it; the full name goes too.
      const nombre = x.short && x.short !== x.name && x.short.length > 2 && x.name.length > 3 ? `${x.short} (${x.name})` : x.name;
      const count = (group: string) => x.members.find((g) => g.group === group)?.people.length ?? 0;
      const legislators = count("diputados_provincial") + count("senado_provincial");
      const mayors = count("intendentes");
      const national = count("diputados_nacional") + count("senado_nacional");
      const partes = [
        legislators && `${nf.format(legislators)} ${legislators === 1 ? "legislador provincial" : "legisladores provinciales"}`,
        mayors && `${nf.format(mayors)} ${mayors === 1 ? "intendente" : "intendentes"}`,
        national && `${nf.format(national)} ${national === 1 ? "legislador nacional" : "legisladores nacionales"}`,
        count("ejecutivo") && "la gobernación",
      ].filter(Boolean) as string[];
      const listaHumana = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}`);
      const hoyTiene = partes.length ? `Hoy tiene ${listaHumana(partes)}` : "Hoy no tiene cargos electos en funciones";
      const gano = x.seatsWon
        ? `En las elecciones desde 2015 ganó ${nf.format(x.seatsWon)} ${x.seatsWon === 1 ? "cargo" : "cargos"} como titular, según las actas de la Junta Electoral`
        : "";
      const tambien = x.aliases.length ? ` También figura como ${listaHumana(x.aliases.map((a) => a.name))}.` : "";
      const resumen = `${hoyTiene}.${gano ? ` ${gano}.` : ""}${tambien}`;
      // Lo propio de cada partido, con lo que ya arma la sección: quiénes están en funciones y dónde, qué ganó en cada
      // elección y cuántos de sus electos hoy no tienen cargo. Las personas tienen su link en las secciones de abajo.
      const enFunciones = x.members.flatMap((g) => g.people.map((m) => `${m.name} (${CARGO_CORTO[g.group] ?? g.group}, ${m.place})`));
      const porEleccion = x.elections
        .filter((e) => e.offices.length)
        .map(
          (e) =>
            `en ${e.year}, ${listaHumana(e.offices.map((o) => `${nf.format(o.count)} en ${o.label.charAt(0).toLowerCase()}${o.label.slice(1)}`))}`,
        );
      const perfil = [
        enFunciones.length
          ? `En funciones por ${x.name}: ${enFunciones.length > 6 ? `${enFunciones.slice(0, 6).join(", ")} y ${nf.format(enFunciones.length - 6)} más` : listaHumana(enFunciones)}.`
          : "",
        porEleccion.length ? `Cargos que ganó ${x.name} en cada elección: ${porEleccion.join("; ")}.` : "",
        x.former.length
          ? `${nf.format(x.former.length)} ${x.former.length === 1 ? "persona electa" : "personas electas"} por ${x.name} hoy no ${x.former.length === 1 ? "tiene" : "tienen"} cargo.`
          : "",
      ]
        .filter(Boolean)
        .join(" ");
      // "Cambia Mendoza", not "Cambia Mendoza en Mendoza".
      const enMendoza = (n: string) => (/mendoza/i.test(n) ? n : `${n} en Mendoza`);
      const quienes =
        count("ejecutivo") && mayors
          ? "gobernador e intendentes"
          : legislators && mayors
            ? "legisladores e intendentes"
            : legislators
              ? "sus legisladores"
              : mayors
                ? "sus intendentes"
                : "";
      const titleBase = quienes ? `${enMendoza(nombre)}: ${quienes}` : enMendoza(nombre);
      paginas.push({
        path,
        title: titulo(titleBase.length > 60 ? enMendoza(nombre) : titleBase),
        description: descripcion(`${enMendoza(x.name)}. ${resumen}`),
        og: {
          slug: `partido-${x.slug}`,
          eyebrow: "PARTIDOS",
          titulo: x.name,
          figura: x.inOffice ? `${nf.format(x.inOffice)} en funciones` : `${nf.format(x.seatsWon)} cargos ganados`,
          bajada: x.inOffice ? `${listaHumana(partes)}.` : `Cargos ganados desde 2015, según la Junta Electoral.`,
        },
        ld: [
          {
            "@type": "PoliticalParty",
            "@id": partyId(x.slug),
            name: x.name,
            ...(x.aliases.length || x.short.length > 2
              ? { alternateName: [...new Set([...(x.short.length > 2 ? [x.short] : []), ...x.aliases.map((a) => a.name)])] }
              : {}),
            url: url(path),
            ...(x.logo ? { logo: `${SITE_URL}${x.logo}` } : {}),
            ...(x.wikidata ? { sameAs: [`https://www.wikidata.org/wiki/${x.wikidata}`] } : {}),
            areaServed: MENDOZA,
            description: resumen,
            ...(x.inOffice
              ? {
                  member: x.members.flatMap((g) =>
                    g.people.map((m) => ({ "@type": "Person", name: m.name, url: url(`/funcionarios/${m.role}/${m.slug}`) })),
                  ),
                }
              : {}),
          },
          breadcrumb(migas),
          faq([
            ...(legislators
              ? ([
                  [
                    `¿Cuántos legisladores tiene ${nombre} en Mendoza?`,
                    `${nf.format(legislators)} en la Legislatura de Mendoza (${nf.format(count("senado_provincial"))} en el Senado y ${nf.format(count("diputados_provincial"))} en Diputados), según los bloques que publica cada cámara.`,
                  ],
                ] as [string, string][])
              : []),
            ...(mayors
              ? ([
                  [
                    `¿Qué intendentes de Mendoza son de ${nombre}?`,
                    `${listaHumana(x.members.find((g) => g.group === "intendentes")!.people.map((m) => `${m.name} (${m.place})`))}.`,
                  ],
                ] as [string, string][])
              : []),
            ...(x.seatsWon ? ([[`¿Cuántos cargos ganó ${nombre} en Mendoza?`, `${gano}.`]] as [string, string][]) : []),
          ]),
        ],
        html: cuerpo({
          migas,
          h1: enMendoza(x.name),
          resumen: perfil ? `${resumen} ${perfil}` : resumen,
          secciones: [
            ...x.members.map((g) => ({
              titulo: GRUPO[g.group]!,
              items: g.people.map((m) => ({
                texto: `${m.name}, ${m.place}${m.asWritten !== x.name ? ` (${m.via === "bloque" ? "bloque" : "figura como"} ${m.asWritten})` : ""}`,
                href: `/funcionarios/${m.role}/${m.slug}`,
              })),
            })),
            {
              titulo: "Qué ganó en cada elección",
              items: x.elections.map((e) => ({
                texto: `${fechaLarga(e.date)}: ${e.offices.map((o) => `${o.label} ${o.count}`).join(", ")}`,
              })),
            },
            {
              titulo: "Electos que hoy no tienen cargo",
              items: x.former.slice(0, 50).map((f) => ({
                texto: `${f.name}, ${f.role} (${f.place}, ${f.year})`,
                href: `/funcionarios/historial?persona=${f.id}`,
              })),
            },
            { titulo: "También figura como", items: x.aliases.map((a) => ({ texto: `${a.name}: ${a.reason}` })) },
          ],
          fuente: { nombre: "Legislatura de Mendoza, Gobierno de Mendoza y Junta Electoral de Mendoza" },
        }),
        lastmod: partiesUpdated,
        prioridad: x.inOffice ? 0.7 : 0.5,
        // Los partidos sin cargos en funciones casi no tienen contenido propio: se indexan los que hoy gobiernan o legislan.
        indexar: x.inOffice > 0,
      });
    }
  }

  // ---------------------------------------------------------------- gobierno por dentro
  const agencies = await json<AgencySummary[]>("temas/gobierno.json", []);
  if (agencies.length) {
    const totalStaff = agencies.reduce((s, a) => s + (a.staff ?? 0), 0);
    estatica("/gobierno", {
      figura: `${nf.format(totalStaff)} cargos`,
      bajada: "Cada ministerio y organismo: quién lo conduce, cuántos cargos tiene y cuánto cuesta.",
      ld: [
        breadcrumb([
          ["/", "Inicio"],
          ["/gobierno", "Gobierno por dentro"],
        ]),
      ],
      html: cuerpo({
        migas: [
          ["/", "Inicio"],
          ["/gobierno", "Gobierno por dentro"],
        ],
        h1: "Cómo está organizado el Estado de Mendoza",
        resumen: `El Estado provincial de Mendoza tiene ${nf.format(totalStaff)} cargos de planta, repartidos en ministerios, organismos de control y entes. Para cada uno: quién lo conduce, cuántos cargos tiene, cuánto cuesta su personal, qué hace y qué compra.`,
        secciones: [
          {
            titulo: "Organismos",
            items: agencies.map((a) => ({
              texto: `${a.name}${a.head ? `: ${a.head.name}, ${a.head.role}` : ""}${a.staff ? ` (${nf.format(a.staff)} cargos)` : ""}`,
              href: `/gobierno/${a.slug}`,
            })),
          },
        ],
        fuente: { nombre: "Ley de Responsabilidad Fiscal (anexo 19), Oficina de Ética Pública y COMPR.AR" },
      }),
      lastmod: governmentUpdated,
      prioridad: 0.8,
    });
  }
  for (const s of agencies) {
    const a = await json<AgencyDetail | null>(`temas/gobierno/${s.slug}.json`, null);
    if (!a) continue;
    const path = `/gobierno/${a.slug}`;
    const migas: Miga[] = [
      ["/", "Inicio"],
      ["/gobierno", "Gobierno por dentro"],
      ...(a.parent ? ([[`/gobierno/${a.parent.slug}`, a.parent.name]] as Miga[]) : []),
      [path, a.name],
    ];
    const resumen = [
      `${a.name}${a.parent ? `, que depende de ${a.parent.name},` : ""} es un organismo del Estado de Mendoza.`,
      a.head ? `Lo conduce ${a.head.name} (${a.head.role}).` : "",
      a.staff
        ? `Tiene ${nf.format(a.staff)} cargos de planta${a.staffPeriod ? ` (${a.staffPeriod.replace("-T", ", trimestre ")})` : ""}.`
        : "",
      a.annualCostReal ? `Su personal cuesta ${pesos(a.annualCostReal)} por año, en pesos de ${a.realReference}.` : "",
      a.purchases ? `Hizo ${nf.format(a.purchases.processes)} procesos de compra.` : "",
      // El puesto por personal y costo, y sus proveedores principales: el mismo texto que la ficha de React.
      ...governmentAgencyProfile(a),
    ]
      .filter(Boolean)
      .join(" ");
    paginas.push({
      path,
      title: titulo(a.name.length > 36 ? a.name : `${a.name}: personal, costo y compras`),
      description: descripcion(a.whatItDoes ? `${resumen} ${a.whatItDoes}` : resumen),
      og: {
        slug: `gobierno-${a.slug}`,
        eyebrow: "GOBIERNO DE MENDOZA",
        titulo: a.name,
        figura: a.staff ? `${nf.format(a.staff)} cargos` : (a.head?.name ?? "Organismo"),
        bajada: a.annualCostReal
          ? `Costo anual del personal: ${pesosCorto(a.annualCostReal)} (pesos de hoy).`
          : a.whatItDoes
            ? recortar(a.whatItDoes, 110)
            : "Quién lo conduce y qué compra.",
      },
      ld: [
        {
          "@type": "GovernmentOrganization",
          name: a.name,
          url: url(path),
          areaServed: MENDOZA,
          ...(a.whatItDoes ? { description: a.whatItDoes } : {}),
          ...(a.parent
            ? { parentOrganization: { "@type": "GovernmentOrganization", name: a.parent.name, url: url(`/gobierno/${a.parent.slug}`) } }
            : {}),
          ...(a.head
            ? {
                employee: {
                  "@type": "Person",
                  name: a.head.name,
                  jobTitle: a.head.role,
                  ...(a.head.path ? { url: url(a.head.path) } : {}),
                },
              }
            : {}),
          ...(a.staff ? { numberOfEmployees: { "@type": "QuantitativeValue", value: a.staff } } : {}),
          ...(a.site ? { sameAs: a.site } : {}),
        },
        breadcrumb(migas),
        faq([
          ...(a.head ? ([[`¿Quién conduce ${a.name}?`, `${a.head.name}, ${a.head.role}.`]] as [string, string][]) : []),
          ...(a.staff
            ? ([
                [
                  `¿Cuántos empleados tiene ${a.name}?`,
                  `${nf.format(a.staff)} cargos de planta según el último informe de Responsabilidad Fiscal. Son cargos, no personas.`,
                ],
              ] as [string, string][])
            : []),
          ...(a.whatItDoes ? ([[`¿Qué hace ${a.name}?`, a.whatItDoes]] as [string, string][]) : []),
        ]),
      ],
      html: cuerpo({
        migas,
        h1: a.name,
        resumen,
        datos: [
          ...(a.head ? ([["Conducción", `${a.head.name}, ${a.head.role}`]] as [string, string][]) : []),
          ...(a.staff ? ([["Cargos de planta", nf.format(a.staff)]] as [string, string][]) : []),
          ...(a.annualCostReal ? ([["Costo anual del personal", pesos(a.annualCostReal)]] as [string, string][]) : []),
          ...(a.law ? ([["Norma", a.law]] as [string, string][]) : []),
        ],
        secciones: [
          { titulo: "Qué hace", items: a.points.map((texto) => ({ texto })) },
          {
            titulo: "Equipo de conducción",
            items: a.team.map((t) => ({ texto: `${t.name}, ${t.role}`, ...(t.path ? { href: t.path } : {}) })),
          },
          {
            titulo: "Principales proveedores",
            items: [
              ...(a.purchases?.topSuppliers ?? []).map((p) => ({
                texto: `${p.name}: ${pesos(p.amount)}`,
                ...(p.slug ? { href: `/proveedores/${p.slug}` } : {}),
              })),
              // Enlace interno (docs/planes/recuperar-busquedas.md, etapa 5).
              ...(a.purchases?.topSuppliers.length ? [{ texto: "Todos los proveedores del Estado de Mendoza", href: "/proveedores" }] : []),
            ],
          },
          { titulo: "Organismos que dependen de este", items: a.children.map((c) => ({ texto: c.name, href: `/gobierno/${c.slug}` })) },
        ],
        fuente: { nombre: "Ley de Responsabilidad Fiscal (anexo 19), Oficina de Ética Pública, COMPR.AR y Boletín Oficial" },
      }),
      lastmod: governmentUpdated,
      prioridad: 0.7,
    });
  }

  // ---------------------------------------------------------------- municipios
  // La respuesta que muestra arriba la lista en React (src/section-answers.ts).
  const municipiosRespuesta = municipalitiesAnswer(municipios);
  estatica("/municipios", {
    figura: "18 municipios",
    bajada: "Intendente, habitantes, coparticipación y legisladores de cada departamento de Mendoza.",
    ld: [
      breadcrumb([
        ["/", "Inicio"],
        ["/municipios", "Municipios"],
      ]),
      faq(faqPairs([municipiosRespuesta])),
    ],
    html: cuerpo({
      migas: [
        ["/", "Inicio"],
        ["/municipios", "Municipios"],
      ],
      h1: "Los 18 municipios de Mendoza",
      pregunta: municipiosRespuesta.question,
      resumen: `${municipiosRespuesta.answer} Para cada uno: quién es el intendente, cuántos habitantes tiene, cuánta coparticipación recibe y quiénes son sus legisladores.`,
      secciones: [
        {
          titulo: "Municipios",
          items: municipios.map((m) => ({
            texto: `${m.nombre}${m.intendente ? `: intendente ${m.intendente.nombre}` : ""}`,
            href: `/municipios/${m.slug}`,
          })),
        },
      ],
    }),
    lastmod: municipalitiesUpdated,
    prioridad: 0.8,
  });

  for (const m of municipios) {
    const path = `/municipios/${m.slug}`;
    const c = m.coparticipacion;
    // La misma respuesta y las mismas preguntas que la ficha en React (src/municipality-summary.ts).
    const summary = municipalitySummary(m);
    const resumen = summary.intro;
    const migas: Miga[] = [
      ["/", "Inicio"],
      ["/municipios", "Municipios"],
      [path, m.nombre],
    ];
    paginas.push({
      path,
      // «Habitantes» primero: es lo que más se busca de cada municipio («cuántos habitantes tiene San Martín»).
      title: titulo(`${m.nombre}: habitantes, intendente y coparticipación`),
      description: descripcion(resumen),
      og: {
        slug: `municipio-${m.slug}`,
        eyebrow: "MUNICIPIO",
        titulo: `${m.nombre}, Mendoza`,
        figura: `${nf.format(m.poblacion.actual)} hab.`,
        bajada: c
          ? `${pesos(c.perCapita)} de coparticipación por habitante en ${c.anio} (${c.puesto}.º de 18).`
          : "Datos públicos del municipio.",
      },
      ld: [
        {
          "@type": "AdministrativeArea",
          name: `Departamento de ${m.nombre}`,
          containedInPlace: MENDOZA,
          url: url(path),
          additionalProperty: [{ "@type": "PropertyValue", name: "Habitantes estimados", value: m.poblacion.actual }],
        },
        {
          "@type": "GovernmentOrganization",
          name: `Municipalidad de ${m.nombre}`,
          areaServed: { "@type": "AdministrativeArea", name: m.nombre, containedInPlace: MENDOZA },
          ...(m.intendente
            ? {
                employee: {
                  "@type": "Person",
                  name: m.intendente.nombre,
                  jobTitle: "Intendente",
                  url: url(`/funcionarios/${m.intendente.role}/${m.intendente.slug}`),
                },
              }
            : {}),
        },
        breadcrumb(migas),
        faq(faqPairs(summary.questions)),
      ],
      html: cuerpo({
        migas,
        h1: `${m.nombre}, Mendoza: datos públicos del municipio`,
        resumen,
        preguntas: faqPairs(summary.questions),
        datos: [
          ["Habitantes", `${nf.format(m.poblacion.actual)} (Censo 2022: ${nf.format(m.poblacion.censo2022)})`],
          ["Crecimiento 2010–2022", `${nf1.format(m.poblacion.variacion)} %`],
          ...(c ? ([["Coparticipación por habitante", `${pesos(c.perCapita)} (${c.anio})`]] as [string, string][]) : []),
          ...(m.seccion ? ([["Sección electoral", m.seccion]] as [string, string][]) : []),
        ],
        secciones: [
          ...(m.intendente
            ? [
                {
                  titulo: "Intendente",
                  items: [{ texto: m.intendente.nombre, href: `/funcionarios/${m.intendente.role}/${m.intendente.slug}` }],
                },
              ]
            : []),
          ...(m.commerce
            ? [
                {
                  titulo: "Abrir un comercio",
                  items: [
                    ...(m.commerce.procedure
                      ? [
                          {
                            texto: `Abrir un comercio en ${m.nombre}: pasos y costos`,
                            href: `/municipios/${m.slug}/tramites/abrir-un-comercio`,
                          },
                        ]
                      : []),
                    ...(m.commerce.feesYear
                      ? [
                          {
                            texto: `Tasa de comercio ${m.commerce.feesYear} de ${m.nombre}, rubro por rubro`,
                            href: `/municipios/${m.slug}/tasas`,
                          },
                        ]
                      : []),
                  ],
                },
              ]
            : []),
          {
            titulo: `Legisladores provinciales de la ${m.seccion ?? ""} sección`,
            items: m.legisladores.map((l) => ({
              texto: `${l.nombre}, ${l.cargo}${l.bloque ? ` (${l.bloque})` : ""}`,
              href: `/funcionarios/${l.role}/${l.slug}`,
            })),
          },
        ],
        fuente: { nombre: "Ministerio de Hacienda, INDEC y Junta Electoral de Mendoza" },
      }),
      lastmod: municipalitiesUpdated,
      prioridad: 0.8,
    });
  }

  // Budget of each municipality, one page per year (only those whose annexes are already read).
  for (const m of municipios.filter((x) => x.budget)) {
    const budget = await json<MunicipalBudget | null>(`temas/municipios/${m.slug}/presupuesto.json`, null);
    for (const y of budget?.years ?? []) {
      const path = `/municipios/${m.slug}/presupuesto/${y.year}`;
      // El mismo resumen que muestra la página en React (src/municipality-summary.ts), con la comparación entre municipios.
      const resumen = budgetYearSummary(budget!.name, budget!.reference, y);
      const migas: Miga[] = [
        ["/", "Inicio"],
        ["/municipios", "Municipios"],
        [`/municipios/${m.slug}`, m.nombre],
        [path, `Presupuesto ${y.year}`],
      ];
      paginas.push({
        path,
        title: titulo(`Presupuesto ${y.year} de ${m.nombre}: en qué se gasta`),
        description: descripcion(resumen),
        og: {
          slug: `municipio-${m.slug}-presupuesto-${y.year}`,
          eyebrow: "PRESUPUESTO MUNICIPAL",
          titulo: `${m.nombre}, ${y.year}${y.partial ? ` (hasta ${y.cutoff.split(" ")[0]})` : ""}`,
          figura: pesosCorto(y.accrued),
          bajada: `Gastado de ${pesos(y.current)} autorizados.`,
        },
        ld: [
          {
            "@type": "Dataset",
            name: `Ejecución del presupuesto de ${m.nombre}, ${y.year}`,
            description: resumen,
            url: url(path),
            creator: { "@type": "GovernmentOrganization", name: `Municipalidad de ${m.nombre}` },
            publisher,
            temporalCoverage: `${y.year}`,
            spatialCoverage: { "@type": "AdministrativeArea", name: m.nombre, containedInPlace: MENDOZA },
            isBasedOn: y.sources.spending ?? undefined,
          },
          breadcrumb(migas),
          faq([
            [`¿Cuánto gastó la Municipalidad de ${m.nombre} en ${y.year}?`, resumen],
            ...(y.revenue?.top[0]
              ? ([
                  [
                    `¿De dónde sale la plata de ${m.nombre}?`,
                    `Su principal ingreso en ${y.year} fue ${y.revenue.top[0].name.toLowerCase()} (${pesos(y.revenue.top[0].collected)}). En total ingresaron ${pesos(y.revenue.collected)}.`,
                  ],
                ] as [string, string][])
              : []),
          ]),
        ],
        html: cuerpo({
          migas,
          h1: `Presupuesto ${y.year} de la Municipalidad de ${m.nombre}`,
          resumen,
          datos: [
            ["Presupuesto aprobado", pesos(y.voted)],
            ["Autorizado con los cambios del año", pesos(y.current)],
            ["Gastado (devengado)", pesos(y.accrued)],
            ["Pagado", pesos(y.paid)],
            ...(y.debt
              ? ([[y.debt.kind === "short_term" ? "Deudas de corto plazo al cierre" : "Deuda al cierre", pesos(y.debt.balance)]] as [
                  string,
                  string,
                ][])
              : []),
          ],
          secciones: [
            { titulo: "En qué se gasta", items: y.byObject.map((o) => ({ texto: `${o.name}: ${pesos(o.accrued)}` })) },
            ...(y.byArea
              ? [{ titulo: "Por área de gobierno", items: y.byArea.map((a) => ({ texto: `${a.name}: ${pesos(a.accrued)}` })) }]
              : []),
            ...(y.revenue
              ? [{ titulo: "De dónde sale la plata", items: y.revenue.top.map((r) => ({ texto: `${r.name}: ${pesos(r.collected)}` })) }]
              : []),
            {
              titulo: "Otros años",
              items: (budget?.years ?? [])
                .filter((o) => o.year !== y.year)
                .map((o) => ({ texto: `Presupuesto ${o.year}`, href: `/municipios/${m.slug}/presupuesto/${o.year}` })),
            },
          ],
          fuente: {
            nombre: "Anexos de la Ley de Responsabilidad Fiscal publicados por el municipio",
            url: y.sources.spending ?? undefined,
          },
          actualizado: lastFetch("municipios-lrf"),
        }),
        lastmod: lastFetch("municipios-lrf"),
        prioridad: y.partial ? 0.6 : 0.7,
      });
    }
  }

  // ---------------------------------------------------------------- trámites: abrir un comercio
  // The province guide, the procedure of each municipality and the trade fee of those whose tarifaria is read.
  const guide = await json<ProcedureGuide | null>("temas/tramites/abrir-un-comercio.json", null);
  if (guide) {
    const guidePath = "/tramites/abrir-un-comercio";
    const online = guide.municipalities.filter((m) => m.online === "online");
    const withTable = guide.municipalities.filter((m) => m.fee === "table");
    const guideMigas: Miga[] = [
      ["/", "Inicio"],
      [guidePath, "Abrir un comercio"],
    ];
    const guideSummary = `Los pasos para abrir un comercio en Mendoza: CUIT y monotributo en ARCA, Ingresos Brutos en la ATM y la habilitación del municipio. Comparamos ${guide.municipalities.length} municipios: ${online.length} se pueden iniciar en línea y ${withTable.length} publican la tasa por rubro.`;
    const stepTitles = (steps: ProcedureStep[]) => steps.map((s) => s.title).join("; ");
    paginas.push({
      path: guidePath,
      title: titulo("Cómo abrir un comercio en Mendoza: pasos y costos"),
      description: descripcion(guideSummary),
      og: {
        slug: "tramites-abrir-un-comercio",
        eyebrow: "TRÁMITES",
        titulo: "Abrir un comercio en Mendoza",
        figura: `${guide.municipalities.length} municipios`,
        bajada: "Los pasos de Nación, Provincia y municipio, con su fuente oficial y lo que no se publica.",
      },
      ld: [
        {
          "@type": "GovernmentService",
          name: "Abrir un comercio en Mendoza",
          serviceType: "Habilitación de comercio",
          description: guideSummary,
          url: url(guidePath),
          areaServed: MENDOZA,
          provider: [
            { "@type": "GovernmentOrganization", name: "ARCA" },
            { "@type": "GovernmentOrganization", name: "Administración Tributaria Mendoza (ATM)" },
            ...guide.municipalities.map((m) => ({ "@type": "GovernmentOrganization", name: `Municipalidad de ${m.name}` })),
          ],
          publisher,
        },
        breadcrumb(guideMigas),
        faq([
          [
            "¿Qué pasos hay que hacer para abrir un comercio en Mendoza?",
            `Primero, ${stepTitles(guide.national).toLowerCase()} en ARCA y ${stepTitles(guide.province).toLowerCase()} en la ATM. Después, los trámites del municipio donde está el local: uso de suelo, habilitación y, según el municipio, ficha ambiental, libreta sanitaria o permiso de cartel.`,
          ],
          [
            "¿Se puede habilitar un comercio en línea en Mendoza?",
            online.length
              ? `Según sus fichas oficiales, se puede iniciar en línea en ${online.map((m) => m.name).join(", ")}. En el resto la ficha dice que se inicia en persona o no aclara cómo se hace.`
              : "Ninguna de las fichas oficiales que revisamos dice que se pueda iniciar en línea.",
          ],
          [
            "¿Cuánto cuesta habilitar un comercio en Mendoza?",
            `Depende del municipio y del rubro. ${withTable.map((m) => m.name).join(", ")} publican en su ordenanza tarifaria el derecho de comercio de cada rubro; en el resto no encontramos una tabla completa.`,
          ],
        ]),
      ],
      html: cuerpo({
        migas: guideMigas,
        h1: "Abrir un comercio en Mendoza",
        resumen: guideSummary,
        secciones: [
          {
            titulo: "Primero: Nación y Provincia",
            items: [...guide.national, ...guide.province].map((s) => ({ texto: `${s.agency}: ${s.title}. ${s.detail}`, href: s.href })),
          },
          {
            titulo: "Lo que Nación y Provincia no publican",
            items: guide.provinceNotPublished.map((n) => ({
              texto: `${n.agency === "ATM" ? "La ATM" : n.agency} no publica ${n.what.charAt(0).toLowerCase()}${n.what.slice(1)}.`,
            })),
          },
          {
            titulo: "Después: el municipio del local",
            items: guide.municipalities.map((m) => ({
              texto: `${m.name}: ${m.ownSteps} pasos propios`,
              href: `/municipios/${m.slug}/tramites/abrir-un-comercio`,
            })),
          },
          {
            titulo: "Tasa de comercio por rubro",
            items: withTable.map((m) => ({ texto: `${m.name} ${m.feeYear}`, href: `/municipios/${m.slug}/tasas` })),
          },
        ],
        fuente: { nombre: "Fichas oficiales de ARCA, la ATM y cada municipio, y ordenanzas tarifarias del Boletín Oficial" },
        actualizado: guide.verified,
      }),
      lastmod: guide.verified,
      prioridad: 0.8,
    });

    for (const m of municipios.filter((x) => x.commerce)) {
      const overview = guide.municipalities.find((x) => x.slug === m.slug);
      const procedure = m.commerce?.procedure
        ? await json<MunicipalProcedure | null>(`temas/municipios/${m.slug}/tramite-abrir-un-comercio.json`, null)
        : null;
      const muni = { "@type": "GovernmentOrganization", name: `Municipalidad de ${m.nombre}` };
      const area = { "@type": "AdministrativeArea", name: m.nombre, containedInPlace: MENDOZA };
      const base: Miga[] = [
        ["/", "Inicio"],
        ["/municipios", "Municipios"],
        [`/municipios/${m.slug}`, m.nombre],
      ];

      if (procedure && overview) {
        const path = `/municipios/${m.slug}/tramites/abrir-un-comercio`;
        const migas: Miga[] = [...base, [path, "Abrir un comercio"]];
        const fee = procedure.fee;
        const feeText = fee.table
          ? `el derecho de comercio por rubro (${fee.year}) está en su ordenanza tarifaria`
          : fee.examples.length
            ? `publica el derecho de comercio de algunos rubros (${fee.year})`
            : "no publica un monto calculable del derecho de comercio";
        const resumen = `Cómo abrir un comercio en ${m.nombre}: ${procedure.steps.length} pasos propios del municipio (${procedure.steps.map((s) => s.title.toLowerCase()).join(", ")}). ${ONLINE_TEXT[overview.online]} ${feeText.charAt(0).toUpperCase()}${feeText.slice(1)}.`;
        paginas.push({
          path,
          title: titulo(`Abrir un comercio en ${m.nombre}: pasos y costos`),
          description: descripcion(resumen),
          og: {
            slug: `municipio-${m.slug}-abrir-un-comercio`,
            eyebrow: "TRÁMITES",
            titulo: `Abrir un comercio en ${m.nombre}`,
            figura: `${procedure.steps.length} pasos`,
            bajada: "Requisitos, costos y lo que el municipio no publica.",
          },
          ld: [
            {
              "@type": "GovernmentService",
              name: `Abrir un comercio en ${m.nombre}`,
              serviceType: "Habilitación de comercio",
              description: resumen,
              url: url(path),
              provider: muni,
              areaServed: area,
              publisher,
            },
            breadcrumb(migas),
            faq([
              [
                `¿Qué pasos hay que hacer para habilitar un comercio en ${m.nombre}?`,
                `${procedure.steps.map((s) => s.title).join("; ")}. Antes, los de Nación (ARCA) y la Provincia (ATM), que son los mismos en toda Mendoza.`,
              ],
              [
                `¿Se puede habilitar un comercio en línea en ${m.nombre}?`,
                overview.online === "not_published"
                  ? ONLINE_TEXT.not_published
                  : `${ONLINE_TEXT[overview.online]} ${overview.onlineNote}`.trim(),
              ],
              ...(procedure.costs.length
                ? ([
                    [
                      `¿Cuánto cuesta habilitar un comercio en ${m.nombre}?`,
                      procedure.costs.map((c) => `${c.concept}: ${c.detail}`).join(" "),
                    ],
                  ] as [string, string][])
                : []),
              ...(procedure.promotion
                ? ([[`¿Hay beneficios para un comercio nuevo en ${m.nombre}?`, procedure.promotion.detail]] as [string, string][])
                : []),
            ]),
          ],
          html: cuerpo({
            migas,
            h1: `Abrir un comercio en ${m.nombre}`,
            resumen,
            secciones: [
              { titulo: `Pasos en ${m.nombre}`, items: procedure.steps.map((s) => ({ texto: `${s.title}. ${s.detail}`, href: s.href })) },
              { titulo: "Cuánto cuesta", items: procedure.costs.map((c) => ({ texto: `${c.concept}. ${c.detail}`, href: c.href })) },
              ...(procedure.promotion
                ? [{ titulo: "Régimen de promoción", items: [{ texto: procedure.promotion.detail, href: procedure.promotion.href }] }]
                : []),
              {
                titulo: `Lo que ${m.nombre} no publica`,
                items: procedure.notPublished.map((n) => ({
                  texto: `${n.agency} no publica ${n.what.charAt(0).toLowerCase()}${n.what.slice(1)}.`,
                })),
              },
              {
                titulo: "Más",
                items: [
                  { texto: "Abrir un comercio en toda Mendoza: los pasos de Nación y la Provincia", href: guidePath },
                  ...(m.commerce?.feesYear
                    ? [
                        {
                          texto: `Tasa de comercio ${m.commerce.feesYear} de ${m.nombre}, rubro por rubro`,
                          href: `/municipios/${m.slug}/tasas`,
                        },
                      ]
                    : []),
                  { texto: `${m.nombre}: datos públicos del municipio`, href: `/municipios/${m.slug}` },
                ],
              },
            ],
            fuente: { nombre: `Ficha oficial de la Municipalidad de ${m.nombre} y su ordenanza tarifaria` },
            actualizado: procedure.verified,
          }),
          lastmod: procedure.verified,
          prioridad: 0.7,
        });
      }

      const fees = m.commerce?.feesYear ? await json<MunicipalFees | null>(`temas/municipios/${m.slug}/tasas.json`, null) : null;
      if (fees) {
        const path = `/municipios/${m.slug}/tasas`;
        const migas: Miga[] = [...base, [path, `Tasas ${fees.year}`]];
        const sample = fees.highlights.slice(0, 3);
        // La comparación con los otros municipios es la misma que muestra la página en React (src/municipality-summary.ts).
        const comparacion = feesComparison(fees);
        const resumen = `Cuánto cobra ${m.nombre} por el derecho de comercio en ${fees.year}: ${fees.rows.length} rubros de su ordenanza tarifaria ${fees.ordinance.number}.${
          sample.length
            ? ` En ${m.nombre}: ${sample.map((h) => `${h.name.toLowerCase()}, de ${pesos(h.min)} a ${pesos(h.max)}`).join("; ")}.`
            : ""
        } ${periodoTexto(fees.period)}${comparacion ? ` ${comparacion}` : ""}`;
        paginas.push({
          path,
          title: titulo(`Tasa de comercio ${m.nombre} ${fees.year}: monto por rubro`),
          description: descripcion(resumen),
          og: {
            slug: `municipio-${m.slug}-tasas`,
            eyebrow: "TASA DE COMERCIO",
            titulo: `${m.nombre}, ${fees.year}`,
            figura: `${nf.format(fees.rows.length)} rubros`,
            bajada: `Derecho de comercio de la Ordenanza tarifaria ${fees.ordinance.number}.`,
          },
          ld: [
            {
              "@type": "GovernmentService",
              name: `Derecho de comercio de ${m.nombre}`,
              serviceType: "Tasa de inspección y control de comercios",
              description: resumen,
              url: url(path),
              provider: muni,
              areaServed: area,
              isBasedOn: fees.ordinance.href || undefined,
              publisher,
            },
            breadcrumb(migas),
            faq([
              [
                `¿Cuánto es el derecho de comercio en ${m.nombre}?`,
                `${sample.length ? `${sample.map((h) => `${h.name}: de ${pesos(h.min)} a ${pesos(h.max)}`).join("; ")}. ` : ""}Depende del rubro y de la categoría. ${periodoTexto(fees.period)}`,
              ],
              ...(fees.note ? ([[`¿Cómo se define la categoría del comercio en ${m.nombre}?`, fees.note]] as [string, string][]) : []),
              [
                `¿Dónde figura el monto del derecho de comercio de ${m.nombre}?`,
                `En la ordenanza tarifaria ${fees.ordinance.number} de ${fees.year}${fees.ordinance.bulletinDate ? `, publicada en el Boletín Oficial el ${fechaLarga(fees.ordinance.bulletinDate)}` : ""}.`,
              ],
            ]),
          ],
          html: cuerpo({
            migas,
            h1: `Tasa de comercio de ${m.nombre}, ${fees.year}`,
            resumen,
            datos: [
              ["Ordenanza", `Tarifaria ${fees.ordinance.number} (${fees.year})`],
              ["Rubros en la tarifaria", nf.format(fees.rows.length)],
              ["Unidad", fees.unit === "pesos" ? "Pesos" : `${fees.unit}${fees.unitValue ? ` a ${pesos(fees.unitValue)}` : ""}`],
            ],
            secciones: [
              {
                titulo: "Rubros comunes",
                items: fees.highlights.map((h) => ({ texto: `${h.name}: de ${pesos(h.min)} a ${pesos(h.max)}` })),
              },
              {
                titulo: "Más",
                items: [
                  { texto: `Abrir un comercio en ${m.nombre}: pasos y costos`, href: `/municipios/${m.slug}/tramites/abrir-un-comercio` },
                  { texto: "Abrir un comercio en toda Mendoza", href: guidePath },
                  { texto: `${m.nombre}: datos públicos del municipio`, href: `/municipios/${m.slug}` },
                ],
              },
            ],
            fuente: {
              nombre: `Ordenanza tarifaria ${fees.ordinance.number} de ${m.nombre}, Boletín Oficial`,
              url: fees.ordinance.href || undefined,
            },
            actualizado: fees.verified,
          }),
          lastmod: fees.verified,
          prioridad: 0.7,
        });
      }
    }
  }

  // ---------------------------------------------------------------- proveedores y organismos
  // Responde primero a quién le compra más el Estado, con su fecha de corte (src/suppliers-summary.ts).
  const suppliers = suppliersSummary(proveedores);
  estatica("/proveedores", {
    figura: `${proveedores.length} empresas`,
    bajada: "Las empresas que más contratos ganaron con el Estado de Mendoza, con cada adjudicación.",
    ld: [
      breadcrumb([
        ["/", "Inicio"],
        ["/proveedores", "Proveedores del Estado"],
      ]),
      faq(faqPairs(suppliers.questions)),
    ],
    html: cuerpo({
      migas: [
        ["/", "Inicio"],
        ["/proveedores", "Proveedores del Estado"],
      ],
      h1: "Proveedores del Estado de Mendoza",
      resumen: suppliers.intro,
      preguntas: faqPairs(suppliers.questions),
      secciones: [
        {
          titulo: "Empresas con más adjudicaciones",
          items: proveedores.map((p) => ({
            texto: `${p.nombre}: ${pesos(p.total)} en ${p.procesos} procesos`,
            href: `/proveedores/${p.slug}`,
          })),
        },
      ],
      fuente: { nombre: "COMPR.AR Mendoza (contrataciones abiertas)", url: fuente("compras-ocds")?.url },
    }),
    lastmod: lastFetch("compras-ocds"),
    prioridad: 0.8,
  });

  // Cada nombre con el que COMPR.AR escribe a un organismo con ficha, para enlazarlo desde los proveedores.
  const agencySlug = new Map(organismos.flatMap((o) => (o.buyers ?? [o.buyer]).map((b) => [b, o.slug] as const)));
  for (const p of proveedores) {
    const path = `/proveedores/${p.slug}`;
    // Los cruces de COMPR.AR de la ficha completa (a quién le vende, años, puesto, contratación directa).
    const ficha = await json<ProveedorDetalle | null>(`temas/compras/proveedores/${p.cuit}.json`, null);
    const buyers = ficha ? supplierBuyers(ficha) : [];
    const perfil = ficha ? supplierProfile(supplierName(p.nombre), ficha, buyers) : [];
    const anios = p.primera && p.ultima ? ` entre ${p.primera.slice(0, 4)} y ${p.ultima.slice(0, 4)}` : "";
    // El mismo resumen que muestra la ficha debajo del nombre (src/summaries.ts).
    const resumen = supplierSummary({
      name: p.nombre,
      total: p.total,
      processes: p.procesos,
      first: p.primera,
      last: p.ultima,
      companyType: p.tipoSocietario,
      place: p.localidad,
      activity: p.actividad,
    });
    const migas: Miga[] = [
      ["/", "Inicio"],
      ["/proveedores", "Proveedores"],
      [path, p.nombre],
    ];
    paginas.push({
      path,
      title: titulo(`${supplierName(p.nombre)}: contratos con Mendoza`, supplierName(p.nombre)),
      description: descripcion(`${resumen} Quién le compra y cada adjudicación, con su fuente oficial.`),
      og: {
        slug: `proveedor-${p.cuit}`,
        eyebrow: "PROVEEDOR DEL ESTADO",
        titulo: p.nombre,
        figura: pesosCorto(p.total),
        bajada: `Adjudicado en ${p.procesos} procesos${anios}.`,
      },
      ld: [
        {
          "@type": "Organization",
          name: p.nombre,
          legalName: p.nombre,
          taxID: p.cuit,
          url: url(path),
          ...(p.localidad ? { address: { "@type": "PostalAddress", addressLocality: p.localidad, addressCountry: "AR" } } : {}),
          ...(p.actividad ? { description: p.actividad } : {}),
        },
        breadcrumb(migas),
        faq([[`¿Cuánto le vendió ${p.nombre} al Estado de Mendoza?`, resumen]]),
      ],
      html: cuerpo({
        migas,
        h1: `${supplierName(p.nombre)}: contratos con el Estado de Mendoza`,
        resumen: [resumen, ...perfil].join(" "),
        secciones: [
          {
            titulo: "Organismos que le compran",
            items: (ficha?.organismos ?? []).map((o) => {
              const slug = agencySlug.get(o.nombre);
              return {
                texto: `${limpiarOrganismo(o.nombre)}: ${pesos(o.monto)} en ${nf.format(o.procesos)} ${o.procesos === 1 ? "proceso" : "procesos"}`,
                ...(slug ? { href: `/organismos/${slug}` } : {}),
              };
            }),
          },
        ],
        datos: [
          ["CUIT", p.cuit],
          ["Total adjudicado", pesos(p.total)],
          ["Procesos ganados", nf.format(p.procesos)],
          ...(p.tipoSocietario ? ([["Tipo de sociedad", p.tipoSocietario]] as [string, string][]) : []),
          ...(p.localidad ? ([["Domicilio", p.localidad]] as [string, string][]) : []),
        ],
        fuente: { nombre: "COMPR.AR Mendoza y Registro Nacional de Sociedades", url: fuente("compras-ocds")?.url },
      }),
      lastmod: p.ultima ?? lastFetch("compras-ocds"),
      prioridad: 0.6,
      // Con pocos procesos, la ficha es un nombre y dos cifras: existe y se enlaza, pero no se ofrece a los buscadores.
      indexar: p.procesos >= SUPPLIER_INDEX_MIN_PROCESSES,
    });
  }

  estatica("/organismos", {
    figura: `${organismos.length} organismos`,
    bajada: "Qué compra cada organismo del Estado de Mendoza, a quién y cómo.",
    ld: [
      breadcrumb([
        ["/", "Inicio"],
        ["/organismos", "Organismos que compran"],
      ]),
    ],
    html: cuerpo({
      migas: [
        ["/", "Inicio"],
        ["/organismos", "Organismos que compran"],
      ],
      h1: "Organismos del Estado de Mendoza que compran",
      resumen:
        "Hospitales, ministerios y reparticiones del Estado de Mendoza: cuánto compran, a qué proveedores y qué parte por contratación directa.",
      secciones: [
        {
          titulo: "Organismos",
          items: organismos.map((o) => ({
            texto: `${o.nombre}: ${pesos(o.total)} en ${o.procesos} procesos`,
            href: `/organismos/${o.slug}`,
          })),
        },
      ],
      fuente: { nombre: "COMPR.AR Mendoza (contrataciones abiertas)", url: fuente("compras-ocds")?.url },
    }),
    lastmod: lastFetch("compras-ocds"),
    prioridad: 0.7,
  });

  for (const o of organismos) {
    const path = `/organismos/${o.slug}`;
    const ficha = await json<OrganismoDetalle | null>(`temas/compras/organismos/${o.slug}.json`, null);
    const perfil = ficha ? agencyProfile(o.nombre, ficha, agencySuppliers(ficha)) : [];
    // El mismo resumen que muestra la ficha debajo del nombre (src/summaries.ts).
    const resumen = agencySummary({
      name: o.nombre,
      total: o.total,
      processes: o.procesos,
      pctDirect: o.pctDirecta,
      pctOneOffer: o.pctUnaOferta,
      mainSupplier: o.proveedorPrincipal,
    });
    const migas: Miga[] = [
      ["/", "Inicio"],
      ["/organismos", "Organismos"],
      [path, o.nombre],
    ];
    paginas.push({
      path,
      title: titulo(`Compras de ${o.nombre}`),
      description: descripcion(resumen),
      og: {
        slug: `organismo-${o.slug}`,
        eyebrow: "ORGANISMO QUE COMPRA",
        titulo: o.nombre,
        figura: pesosCorto(o.total),
        bajada: `${o.procesos} procesos · ${Math.round(o.pctDirecta)} % por contratación directa.`,
      },
      ld: [
        { "@type": "GovernmentOrganization", name: o.nombre, url: url(path), areaServed: MENDOZA, description: resumen },
        breadcrumb(migas),
      ],
      html: cuerpo({
        migas,
        h1: `Compras de ${o.nombre}`,
        resumen: [resumen, ...perfil].join(" "),
        secciones: [
          {
            titulo: "Principales proveedores",
            items: (ficha?.proveedores ?? []).map((s) => ({
              texto: `${s.nombre}: ${pesos(s.monto)} en ${nf.format(s.procesos)} ${s.procesos === 1 ? "proceso" : "procesos"}`,
              ...(s.slug ? { href: `/proveedores/${s.slug}` } : {}),
            })),
          },
        ],
        datos: [
          ["Total adjudicado", pesos(o.total)],
          ["Procesos", nf.format(o.procesos)],
          ["Contratación directa", `${nf1.format(o.pctDirecta)} %`],
          ["Una sola oferta", `${nf1.format(o.pctUnaOferta)} %`],
        ],
        fuente: { nombre: "COMPR.AR Mendoza (contrataciones abiertas)", url: fuente("compras-ocds")?.url },
      }),
      lastmod: lastFetch("compras-ocds"),
      prioridad: 0.5,
    });
  }

  // ---------------------------------------------------------------- leyes
  estatica("/leyes", {
    figura: `${leyes.length} leyes`,
    bajada: "Qué dice cada ley provincial, explicado en pocas palabras y con el documento oficial.",
    ld: [
      breadcrumb([
        ["/", "Inicio"],
        ["/leyes", "Leyes"],
      ]),
    ],
    html: cuerpo({
      migas: [
        ["/", "Inicio"],
        ["/leyes", "Leyes"],
      ],
      h1: "Leyes de la provincia de Mendoza",
      resumen:
        "Leyes provinciales de Mendoza publicadas en el Boletín Oficial: qué dice cada una explicado en lenguaje simple, su número, fecha y el enlace al texto oficial.",
      secciones: [{ titulo: "Leyes", items: leyes.map((l) => ({ texto: `Ley ${l.numero}: ${l.titulo}`, href: `/leyes/${l.numero}` })) }],
      fuente: { nombre: "Boletín Oficial de la Provincia de Mendoza", url: fuente("boletin-oficial")?.url },
    }),
    lastmod: leyes[0]?.publicada ?? lastFetch("boletin-oficial"),
    prioridad: 0.8,
  });

  for (const l of leyes) {
    const path = `/leyes/${l.numero}`;
    const numero = `Ley ${nf.format(Number(l.numero))}`;
    const d = await json<LeyDetalle | null>(`temas/leyes/${l.numero}.json`, null);
    const sancion = l.fecha ? ` (${fechaLarga(l.fecha)})` : "";
    const resumen = d?.resumen
      ? `${numero} de Mendoza${sancion}: ${d.resumen.texto}`
      : `La ${numero} de la provincia de Mendoza${sancion}: ${l.titulo.replace(/…$/, "")}.`;
    const migas: Miga[] = [
      ["/", "Inicio"],
      ["/leyes", "Leyes"],
      [path, numero],
    ];
    const articulos = (d?.bloques ?? []).flatMap((b) =>
      b.tipo === "articulo"
        ? [{ texto: `Artículo ${b.numero}${b.titulo ? ` (${b.titulo})` : ""}: ${recortar(b.parrafos.join(" "), 600)}` }]
        : [],
    );
    paginas.push({
      path,
      title: titulo(`${numero} de Mendoza: ${l.titulo}`, `${numero}: ${l.titulo}`),
      description: descripcion(resumen),
      og: {
        slug: `ley-${l.numero}`,
        eyebrow: `LEY ${nf.format(Number(l.numero))} DE MENDOZA`,
        titulo: l.titulo,
        figura: numero,
        bajada: recortar(d?.resumen?.texto ?? l.titulo, 120),
      },
      ld: [
        {
          "@type": "Legislation",
          name: `${numero} de la Provincia de Mendoza: ${l.titulo}`,
          alternateName: numero,
          legislationIdentifier: numero,
          legislationType: "Ley",
          legislationJurisdiction: "Provincia de Mendoza, Argentina",
          ...(l.fecha ? { legislationDate: l.fecha } : {}),
          ...(l.publicada ? { datePublished: l.publicada } : {}),
          abstract: d?.resumen?.texto ?? l.titulo,
          ...(l.tema ? { keywords: l.tema } : {}),
          inLanguage: "es-AR",
          url: url(path),
          ...(l.urlPdf ? { encoding: { "@type": "MediaObject", contentUrl: l.urlPdf, encodingFormat: "application/pdf" } } : {}),
          legislationPassedBy: { "@type": "GovernmentOrganization", name: "Legislatura de la Provincia de Mendoza" },
        },
        breadcrumb(migas),
        ...(d?.resumen ? [faq([[`¿Qué dice la ${numero} de Mendoza?`, `${d.resumen.texto} ${d.resumen.puntos.join(" ")}`]])] : []),
      ],
      html: cuerpo({
        migas,
        h1: `${numero} de Mendoza: ${l.titulo}`,
        resumen,
        datos: [
          ["Número", numero],
          ...(l.tema ? ([["Tema", l.tema]] as [string, string][]) : []),
          ...(l.fecha ? ([["Sancionada", fechaLarga(l.fecha)]] as [string, string][]) : []),
          ...(l.publicada
            ? ([["Publicada en el Boletín Oficial", `${fechaLarga(l.publicada)}${l.boletin ? ` (N.º ${l.boletin})` : ""}`]] as [
                string,
                string,
              ][])
            : []),
        ],
        secciones: [
          ...(d?.resumen?.puntos.length ? [{ titulo: "En pocas palabras", items: d.resumen.puntos.map((texto) => ({ texto })) }] : []),
          { titulo: "Texto de la ley", items: articulos },
          // Enlaces internos (docs/planes/recuperar-busquedas.md, etapa 5): con la búsqueda real como texto.
          {
            titulo: "Dónde se publicó",
            items: [{ texto: "Todas las normas del Boletín Oficial de Mendoza", href: "/datos/boletin-oficial" }],
          },
        ],
        fuente: { nombre: "Boletín Oficial de la Provincia de Mendoza", url: l.urlPdf ?? fuente("boletin-oficial")?.url },
      }),
      lastmod: l.publicada ?? lastFetch("boletin-oficial"),
      prioridad: 0.6,
    });
  }

  // ---------------------------------------------------------------- datos
  for (const s of index.sources) {
    const m = datosMeta(s);
    const path = `/datos/${s.id}`;
    const tablas = index.datasets.filter((d) => d.source === s.id);
    // La pregunta con la que se busca la fuente, visible como <h2> y en el FAQPage (src/section-answers.ts).
    const respuesta = dataAnswer(s, tablas);
    paginas.push({
      path,
      title: m.title,
      description: m.description,
      og: {
        slug: m.ogSlug,
        eyebrow: m.eyebrow,
        titulo: m.ogTitle,
        figura: `${nf.format(tablas.reduce((a, d) => a + d.rowCount, 0))} filas`,
        bajada: s.descripcion,
      },
      ld: [
        {
          "@type": "Dataset",
          name: s.nombre,
          description: s.descripcion,
          url: url(path),
          creator: { "@type": "Organization", name: s.organismo },
          license: "https://creativecommons.org/licenses/by/4.0/",
          isAccessibleForFree: true,
          inLanguage: "es-AR",
          spatialCoverage: { "@type": "Place", name: "Mendoza, Argentina" },
          isBasedOn: s.url,
          dateModified: s.raw.lastFetch ?? index.generatedAt,
          publisher,
          distribution: tablas.map((d) => ({
            "@type": "DataDownload",
            encodingFormat: "text/csv",
            contentUrl: `${SITE_URL}/data/${d.source}/${d.file}`,
          })),
        },
        breadcrumb([
          ["/", "Inicio"],
          ["/fuentes", "Fuentes"],
          [path, s.nombre],
        ]),
        faq(faqPairs([respuesta])),
      ],
      html: cuerpo({
        migas: [
          ["/", "Inicio"],
          ["/fuentes", "Fuentes"],
          [path, s.nombre],
        ],
        h1: s.nombre,
        pregunta: respuesta.question,
        resumen: `${respuesta.answer} ${s.descripcion}`,
        secciones: [
          {
            titulo: "Tablas para descargar",
            items: tablas.map((d) => ({
              texto: `${d.dict?.titulo ?? d.file} (${nf.format(d.rowCount)} filas)`,
              href: `/data/${d.source}/${d.file}`,
            })),
          },
        ],
        fuente: { nombre: s.organismo, url: s.url },
        actualizado: s.raw.lastFetch ?? undefined,
      }),
      lastmod: (s.raw.lastFetch ?? index.generatedAt).slice(0, 10),
      prioridad: 0.4,
      // /poblacion responde «población de Mendoza»; la ficha de la fuente competía con ella por la misma búsqueda.
      indexar: s.id !== "poblacion",
      // Redirige a /poblacion con un 301 (public/_redirects); mientras exista el HTML, la canónica es esa.
      ...(s.id === "poblacion" ? { canonical: "/poblacion" } : {}),
    });
  }

  // Fichas finas sin señal: siguen existiendo, pero fuera del índice (lista y criterio en src/noindex.ts).
  for (const p of paginas) if (NOINDEX.has(p.path)) p.indexar = false;

  // Ninguna página puede enlazar a una ficha de organismo fusionada (#201): esas rutas redirigen con un 301.
  const fusionadas = /href="\/organismos\/(?:[^"]*-2|[^"]*pcial[^"]*|direcc-[^"]*)"/;
  const conEnlaceViejo = paginas.filter((p) => fusionadas.test(p.html)).map((p) => p.path);
  if (conEnlaceViejo.length)
    throw new Error(`Enlaces a organismos fusionados (usar el slug canónico): ${conEnlaceViejo.slice(0, 5).join(", ")}`);

  return paginas;
}

/** Igual que slug() de src/slug.ts, para los links desde los temas. */
function slugMunicipio(nombre: string) {
  return nombre
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
