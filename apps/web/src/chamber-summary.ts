/**
 * Texto de las páginas de cada cámara de la Legislatura (`/funcionarios/diputados-provinciales` y
 * `/funcionarios/senadores-provinciales`): un párrafo que responde primero «cuántos son y de qué bloque» y las
 * preguntas que la gente hace en el buscador («¿cuántos diputados tiene Mendoza?», «¿de qué partido son?»).
 *
 * Lo usan las dos versiones de la página, para que digan lo mismo:
 * - `scripts/paginas.ts`, en el HTML prerenderizado, la descripción y el JSON-LD `FAQPage`;
 * - `RolePage` en React, debajo del título y en la sección «Preguntas frecuentes».
 *
 * Todo sale de los datos (bloques, secciones, mandatos, declaraciones), sin adjetivos: ver
 * `docs/procesos/metodologia.md`. Plan que lo motivó: `docs/planes/recuperar-busquedas.md`.
 */
import { municipalitiesInSection } from "./slug.ts";
import { pesosText } from "./summaries.ts";
import type { Funcionario } from "./types.ts";

export type ChamberKey = "diputados_provincial" | "senado_provincial";

export interface ChamberQuestion {
  question: string;
  answer: string;
  /** Link opcional al final de la respuesta, por ejemplo al pedido de «Lo que el Estado no publica». */
  link?: { href: string; label: string; search?: Record<string, string> };
}

export interface ChamberSummary {
  /** Título para buscadores: lo que la gente escribe («diputados de Mendoza»), con la pregunta que más se hace. */
  seoTitle: string;
  /** Descripción para buscadores: la respuesta y qué trae la página. */
  description: string;
  /** Primer párrafo de la página: la respuesta antes que la lista. */
  intro: string;
  questions: ChamberQuestion[];
}

type Person = Pick<Funcionario, "grupo" | "bloque" | "partido" | "seccion" | "mandatoDesde" | "mandatoHasta" | "ddjj">;

const nf = new Intl.NumberFormat("es-AR");
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}`);
/** Lista cuyos elementos ya llevan comas adentro: se separan con punto y coma para que se lea cada uno. */
const longList = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join("; ")} y ${xs.at(-1)}`);
const bancas = (n: number) => `${nf.format(n)} ${n === 1 ? "banca" : "bancas"}`;
const ORDINALS = ["Primera", "Segunda", "Tercera", "Cuarta"];
const sectionRank = (s: string) => ORDINALS.findIndex((o) => s.startsWith(o)) + 1 || 9;

/** Cuántos hay de cada valor, de mayor a menor (y por nombre si empatan). */
function count(values: string[]): [string, number][] {
  const m = new Map<string, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"));
}

function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

export function chamberSummary(key: ChamberKey, all: Person[]): ChamberSummary {
  const people = all.filter((p) => p.grupo === key);
  const deputies = key === "diputados_provincial";
  const chamber = deputies ? "la Cámara de Diputados de Mendoza" : "el Senado de Mendoza";
  const members = deputies ? "diputados" : "senadores";
  const n = people.length;

  const blocs = count(people.map((p) => p.bloque ?? p.partido ?? "Sin bloque"));
  const [first, ...rest] = blocs;
  const next = rest.slice(0, 2);
  // Si los que siguen empatan, se dice una vez: «le siguen La Libertad Avanza y Partido Justicialista, con 7 cada uno».
  const tied = next.length === 2 && next[0]![1] === next[1]![1];
  const nextText = tied
    ? `${list(next.map(([b]) => b))}, con ${nf.format(next[0]![1])} cada uno`
    : list(next.map(([b, c]) => `${b} (${nf.format(c)})`));
  const blocsSentence = first
    ? `El bloque más grande es ${first[0]}, con ${nf.format(first[1])}${
        next.length ? `; le ${next.length === 1 ? "sigue" : "siguen"} ${nextText}` : ""
      }.`
    : "";

  const sections = count(people.map((p) => p.seccion ?? "Sin sección")).sort((a, b) => sectionRank(a[0]) - sectionRank(b[0]));
  const sectionsText = longList(
    sections.map(([s, c]) => {
      const places = municipalitiesInSection(s);
      return `${nf.format(c)} la ${s.replace(/ sección electoral$/, "")}${places.length ? ` (${list(places)})` : ""}`;
    }),
  );

  const ends = count(people.map((p) => p.mandatoHasta).filter((y): y is string => !!y)).sort((a, b) => a[0].localeCompare(b[0]));
  const terms = new Set(people.filter((p) => p.mandatoDesde && p.mandatoHasta).map((p) => Number(p.mandatoHasta) - Number(p.mandatoDesde)));
  const termYears = terms.size === 1 ? [...terms][0]! : null;

  const declared = people.filter((p) => p.ddjj);
  const medianAssets = median(declared.map((p) => p.ddjj!.totalBienes));

  // En pantalla, solo la respuesta (la gente escanea); la descripción para buscadores suma qué trae la página.
  const intro = [`${chamber.charAt(0).toUpperCase()}${chamber.slice(1)} tiene ${bancas(n)}.`, blocsSentence].filter(Boolean).join(" ");
  // Para buscadores: hasta 160 caracteres, con qué trae la página y el bloque más grande.
  const description = `Los ${nf.format(n)} ${members} de Mendoza, con su bloque, sección electoral, mandato y declaración jurada.${
    first ? ` El bloque más grande es ${first[0]}, con ${nf.format(first[1])}.` : ""
  }`;

  const questions: ChamberQuestion[] = [
    {
      question: `¿Cuántos ${members} tiene Mendoza?`,
      answer: `${chamber.charAt(0).toUpperCase()}${chamber.slice(1)} tiene ${bancas(n)}. Cada sección electoral elige los suyos: ${sectionsText}.`,
    },
    {
      question: `¿De qué partido son los ${members} de Mendoza?`,
      answer: `Por bloque: ${list(blocs.map(([b, c], i) => `${b} (${i === 0 ? bancas(c) : nf.format(c)})`))}. Se cuentan por el bloque que integran en la cámara, que puede no coincidir con la lista por la que fueron electos.`,
      link: { href: "/partidos", label: "Ver los partidos y sus cargos" },
    },
  ];
  if (ends.length) {
    questions.push({
      question: `¿Hasta cuándo dura el mandato de los ${members}?`,
      answer: `${termYears ? `El mandato dura ${nf.format(termYears)} años. ` : ""}${list(
        ends.map(([y, c]) => `${nf.format(c)} ${c === 1 ? "termina" : "terminan"} en ${y}`),
      )}.`,
    });
  }
  if (declared.length && medianAssets !== null) {
    questions.push({
      question: `¿Cuánto declararon los ${members} de Mendoza?`,
      answer: `Hay declaración jurada publicada de ${nf.format(declared.length)} de los ${nf.format(n)}. La mitad declaró inmuebles y vehículos por menos de ${pesosText(medianAssets)} y la otra mitad por más. Son valores fiscales, más bajos que los de mercado, y no incluyen cuentas ni dinero, que se declaran sin monto público.`,
    });
  }
  questions.push({
    question: `¿Cuánto cobra un ${deputies ? "diputado" : "senador"} de Mendoza?`,
    answer:
      "La Legislatura no publica la dieta de cada legislador: publica viáticos y pasajes, pero no el sueldo de quienes votan las leyes y el presupuesto.",
    link: { href: "/no-publicado", label: "Ver el pedido de este dato", search: { dato: "dieta-legisladores" } },
  });

  const seoTitle = deputies ? "Diputados de Mendoza: quiénes son y de qué partido" : "Senadores de Mendoza: quiénes son y de qué partido";
  return { seoTitle, description, intro, questions };
}
