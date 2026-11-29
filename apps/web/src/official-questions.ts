/**
 * Preguntas frecuentes de la ficha de cada funcionario (`/funcionarios/<cargo>/<nombre>`), con la respuesta primero:
 * «¿De qué partido es…?» (la consulta que más traía gente a las fichas de legisladores), «¿quién es?», «¿cuánto
 * gana?» y «¿qué declaró?».
 *
 * Lo usan las dos versiones de la página: `scripts/paginas.ts` (HTML, título y `FAQPage`) y `FuncionarioPage` en
 * React. Sin género con barra: el cargo se nombra por la cámara o el organismo (ver `officialSummary`).
 */
import type { FaqItem } from "./faq.ts";
import { officialSummary, pesosText } from "./summaries.ts";
import type { Funcionario, GrupoFuncionario } from "./types.ts";

const nf = new Intl.NumberFormat("es-AR");

/** Qué pedido de «Lo que el Estado no publica» corresponde cuando no hay sueldo publicado. */
export const SALARY_REQUEST: Partial<Record<GrupoFuncionario, string>> = {
  ejecutivo: "nomina-sueldos",
  intendentes: "nomina-sueldos",
  diputados_provincial: "dieta-legisladores",
  senado_provincial: "dieta-legisladores",
};

/** Cargos que se votan: su ficha responde de qué partido es la persona. */
const ELECTED_GROUPS: GrupoFuncionario[] = [
  "intendentes",
  "diputados_provincial",
  "senado_provincial",
  "diputados_nacional",
  "senado_nacional",
];

type Official = Pick<
  Funcionario,
  "nombre" | "grupo" | "organismo" | "cargo" | "partido" | "bloque" | "party" | "mandatoHasta" | "ddjj" | "remuneracion" | "elected"
>;

/** Título para buscadores de la ficha de un legislador: la pregunta que la gente escribe. Null si no aplica. */
export function officialSeoTitle(p: Official): string | null {
  if (p.grupo === "intendentes" || p.grupo === "ejecutivo") return null;
  if (!(p.bloque ?? p.partido)) return null;
  return p.ddjj ? `${p.nombre}: de qué partido es y qué declaró` : `${p.nombre}: de qué partido es`;
}

export function officialQuestions(p: Official): FaqItem[] {
  const questions: FaqItem[] = [];
  const affiliation = p.bloque ?? p.partido;
  if (ELECTED_GROUPS.includes(p.grupo) && affiliation) {
    const last = [...(p.elected ?? [])].sort((a, b) => b.date.localeCompare(a.date))[0];
    const legislator = p.grupo !== "intendentes";
    const where = legislator
      ? `Integra el bloque ${affiliation} en ${p.organismo.startsWith("Senado") ? "el" : "la"} ${p.organismo}.`
      : `Es de ${affiliation}.`;
    const won = last
      ? ` En ${last.date.slice(0, 4)} ganó la ${last.role.toLowerCase()} (${last.place})${last.party ? ` por ${last.party}` : ""}.`
      : "";
    questions.push({
      question: `¿De qué partido es ${p.nombre}?`,
      answer: `${where}${won}`,
      ...(p.party ? { link: { href: `/partidos/${p.party.slug}`, label: `Ver ${p.party.short ?? p.party.name}` } } : {}),
    });
  }
  questions.push({ question: `¿Quién es ${p.nombre}?`, answer: officialSummary(p) });
  const request = SALARY_REQUEST[p.grupo];
  questions.push({
    question: `¿Cuánto gana ${p.nombre}?`,
    answer: p.remuneracion.length
      ? `Cobra ${pesosText(p.remuneracion[0]!.monto)} brutos por mes, según la última liquidación publicada.`
      : "Su sueldo no está publicado en ningún sitio oficial. Se puede pedir con la Ley 9070 de Acceso a la Información Pública.",
    ...(!p.remuneracion.length && request
      ? { link: { href: "/no-publicado", label: "Ver el pedido de este dato", search: { dato: request } } }
      : {}),
  });
  if (p.ddjj) {
    const items = [
      p.ddjj.inmuebles ? `${nf.format(p.ddjj.inmuebles)} ${p.ddjj.inmuebles === 1 ? "inmueble" : "inmuebles"}` : null,
      p.ddjj.rodados ? `${nf.format(p.ddjj.rodados)} ${p.ddjj.rodados === 1 ? "vehículo" : "vehículos"}` : null,
    ].filter(Boolean);
    questions.push({
      question: `¿Qué patrimonio declaró ${p.nombre}?`,
      answer: `Inmuebles y vehículos por ${pesosText(p.ddjj.totalBienes)} a valor fiscal${items.length ? ` (${items.join(" y ")})` : ""}, en su declaración jurada de ${p.ddjj.periodo}. El valor fiscal es más bajo que el de mercado, y las cuentas y el dinero se declaran sin monto público.`,
    });
  }
  return questions;
}
