import { useEffect } from "react";

import { loadIndex } from "./lib.ts";
import type { DataIndex, SourceMeta } from "./types.ts";

/** Dominio público del sitio. Se cambia con VITE_SITE_URL (o acá) sin tocar nada más. */
export const SITE_URL: string = (import.meta.env?.VITE_SITE_URL ?? "https://mendoza-transparente.com").replace(/\/+$/, "");

export const SITE_NAME = "Mendoza Transparente";
export const TITLE_SUFFIX = ` · ${SITE_NAME}`;
export const OG_SIZE = { width: 1200, height: 630 } as const;

export interface PageMeta {
  /** Título de la pestaña y de la vista previa (máx. 60 caracteres). */
  title: string;
  /** Descripción para buscadores y redes (140-160 caracteres). */
  description: string;
  /** Slug de la imagen: /og/<slug>.webp */
  ogSlug: string;
  /** Título corto que va grande en la imagen. */
  ogTitle: string;
  /** Rótulo chico arriba del título en la imagen. */
  eyebrow: string;
  /** false mientras la ruta no exista en la app: no se genera HTML ni entra al sitemap. */
  activa: boolean;
}

export const PAGES: Record<string, PageMeta> = {
  "/": {
    title: "Mendoza Transparente: datos públicos de Mendoza",
    description:
      "Transparencia Mendoza: los datos públicos de la provincia ordenados y explicados. Deuda, coparticipación, empleo público, población y compras del Estado.",
    ogSlug: "home",
    ogTitle: "Datos públicos de Mendoza",
    eyebrow: "TRANSPARENCIA",
    activa: true,
  },
  "/deuda": {
    title: `Deuda pública de Mendoza${TITLE_SUFFIX}`,
    description:
      "Deuda pública de Mendoza: cuánto debe la provincia, a quién y en qué moneda. Evolución por gobierno, deuda por habitante y detalle de cada bono y préstamo.",
    ogSlug: "deuda",
    ogTitle: "Deuda pública de Mendoza",
    eyebrow: "DEUDA",
    activa: true,
  },
  "/coparticipacion": {
    title: `Coparticipación municipios Mendoza${TITLE_SUFFIX}`,
    description:
      "Coparticipación a municipios de Mendoza: cuánta plata recibe cada departamento, en pesos de hoy y por habitante, año por año y comparada entre sí.",
    ogSlug: "coparticipacion",
    ogTitle: "Coparticipación a municipios",
    eyebrow: "COPARTICIPACIÓN",
    activa: true,
  },
  "/recaudacion": {
    title: `Recaudación de impuestos en Mendoza${TITLE_SUFFIX}`,
    description:
      "Recaudación de Mendoza: cuánto cobra la ATM por Ingresos Brutos, Sellos, Automotor e Inmobiliario este año, en pesos de hoy y contra el año anterior.",
    ogSlug: "recaudacion",
    ogTitle: "Recaudación de Mendoza",
    eyebrow: "RECAUDACIÓN",
    activa: true,
  },
  "/universidades": {
    title: `Universidades nacionales en Mendoza${TITLE_SUFFIX}`,
    description:
      "Universidades nacionales en Mendoza: cuánta plata les transfiere Nación a la UNCuyo y a la UTN, y qué datos faltan para saber cuánto queda en la provincia.",
    ogSlug: "universidades",
    ogTitle: "Universidades en Mendoza",
    eyebrow: "UNIVERSIDADES",
    activa: true,
  },
  "/universidades/uncuyo": {
    title: `UNCuyo: presupuesto y estudiantes${TITLE_SUFFIX}`,
    description:
      "Presupuesto de la UNCuyo: cuánto le transfiere Nación este año, en qué se usa, cómo cambió descontada la inflación, y sus estudiantes, egresados y docentes.",
    ogSlug: "uncuyo",
    ogTitle: "Universidad Nacional de Cuyo",
    eyebrow: "UNIVERSIDADES",
    activa: true,
  },
  "/empleo-publico": {
    title: `Empleo público en Mendoza${TITLE_SUFFIX}`,
    description:
      "Empleo público en Mendoza: cuántos trabajadores tiene el Estado provincial, cuántos cada mil habitantes y cómo se compara con las otras provincias del país.",
    ogSlug: "empleo-publico",
    ogTitle: "Empleo público en Mendoza",
    eyebrow: "EMPLEO PÚBLICO",
    activa: true,
  },
  "/poblacion": {
    title: `Población de Mendoza por departamento${TITLE_SUFFIX}`,
    description:
      "Población de Mendoza por departamento: habitantes actuales, censos 2010 y 2022, cuánto creció cada uno y hacia dónde se mueve la provincia. Mapa y datos.",
    ogSlug: "poblacion",
    ogTitle: "Población de Mendoza",
    eyebrow: "POBLACIÓN",
    activa: true,
  },
  "/fuentes": {
    title: "Fuentes y metodología de los datos públicos de Mendoza",
    description:
      "Todas las fuentes oficiales que usamos, cómo se descarga, guarda y ordena cada archivo, cada cuánto se actualiza y cómo descargarlo en CSV.",
    ogSlug: "fuentes",
    ogTitle: "Fuentes de datos públicos",
    eyebrow: "FUENTES",
    activa: true,
  },
  "/no-publicado": {
    title: "Lo que el Estado de Mendoza no publica",
    description:
      "Transparencia en Mendoza: los datos públicos que el Gobierno no publica, quién debería hacerlo y cómo pedirlos vos con la Ley 9070 de acceso a la información.",
    ogSlug: "no-publicado",
    ogTitle: "Lo que el Estado no publica",
    eyebrow: "ACCESO A LA INFORMACIÓN",
    activa: true,
  },
  "/pedir": {
    title: `Pedí información pública: nota en PDF${TITLE_SUFFIX}`,
    description:
      "Armá gratis una nota de pedido de acceso a la información pública (Ley 9070) para tu municipio o un organismo de Mendoza y descargala en PDF.",
    ogSlug: "pedir",
    ogTitle: "Pedí información pública",
    eyebrow: "ACCESO A LA INFORMACIÓN",
    activa: true,
  },
  "/cartel": {
    title: "Hacé un cartel con datos de tu municipio",
    description:
      "Qué publica tu municipio, cuánta plata recibe, en qué gasta y cuántos empleados tiene: armá un cartel para imprimir o compartir en redes.",
    ogSlug: "cartel",
    ogTitle: "Hacé un cartel",
    eyebrow: "CARTELES",
    activa: true,
  },
  "/funcionarios": {
    title: `Funcionarios públicos de Mendoza${TITLE_SUFFIX}`,
    description:
      "Funcionarios públicos de Mendoza: gobernador, ministros, legisladores provinciales y nacionales e intendentes, con su partido o bloque, mandato y sueldo.",
    ogSlug: "funcionarios",
    ogTitle: "¿Quiénes nos representan?",
    eyebrow: "FUNCIONARIOS",
    activa: true,
  },
  "/partidos": {
    title: `Partidos políticos de Mendoza${TITLE_SUFFIX}`,
    description:
      "Partidos, frentes y bloques de Mendoza: quiénes ocupan un cargo hoy con cada uno y cuántas bancas e intendencias ganó cada partido desde 2015.",
    ogSlug: "partidos",
    ogTitle: "Partidos, frentes y bloques",
    eyebrow: "PARTIDOS",
    activa: true,
  },
  "/senales": {
    title: `Gasto público en Mendoza: señales${TITLE_SUFFIX}`,
    description:
      "Gasto público en Mendoza bajo la lupa: contrataciones directas, compras con una sola oferta, empresas nuevas y proveedores dominantes, con cada caso.",
    ogSlug: "senales",
    ogTitle: "Para mirar de cerca",
    eyebrow: "SEÑALES",
    activa: true,
  },
  "/municipios": {
    title: "Municipios de Mendoza: datos de los 18",
    description:
      "Los 18 municipios de Mendoza: quién es el intendente, cuántos habitantes tiene cada departamento, cuánta coparticipación recibe y quiénes son sus legisladores.",
    ogSlug: "municipios",
    ogTitle: "Los 18 municipios de Mendoza",
    eyebrow: "MUNICIPIOS",
    activa: true,
  },
  "/acerca-de": {
    title: "Acerca de Mendoza Transparente: quién lo hace y por qué",
    description:
      "Quién hace Mendoza Transparente, por qué es independiente y apartidario, cómo se sostiene sin financiamiento y cómo avisar un error o sumarse.",
    ogSlug: "acerca-de",
    ogTitle: "Acerca de Mendoza Transparente",
    eyebrow: "ACERCA DE",
    activa: true,
  },
  "/como-leer": {
    title: "Cómo usar Mendoza Transparente: guía y glosario",
    description:
      "Para qué sirve Mendoza Transparente, cómo empezar a leer los datos públicos de Mendoza y qué significan coparticipación, valor fiscal o contratación directa.",
    ogSlug: "como-leer",
    ogTitle: "Cómo leer los datos públicos",
    eyebrow: "GUÍA",
    activa: true,
  },
  "/novedades": {
    title: `Novedades: lo nuevo de cada semana${TITLE_SUFFIX}`,
    description:
      "Qué sumamos cada semana a Mendoza Transparente: datos nuevos, páginas nuevas y lo que mejoramos a partir de lo que nos piden, contado en pocas líneas.",
    ogSlug: "novedades",
    ogTitle: "Lo nuevo de cada semana",
    eyebrow: "NOVEDADES",
    activa: true,
  },
  "/participar": {
    title: "Participá: registrá tu pedido de información",
    description:
      "Registrá el número de trámite de tu pedido de acceso a la información en Mendoza, contanos qué te respondieron, reportá un error o sugerí un dato.",
    ogSlug: "participar",
    ogTitle: "Pedí, registrá y contanos",
    eyebrow: "PARTICIPÁ",
    activa: true,
  },
  "/gobierno": {
    title: "Cómo está organizado el Gobierno de Mendoza",
    description:
      "Gobierno de Mendoza por dentro: cada ministerio y organismo, quién lo conduce, cuántos cargos tiene, cuánto cuesta su personal, qué hace y qué compra.",
    ogSlug: "gobierno",
    ogTitle: "Gobierno de Mendoza por dentro",
    eyebrow: "GOBIERNO",
    activa: true,
  },
  "/leyes": {
    title: `Leyes de Mendoza con texto completo${TITLE_SUFFIX}`,
    description:
      "Leyes de la provincia de Mendoza explicadas en lenguaje simple: qué dice cada una, cuándo se sancionó y el enlace al texto oficial del Boletín Oficial.",
    ogSlug: "leyes",
    ogTitle: "Leyes de Mendoza",
    eyebrow: "LEYES",
    activa: true,
  },
  "/proveedores": {
    title: `Proveedores del Estado de Mendoza${TITLE_SUFFIX}`,
    description:
      "Proveedores del Estado de Mendoza: las empresas que más contratos ganaron con la provincia, cuánto facturaron, en cuántos procesos y qué organismos les compran.",
    ogSlug: "proveedores",
    ogTitle: "Proveedores del Estado",
    eyebrow: "PROVEEDORES",
    activa: true,
  },
  "/organismos": {
    title: `Qué compra cada organismo de Mendoza${TITLE_SUFFIX}`,
    description:
      "Compras de cada organismo del Estado de Mendoza: hospitales, ministerios y reparticiones, cuánto gastan, a qué proveedores y qué parte por contratación directa.",
    ogSlug: "organismos",
    ogTitle: "Organismos que compran",
    eyebrow: "ORGANISMOS",
    activa: true,
  },
  // Rutas por venir: activar cuando existan en la app.
  "/compras": {
    title: `Compras del Estado de Mendoza${TITLE_SUFFIX}`,
    description:
      "Compras del Estado de Mendoza: qué contrata el Gobierno, a qué proveedores y por cuánta plata. Licitaciones, adjudicaciones y el perfil de cada proveedor.",
    ogSlug: "compras",
    ogTitle: "Compras del Estado de Mendoza",
    eyebrow: "COMPRAS",
    activa: false,
  },
  "/boletin": {
    title: `Boletín Oficial de Mendoza, buscable${TITLE_SUFFIX}`,
    description:
      "Boletín Oficial de Mendoza con texto completo: buscá leyes, decretos y resoluciones por palabra, organismo o fecha, sin abrir un PDF por cada norma.",
    ogSlug: "boletin",
    ogTitle: "Boletín Oficial de Mendoza",
    eyebrow: "BOLETÍN OFICIAL",
    activa: false,
  },
};

/** Palabras que no pueden cerrar un título cortado («…terreno en», «…obras de»). */
const COLGANTES = /\s+(?:a|al|como|con|de|del|desde|e|el|en|entre|hasta|la|las|lo|los|más|o|para|por|que|se|sin|sobre|su|sus|un|una|y)$/i;
/**
 * Corta a `max` caracteres en el último separador («,», «:», «;» o espacio), sin «…» y sin dejar colgando una
 * preposición o un artículo. Un título con «…» se lee como generado en serie; uno que cierra en una palabra con
 * sentido, no.
 */
export function tituloSinElipsis(texto: string, max: number): string {
  let t = texto.replace(/\s+/g, " ").trim();
  if (t.length > max) {
    const corte = t.slice(0, max + 1);
    const i = Math.max(corte.lastIndexOf(" "), corte.lastIndexOf(","), corte.lastIndexOf(":"), corte.lastIndexOf(";"));
    t = i > 0 ? corte.slice(0, i) : t.slice(0, max);
  }
  for (let previo = ""; previo !== t; ) {
    previo = t;
    t = t.replace(/[\s,.;:(–-]+$/, "").replace(COLGANTES, "");
  }
  return t;
}
/**
 * Descripción para buscadores sin «…»: suma oraciones enteras mientras entren en `max`. Cada parte es una oración o una
 * lista de alternativas, de la más larga a la más corta: entra la primera que cabe, o ninguna. Si ni la primera oración
 * entra, se corta en una palabra con sentido y se cierra con punto. Una descripción cortada con «…» se lee como
 * generada en serie y Google la reemplaza por otro texto de la página.
 */
export function descripcionSinElipsis(parts: (string | string[])[], max = 160): string {
  let out = "";
  const fits = (o: string) => (out ? out.length + 1 : 0) + o.length <= max;
  const add = (o: string) => {
    out = out ? `${out} ${o}` : o;
  };
  for (const part of parts) {
    if (typeof part !== "string") {
      const fit = part.map((o) => o.replace(/\s+/g, " ").trim()).find((o) => o && fits(o));
      if (fit) add(fit);
      continue;
    }
    // Las oraciones de un texto entran en orden y sin saltear ninguna: saltear una deja la siguiente sin contexto.
    for (const sentence of part
      .replace(/\s+/g, " ")
      .trim()
      .split(/(?<=[.?!])\s+(?=[¿A-ZÁÉÍÓÚÑ0-9])/)) {
      if (fits(sentence)) add(sentence);
      else {
        if (!out) add(`${clauseCut(sentence, max - 1)}.`);
        break;
      }
    }
  }
  return out;
}

/**
 * Corta antes de una enumeración («: …») si deja al menos el 60 % del largo, así no queda una lista a medias; si
 * no, en la última coma que deje 3/4; y si no hay, en una palabra con sentido.
 */
function clauseCut(text: string, max: number): string {
  const head = text.slice(0, max + 1);
  const list = head.lastIndexOf(": ");
  if (list >= max * 0.6) return tituloSinElipsis(head.slice(0, list), max);
  const comma = head.lastIndexOf(", ");
  return comma >= max * 0.75 ? tituloSinElipsis(head.slice(0, comma), max) : tituloSinElipsis(text, max);
}

/** Títulos de /datos/<fuente> escritos como lo que la gente busca, para las fuentes que ya reciben esas búsquedas. */
const DATA_TITLES: Record<string, string> = {
  "boletin-oficial": "Boletín Oficial de Mendoza: leyes, decretos y resoluciones",
  legislatura: "Legislatura de Mendoza: diputados, senadores y viáticos",
};

/**
 * Título de la ficha de una fuente. Antes se cortaba el nombre para que entrara la marca («Boletín Oficial de Mendoza
 * (índice…»): ahora, si no entra, se saca la aclaración entre paréntesis, y la marca va solo si sobra lugar.
 */
function dataTitle(name: string): string {
  const short = name.length > 60 ? name.replace(/\s*\(.*$/, "") : name;
  const base = tituloSinElipsis(short, 60);
  return base.length + TITLE_SUFFIX.length <= 60 ? base + TITLE_SUFFIX : base;
}

/** Metadatos de /datos/<fuente> a partir de la fuente de index.json. */
export function datosMeta(fuente: Pick<SourceMeta, "id" | "nombre" | "descripcion" | "organismo">): PageMeta {
  return {
    title: DATA_TITLES[fuente.id] ?? dataTitle(fuente.nombre),
    description: descripcionSinElipsis([
      fuente.descripcion,
      [
        `Datos abiertos de ${fuente.organismo} para descargar en CSV, con diccionario y fuente original.`,
        `Datos abiertos de ${fuente.organismo}, en CSV.`,
        "Para descargar en CSV, con diccionario y fuente original.",
        "Para descargar en CSV.",
      ],
      ["Mendoza Transparente."],
    ]),
    ogSlug: `datos-${fuente.id}`,
    ogTitle: fuente.nombre,
    eyebrow: "DATOS",
    activa: true,
  };
}

export function normalizePath(pathname: string): string {
  const p = pathname.split(/[?#]/)[0] ?? "/";
  return p.length > 1 ? p.replace(/\/+$/, "") : "/";
}

export function canonicalUrl(pathname: string): string {
  const p = normalizePath(pathname);
  return p === "/" ? `${SITE_URL}/` : `${SITE_URL}${p}`;
}

export function ogImageUrl(slug: string): string {
  return `${SITE_URL}/og/${slug}.webp`;
}

/** Resuelve los metadatos de una ruta; para /datos/<fuente> necesita el índice. */
export function metaFor(pathname: string, index?: DataIndex | null): PageMeta | null {
  const p = normalizePath(pathname);
  const estatica = PAGES[p];
  if (estatica) return estatica;
  const m = /^\/datos\/([^/]+)$/.exec(p);
  if (!m) return null;
  const fuente = index?.sources.find((s) => s.id === decodeURIComponent(m[1]!));
  return fuente ? datosMeta(fuente) : null;
}

function setTag(selector: string, create: () => HTMLElement, attr: string, value: string) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

const meta = (key: "name" | "property", name: string, content: string) =>
  setTag(
    `meta[${key}="${name}"]`,
    () => {
      const el = document.createElement("meta");
      el.setAttribute(key, name);
      return el;
    },
    "content",
    content,
  );

function applyMeta(pathname: string, m: PageMeta) {
  const url = canonicalUrl(pathname);
  const image = ogImageUrl(m.ogSlug);
  document.title = m.title;
  meta("name", "description", m.description);
  setTag(
    'link[rel="canonical"]',
    () => {
      const el = document.createElement("link");
      el.setAttribute("rel", "canonical");
      return el;
    },
    "href",
    url,
  );
  meta("property", "og:type", "website");
  meta("property", "og:site_name", SITE_NAME);
  meta("property", "og:locale", "es_AR");
  meta("property", "og:title", m.title);
  meta("property", "og:description", m.description);
  meta("property", "og:url", url);
  meta("property", "og:image", image);
  meta("property", "og:image:width", String(OG_SIZE.width));
  meta("property", "og:image:height", String(OG_SIZE.height));
  meta("name", "twitter:card", "summary_large_image");
  meta("name", "twitter:title", m.title);
  meta("name", "twitter:description", m.description);
  meta("name", "twitter:image", image);
}

type MetaJson = Record<string, { t: string; d: string; o: string }>;
let metaJson: Promise<MetaJson> | null = null;
/** public/data/meta.json: metadatos de todas las páginas (los genera scripts/build-data.ts). */
const loadMetaJson = () => (metaJson ??= fetch("/data/meta.json").then((r) => (r.ok ? (r.json() as Promise<MetaJson>) : ({} as MetaJson))));

/** Actualiza título, description, canonical, Open Graph y Twitter al navegar. */
export function usePageMeta(pathname: string): void {
  useEffect(() => {
    let cancelado = false;
    const estatica = metaFor(pathname);
    if (estatica) {
      applyMeta(pathname, estatica);
      return;
    }
    const p = normalizePath(pathname);
    // The page the visit landed on already has its title and description in the prerendered HTML (scripts/seo.ts):
    // meta.json (all pages, ~45 KB) is only needed after navigating.
    if (document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href === canonicalUrl(p)) return;
    loadMetaJson()
      .then(async (todas) => {
        const m = todas[p];
        if (m) return { title: m.t, description: m.d, ogSlug: m.o, ogTitle: m.t, eyebrow: "", activa: true } satisfies PageMeta;
        return p.startsWith("/datos/") ? metaFor(p, await loadIndex()) : null;
      })
      .then((m) => {
        if (m && !cancelado) applyMeta(pathname, m);
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, [pathname]);
}
