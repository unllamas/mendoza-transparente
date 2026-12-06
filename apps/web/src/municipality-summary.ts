/**
 * Texto de la ficha de cada municipio (`/municipios/<slug>`): la respuesta a lo que más se busca («¿cuántos habitantes
 * tiene San Martín?», «¿quién es el intendente de…?») en la primera oración, y las preguntas frecuentes.
 *
 * Lo usan las dos versiones de la página, para que digan lo mismo: `scripts/paginas.ts` (HTML, descripción y
 * `FAQPage`) y `MunicipioPage` en React. Solo hechos con su número y su fuente (docs/procesos/metodologia.md).
 */
import type { FaqItem } from "./faq.ts";
import { pesosText } from "./summaries.ts";
import type { MunicipalBudgetYear, MunicipalFees, MunicipioPagina } from "./types.ts";

const nf = new Intl.NumberFormat("es-AR");
const nf1 = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });
/** «+10,5 %», «−3 %»: con signo, para leer una variación. */
const signed = (pct: number) => `${pct >= 0 ? "+" : "−"}${nf1.format(Math.abs(pct))} %`;
/** «hasta junio», solo si el año no está completo. */
const until = (partial: boolean, cutoff: string) => (partial ? ` (hasta ${cutoff.split(" ")[0]})` : "");

type Municipality = Pick<MunicipioPagina, "nombre" | "intendente" | "poblacion" | "coparticipacion" | "seccion" | "budget">;

export function municipalitySummary(m: Municipality): { intro: string; questions: FaqItem[] } {
  const c = m.coparticipacion;
  const i = m.intendente;
  const p = m.poblacion;
  const b = m.budget;
  // La respuesta a «¿cuántos habitantes tiene…?» primero, y después cómo se compara con los otros 17.
  const intro = [
    `${m.nombre} tiene ${nf.format(p.actual)} habitantes estimados por el INDEC, el ${p.puesto}.º de los 18 departamentos de Mendoza; en el Censo 2022 tenía ${nf.format(p.censo2022)} (${signed(p.variacion)} desde 2010).`,
    i ? `Su intendente es ${i.nombre}${i.partido ? ` (${i.partido})` : ""}.` : "",
    c
      ? `En ${c.anio}, ${m.nombre} recibió ${pesosText(c.perCapita)} de coparticipación por habitante, el ${c.puesto}.º entre los 18 municipios.`
      : "",
    b?.perCapitaReal && b.perCapitaRank
      ? `La Municipalidad de ${m.nombre} gastó ${pesosText(b.perCapitaReal)} por habitante en ${b.year}${until(b.partial, b.cutoff)}, en pesos de ${b.reference}: el ${b.perCapitaRank.position}.º de los ${b.perCapitaRank.total} municipios con ese período publicado.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  const questions: FaqItem[] = [
    {
      question: `¿Cuántos habitantes tiene ${m.nombre}?`,
      answer: `${m.nombre} tiene ${nf.format(p.actual)} habitantes estimados por el INDEC, el ${p.puesto}.º de los 18 departamentos de Mendoza. En el Censo 2022, ${m.nombre} tenía ${nf.format(p.censo2022)}, y en el de 2010, ${nf.format(p.censo2010)}.`,
      link: { href: "/poblacion", label: "Ver los 18 departamentos" },
    },
  ];
  if (i) {
    questions.push({
      question: `¿Quién es el intendente de ${m.nombre}?`,
      answer: `${i.nombre}${i.partido ? `, de ${i.partido}` : ""}${i.mandatoHasta ? `, con mandato hasta ${i.mandatoHasta}` : ""}.`,
      link: { href: `/funcionarios/${i.role}/${i.slug}`, label: `Ver la ficha de ${i.nombre}` },
    });
  }
  if (c) {
    questions.push({
      question: `¿Cuánta coparticipación recibe ${m.nombre}?`,
      answer: `${m.nombre} recibió ${pesosText(c.real)} en ${c.anio} (en pesos de ${c.referencia}): ${pesosText(c.perCapita)} por habitante, el ${c.puesto}.º entre los 18 municipios.`,
      link: { href: "/coparticipacion", label: "Ver cómo se reparte" },
    });
  }
  if (m.seccion) {
    questions.push({
      question: `¿Qué sección electoral es ${m.nombre}?`,
      answer: `${m.nombre} vota en la ${m.seccion.toLowerCase()}${/secci[oó]n/i.test(m.seccion) ? "" : " sección electoral"}, que elige diputados y senadores provinciales junto con otros departamentos.`,
      link: { href: "/funcionarios/diputados-provinciales", label: "Ver los diputados" },
    });
  }
  return { intro, questions };
}

/**
 * Resumen de la página de un año del presupuesto municipal (`/municipios/<slug>/presupuesto/<año>`): cuánto gastó, en
 * qué, cuánto cambió contra el año anterior descontada la inflación y cómo se compara su gasto por habitante con los
 * otros municipios. Lo usan `scripts/paginas.ts` (HTML, descripción y `FAQPage`) y `BudgetYear` en React.
 */
export function budgetYearSummary(name: string, reference: string | null, y: MunicipalBudgetYear): string {
  const top = y.byObject[0];
  const ch = y.change;
  return [
    `En ${y.year}${until(y.partial, y.cutoff)}, la Municipalidad de ${name} gastó ${pesosText(y.accrued)} de los ${pesosText(y.current)} que tenía autorizados (el presupuesto aprobado era de ${pesosText(y.voted)}).`,
    top
      ? `En ${name}, lo que más pesa es ${top.name.toLowerCase()}: ${pesosText(top.accrued)}, el ${Math.round((top.accrued / (y.accrued || 1)) * 100)} % de lo gastado${
          ch?.top?.name === top.name ? ` (${signed(ch.top.pct)} real contra ${ch.previousYear})` : ""
        }.`
      : "",
    ch
      ? `Descontada la inflación, el gasto total de ${name} varió ${signed(ch.total)} contra ${ch.previousYear}${until(y.partial, y.cutoff)}.`
      : "",
    y.perCapitaReal && reference
      ? `Por habitante, ${name} gastó ${pesosText(y.perCapitaReal)} en pesos de ${reference}${
          y.perCapitaRank ? `: el ${y.perCapitaRank.position}.º de los ${y.perCapitaRank.total} municipios con ese período publicado` : ""
        }.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * La comparación de la tasa de comercio de un municipio con las otras tarifarias leídas: «Para abrir un almacén, el
 * monto mínimo de Capital equivale a $ 117.000 por año, el 2.º más bajo de 4». Vacío si no se puede comparar.
 */
export function feesComparison(f: Pick<MunicipalFees, "name" | "comparison">): string {
  const c = f.comparison;
  if (!c) return "";
  const rubro = c.name.toLowerCase();
  return `Para un ${rubro}, el monto mínimo de ${f.name} equivale a ${pesosText(c.annualMin)} por año: el ${c.position}.º más bajo de las ${c.total} tarifarias leídas que aclaran el período (va de ${pesosText(c.lowest.value)} en ${c.lowest.name} a ${pesosText(c.highest.value)} en ${c.highest.name}).`;
}
