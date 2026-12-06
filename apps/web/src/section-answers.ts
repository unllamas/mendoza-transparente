/**
 * La pregunta que responde cada sección (`/poblacion`, `/coparticipacion`, `/empleo-publico`, `/deuda`, `/recaudacion`,
 * `/universidades`, `/municipios`) y su respuesta, que empieza por el dato.
 *
 * Lo usan las dos versiones de la página, para que digan lo mismo: `scripts/paginas.ts` (la pregunta como `<h2>` visible
 * debajo del título, la respuesta y el `FAQPage`) y la página en React (`SectionAnswer`, debajo del encabezado). Google
 * no acepta en el `FAQPage` preguntas que la página no muestra (docs/procesos/web.md, «SEO y GEO»).
 */
import type { FaqItem } from "./faq.ts";
import { pesosText } from "./summaries.ts";
import type {
  CoparticipacionTema,
  DatasetMeta,
  DeudaTema,
  EmpleoTema,
  Funcionario,
  MunicipioPagina,
  PoblacionTema,
  RecaudacionTema,
  SourceMeta,
  UniversidadesTema,
} from "./types.ts";

const nf = new Intl.NumberFormat("es-AR");
const nf1 = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fechaLarga = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} de ${MESES[m! - 1]} de ${y}`;
};
const usdM = (v: number) => `US$ ${nf.format(Math.round(v))} millones`;

export function populationAnswer(t: PoblacionTema): FaqItem {
  const deps = [...t.departamentos].sort((a, b) => b.actual - a.actual);
  const top = deps[0];
  return {
    question: "¿Cuántos habitantes tiene Mendoza?",
    answer: `Mendoza tiene ${nf.format(t.actual)} habitantes estimados en ${t.anioActual} (proyección del INDEC). Entre los censos 2010 y 2022 la población creció ${nf1.format((t.censo2022 / t.censo2010 - 1) * 100)} %.${
      top ? ` El departamento más poblado es ${top.municipio}, con ${nf.format(top.actual)}.` : ""
    }`,
  };
}

export function revenueShareAnswer(t: CoparticipacionTema): FaqItem {
  const ranking = [...t.municipios].sort((a, b) => b.perCapita - a.perCapita);
  return {
    question: "¿Cuánta coparticipación reciben los municipios de Mendoza?",
    answer: `En ${t.anioCompleto} la provincia repartió ${pesosText(t.totalReal)} (en pesos de ${t.referencia}) entre los 18 municipios de Mendoza. ${ranking[0]!.municipio} es el que más recibe por habitante (${pesosText(ranking[0]!.perCapita)}) y ${ranking.at(-1)!.municipio} el que menos (${pesosText(ranking.at(-1)!.perCapita)}).`,
  };
}

export function publicEmploymentAnswer(t: EmpleoTema): FaqItem {
  return {
    question: "¿Cuántos empleados públicos tiene Mendoza?",
    answer: `Mendoza tiene ${nf.format(t.plantaMendoza)} empleados públicos provinciales (${t.anio}): ${nf1.format(t.cadaMilMendoza)} cada mil habitantes, el ${t.posicion}.º más bajo de las 24 jurisdicciones. El promedio del país es ${nf1.format(t.promedioPais)}.`,
  };
}

export function debtAnswers(t: DeudaTema): FaqItem[] {
  const pico = t.serie.reduce((m, p) => (p.usd > m.usd ? p : m));
  const acreedores = t.porAcreedor.slice(0, 3);
  return [
    {
      question: "¿Cuánto debe la provincia de Mendoza?",
      answer: `La deuda pública consolidada de Mendoza es de ${usdM(t.totalUsd)} al ${fechaLarga(t.corte)}, unos US$ ${nf.format(Math.round(t.porHabitanteUsd))} por habitante. El máximo de la serie fue de ${usdM(pico.usd)} en ${pico.fecha.slice(0, 4)}.`,
    },
    ...(acreedores.length
      ? [
          {
            question: "¿A quién le debe Mendoza?",
            answer: `A ${acreedores.map((a) => `${a.nombre} (${usdM(a.usd)})`).join(", ")}${t.porAcreedor.length > 3 ? ", entre otros" : ""}.`,
          },
        ]
      : []),
  ];
}

export function taxRevenueAnswer(t: RecaudacionTema): FaqItem {
  const change = ((t.total.actual - t.total.anterior) / t.total.anterior) * 100;
  const top = t.porImpuesto[0];
  return {
    question: "¿Cuánto recauda Mendoza con sus impuestos?",
    answer: `De ${t.periodo} de ${t.anio} la Administración Tributaria Mendoza recaudó ${pesosText(t.total.actual)} (en pesos de ${t.referencia}), ${nf1.format(Math.abs(change))} % ${change >= 0 ? "más" : "menos"} que en los mismos meses de ${t.anio - 1}, descontada la inflación.${
      top ? ` ${top.nombre} es el impuesto que más recauda (${pesosText(top.actual)}).` : ""
    }`,
  };
}

export function universitiesAnswer(t: UniversidadesTema): FaqItem {
  return {
    question: "¿Cuánta plata reciben las universidades nacionales en Mendoza?",
    answer: `En Mendoza hay dos universidades nacionales: la UNCuyo, que tiene presupuestados ${pesosText(t.enCurso.presupuestado)} de Nación para ${t.enCurso.anio}, y la UTN, que informa una sola cifra para todo el país y no permite saber cuánto queda en sus facultades de Mendoza y San Rafael.`,
  };
}

export function municipalitiesAnswer(ms: Pick<MunicipioPagina, "nombre" | "poblacion" | "intendente">[]): FaqItem {
  const byPeople = [...ms].sort((a, b) => b.poblacion.actual - a.poblacion.actual);
  const parties = new Map<string, number>();
  for (const m of ms) if (m.intendente?.partido) parties.set(m.intendente.partido, (parties.get(m.intendente.partido) ?? 0) + 1);
  const [party, count] = [...parties].sort((a, b) => b[1] - a[1])[0] ?? [];
  return {
    question: "¿Cuántos municipios tiene Mendoza?",
    answer: `Mendoza tiene ${ms.length} municipios, uno por departamento. El más poblado es ${byPeople[0]!.nombre} (${nf.format(byPeople[0]!.poblacion.actual)} habitantes) y el menos poblado, ${byPeople.at(-1)!.nombre} (${nf.format(byPeople.at(-1)!.poblacion.actual)}).${
      party ? ` ${party} gobierna ${count} de los ${ms.length}.` : ""
    }`,
  };
}

/**
 * La pregunta de cada ficha de datos (/datos/<fuente>) y su respuesta con lo que trae. El Boletín Oficial y la
 * Legislatura llevan la pregunta con la que ya los buscan; el resto, una genérica con el nombre de la fuente.
 */
export function dataAnswer(s: Pick<SourceMeta, "id" | "nombre" | "organismo">, tables: Pick<DatasetMeta, "rowCount">[]): FaqItem {
  const rows = tables.reduce((a, d) => a + d.rowCount, 0);
  const download = tables.length
    ? ` Acá se descargan en CSV (${tables.length === 1 ? "una tabla" : `${nf.format(tables.length)} tablas`}, ${nf.format(rows)} filas), con su diccionario.`
    : "";
  if (s.id === "boletin-oficial")
    return {
      question: "¿Dónde se consulta el Boletín Oficial de Mendoza?",
      answer: `El Boletín Oficial de Mendoza lo publica el Gobierno de Mendoza todos los días hábiles en su sitio oficial, con las leyes, decretos, resoluciones y edictos del día.${download.replace("Acá se descargan", "Acá están sus normas, que se descargan")}`,
    };
  if (s.id === "legislatura")
    return {
      question: "¿Quiénes son los legisladores de Mendoza?",
      answer: `La Legislatura de Mendoza tiene dos cámaras: la de Diputados, con 48 bancas, y la de Senadores, con 38. Cada ficha dice el bloque, la sección electoral y hasta cuándo dura el mandato.${download}`,
    };
  return {
    // «IPC», «COMPR.AR»: las siglas no se pasan a minúscula.
    question:
      `¿Qué datos hay sobre ${/^\p{Lu}\p{Ll}/u.test(s.nombre) ? s.nombre.charAt(0).toLowerCase() + s.nombre.slice(1) : s.nombre}?`.replace(
        /\s*\([^)]*\)/g,
        "",
      ),
    answer: `Los publica ${s.organismo}.${download}`,
  };
}

/** «8 de Cambia Mendoza, 4 del PJ y 1 de La Unión Mendocina», de la etiqueta más repetida a la menos. */
function countBy(labels: string[]): string {
  const counts = [...labels.reduce((m, l) => m.set(l, (m.get(l) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  // Con muchos frentes de una sola banca (los «Elegí…» de cada municipio), la lista se vuelve ilegible: se juntan.
  const singles = counts.length > 4 ? counts.filter(([, n]) => n === 1) : [];
  const parts = counts.filter((c) => !singles.includes(c)).map(([l, n]) => `${nf.format(n)} de ${l}`);
  if (singles.length) parts.push(`${nf.format(singles.length)} de otros partidos y frentes, uno cada uno`);
  return listJoin(parts);
}

const listJoin = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(", ")} y ${parts.at(-1)}` : (parts[0] ?? ""));

/**
 * La pregunta de las páginas de cargo que no son las cámaras provinciales (esas usan `chamberSummary`): intendentes,
 * gobierno y legisladores nacionales. La respuesta dice cuántos son y de qué partido o bloque, con lo que trae cada ficha.
 */
export function roleAnswer(
  key: "ejecutivo" | "intendentes" | "diputados_nacional" | "senado_nacional",
  people: Pick<Funcionario, "nombre" | "cargo" | "partido" | "bloque" | "party">[],
): FaqItem {
  const party = (p: (typeof people)[number]) => p.party?.name ?? p.bloque ?? p.partido ?? "un partido que la fuente no informa";
  const n = nf.format(people.length);
  if (key === "intendentes")
    return {
      question: "¿Quiénes son los intendentes de Mendoza?",
      answer: `Mendoza tiene ${n} intendentes, uno por municipio: ${countBy(people.map(party))}. Cada ficha dice su mandato, su declaración jurada y lo que gasta su municipio.`,
    };
  if (key === "diputados_nacional")
    return {
      question: "¿Cuántos diputados nacionales tiene Mendoza?",
      answer: `Mendoza tiene ${n} diputados en la Cámara de Diputados de la Nación: ${countBy(people.map((p) => p.bloque ?? party(p)))}. Cada ficha dice su bloque, su mandato y lo que declaró.`,
    };
  if (key === "senado_nacional")
    return {
      question: "¿Quiénes son los senadores nacionales por Mendoza?",
      answer: `Mendoza tiene ${n} bancas en el Senado de la Nación, como todas las provincias: ${countBy(people.map((p) => p.bloque ?? party(p)))}.`,
    };
  const governor = people.find((p) => /^gobernador/i.test(p.cargo));
  const ministers = people.filter((p) => /^ministr/i.test(p.cargo)).length;
  const others = people.length - ministers - (governor ? 1 : 0);
  return {
    question: "¿Quiénes integran el gobierno de Mendoza?",
    answer: `${governor ? `El gobierno de Mendoza lo encabeza ${governor.nombre}. ` : ""}Hay ${n} autoridades del Poder Ejecutivo con ficha: ${listJoin(
      [
        governor ? "el gobernador" : null,
        ministers ? `${nf.format(ministers)} ministros` : null,
        others ? `${nf.format(others)} titulares de otros cargos` : null,
      ].filter((x) => x !== null),
    )}. Cada ficha enlaza al organismo que conduce.`,
  };
}
