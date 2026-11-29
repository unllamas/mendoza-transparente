/**
 * Texto de la ficha de cada municipio (`/municipios/<slug>`): la respuesta a lo que más se busca («¿cuántos habitantes
 * tiene San Martín?», «¿quién es el intendente de…?») en la primera oración, y las preguntas frecuentes.
 *
 * Lo usan las dos versiones de la página, para que digan lo mismo: `scripts/paginas.ts` (HTML, descripción y
 * `FAQPage`) y `MunicipioPage` en React. Solo hechos con su número y su fuente (docs/procesos/metodologia.md).
 */
import type { FaqItem } from "./faq.ts";
import { pesosText } from "./summaries.ts";
import type { MunicipioPagina } from "./types.ts";

const nf = new Intl.NumberFormat("es-AR");

type Municipality = Pick<MunicipioPagina, "nombre" | "intendente" | "poblacion" | "coparticipacion" | "seccion">;

export function municipalitySummary(m: Municipality): { intro: string; questions: FaqItem[] } {
  const c = m.coparticipacion;
  const i = m.intendente;
  const intro = `${m.nombre} tiene ${nf.format(m.poblacion.actual)} habitantes estimados, el ${m.poblacion.puesto}.º de los 18 departamentos de Mendoza.${
    i ? ` Su intendente es ${i.nombre}${i.partido ? ` (${i.partido})` : ""}.` : ""
  }${c ? ` En ${c.anio} recibió ${pesosText(c.perCapita)} de coparticipación por habitante, ${c.puesto}.º entre los 18.` : ""}`;

  const questions: FaqItem[] = [
    {
      question: `¿Cuántos habitantes tiene ${m.nombre}?`,
      answer: `${nf.format(m.poblacion.actual)} habitantes estimados por el INDEC, el ${m.poblacion.puesto}.º de los 18 departamentos de Mendoza. En el Censo 2022 tenía ${nf.format(m.poblacion.censo2022)}.`,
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
      answer: `${pesosText(c.real)} en ${c.anio} (en pesos de ${c.referencia}): ${pesosText(c.perCapita)} por habitante, ${c.puesto}.º entre los 18 municipios.`,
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
