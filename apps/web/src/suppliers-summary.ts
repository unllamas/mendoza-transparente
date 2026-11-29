/**
 * Texto de `/proveedores`: responde primero «¿a quién le compra más el Estado de Mendoza?» con el dato y su fecha de
 * corte, y las preguntas frecuentes. Es un dato propio (sumamos las adjudicaciones de COMPR.AR por empresa), del tipo
 * que otros sitios y los motores de IA pueden citar (docs/planes/recuperar-busquedas.md, etapa 4).
 *
 * Lo usan `scripts/paginas.ts` (HTML, descripción y `FAQPage`) y `ProveedoresPage` en React, con la misma lista: las
 * empresas con ficha (`indexable`). Montos nominales, en pesos de cada año, como el resto de las fichas de compras.
 */
import type { FaqItem } from "./faq.ts";
import { pesosText } from "./summaries.ts";
import type { ProveedorResumen } from "./types.ts";

const nf = new Intl.NumberFormat("es-AR");
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}`);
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
const monthYear = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} de ${iso.slice(0, 4)}`;

type Supplier = Pick<ProveedorResumen, "nombre" | "total" | "procesos" | "primera" | "ultima">;

export function suppliersSummary(suppliers: Supplier[]): { intro: string; questions: FaqItem[] } {
  if (!suppliers.length) return { intro: "", questions: [] };
  // Algunas razones sociales vienen con espacios dobles de la fuente («GLOSYC  S.R.L.»).
  const sorted = [...suppliers].sort((a, b) => b.total - a.total).map((p) => ({ ...p, nombre: p.nombre.replace(/\s+/g, " ").trim() }));
  const total = sorted.reduce((s, p) => s + p.total, 0);
  const first = sorted
    .map((p) => p.primera)
    .filter((d): d is string => !!d)
    .sort()[0];
  const last = sorted
    .map((p) => p.ultima)
    .filter((d): d is string => !!d)
    .sort()
    .at(-1);
  const years = first && last ? ` entre ${first.slice(0, 4)} y ${last.slice(0, 4)}` : "";
  const top = sorted[0]!;
  const top3 = sorted.slice(0, 3);
  const top10Share = Math.round((sorted.slice(0, 10).reduce((s, p) => s + p.total, 0) / total) * 100);

  const intro = `Las ${nf.format(sorted.length)} empresas que más le vendieron al Estado de Mendoza ganaron ${pesosText(total)} en contrataciones${years}. La que más ganó es ${top.nombre}, con ${pesosText(top.total)} en ${nf.format(top.procesos)} procesos.`;

  const questions: FaqItem[] = [
    {
      question: "¿Qué empresa le vende más al Estado de Mendoza?",
      answer: `${list(top3.map((p) => `${p.nombre} (${pesosText(p.total)})`))}. Las 10 primeras suman el ${top10Share} % de lo adjudicado a las ${nf.format(sorted.length)} empresas de esta lista.`,
    },
    {
      question: "¿De dónde salen estos datos?",
      answer: `De las contrataciones abiertas de COMPR.AR Mendoza, el sistema de compras de la Provincia, con adjudicaciones hasta ${last ? monthYear(last) : "la última publicada"}. Los montos están en pesos de cada año, sin ajustar por inflación. Solo se muestran empresas: a las personas humanas no se las perfila.`,
      link: { href: "/datos/compras-ocds", label: "Ver la fuente y descargar" },
    },
    {
      question: "¿Qué empresas aparecen en esta lista?",
      answer:
        "Las que ganaron al menos $ 100 millones en 3 procesos de compra o más, en pesos de cada año. Cada una tiene su ficha, con sus adjudicaciones y los organismos que le compraron. Para buscar una empresa, se puede escribir su nombre o su CUIT.",
    },
  ];
  return { intro, questions };
}
