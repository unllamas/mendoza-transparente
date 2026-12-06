/**
 * Resumen de cada ficha en una o dos oraciones, armado con el dato real: «CAMILETTI S.A. ganó $ 544,3 millones…».
 *
 * Lo usan las dos versiones de la página, para que digan lo mismo:
 * - `scripts/paginas.ts`, en el HTML prerenderizado, la descripción y el JSON-LD;
 * - la ficha en React, debajo del título. React reemplaza el HTML prerenderizado al cargar, y Google lee la página ya
 *   cargada: sin esta oración, lo único que veía eran cifras sueltas con su etiqueta.
 *
 * Solo hechos con su número, sin adjetivos (ver `docs/procesos/metodologia.md`).
 */
import { limpiarOrganismo } from "./lib.ts";
import type { Funcionario, OrganismoDetalle, ProveedorDetalle } from "./types.ts";

const nf = new Intl.NumberFormat("es-AR");
const nf1 = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });

/** Monto en pesos para leer en una oración: «$ 544,3 millones», «$ 1,2 mil millones». */
export function pesosText(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1e9) return `$ ${nf1.format(v / 1e9)} mil millones`;
  if (abs >= 1e6) return `$ ${nf1.format(v / 1e6)} millones`;
  return `$ ${nf.format(Math.round(v))}`;
}

const plural = (n: number, one: string, many: string) => `${nf.format(n)} ${n === 1 ? one : many}`;
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Qué cargo tiene, en minúscula para ir en medio de una oración: «intendente de Maipú», «diputado/a provincial». */
export function officialPlace(p: Pick<Funcionario, "grupo" | "organismo" | "cargo">): string {
  if (p.grupo === "intendentes") return `intendente de ${p.organismo}`;
  // «Diputado/a provincial» se dice por la cámara, como en officialRole: sin el género con barra.
  if (p.cargo.includes("/")) return `integrante ${p.organismo.startsWith("Senado") ? "del" : "de la"} ${p.organismo}`;
  return lowerFirst(p.cargo.replace(/\s*\(.*\)$/, ""));
}

/**
 * El cargo como predicado de la oración: «es intendente de Maipú», «es ministro de Hacienda y Finanzas de Mendoza».
 * Los cargos que la fuente escribe con barra («Diputado/a provincial») se dicen por la cámara que integran, para no
 * escribir el género con barra: «integra la Cámara de Diputados de Mendoza».
 */
function officialRole(p: Pick<Funcionario, "grupo" | "organismo" | "cargo">): string {
  if (p.grupo !== "intendentes" && p.cargo.includes("/")) return `integra ${p.organismo.startsWith("Senado") ? "el" : "la"} ${p.organismo}`;
  const place = officialPlace(p).replace(/ de la cámara$/i, ` de la ${p.organismo}`);
  const inMendoza = p.grupo === "intendentes" || p.grupo.endsWith("nacional") || place.includes("Mendoza");
  return `es ${place}${inMendoza ? "" : " de Mendoza"}`;
}

/** Quién es, qué declaró y cuánto cobra. */
export function officialSummary(
  p: Pick<Funcionario, "nombre" | "grupo" | "organismo" | "cargo" | "partido" | "bloque" | "mandatoHasta" | "ddjj" | "remuneracion">,
): string {
  const filiacion = p.partido ?? p.bloque;
  const quien = `${p.nombre} ${officialRole(p)}${filiacion ? ` (${filiacion})` : ""}${p.mandatoHasta ? `, con mandato hasta ${p.mandatoHasta}` : ""}.`;
  // Solo lo que declaró: «(1 vehículo)», no «(0 inmuebles y 1 vehículo)».
  const items = p.ddjj
    ? [
        p.ddjj.inmuebles ? plural(p.ddjj.inmuebles, "inmueble", "inmuebles") : null,
        p.ddjj.rodados ? plural(p.ddjj.rodados, "vehículo", "vehículos") : null,
      ].filter(Boolean)
    : [];
  const bienes = p.ddjj
    ? `Declaró inmuebles y vehículos a su nombre por ${pesosText(p.ddjj.totalBienes)} a valor fiscal${items.length ? ` (${items.join(" y ")})` : ""}.`
    : "";
  const sueldo = p.remuneracion.length ? `Cobra ${pesosText(p.remuneracion[0]!.monto)} brutos por mes.` : "Su sueldo no está publicado.";
  return [quien, bienes, sueldo].filter(Boolean).join(" ");
}

/** Cuánto le vendió al Estado, en cuántos procesos y años, y qué empresa es. */
export function supplierSummary(p: {
  name: string;
  total: number;
  processes: number;
  first: string | null;
  last: string | null;
  companyType: string | null;
  place: string | null;
  activity: string | null;
  /**
   * Organismo que más le compró y qué parte del total (de 0 a 100). Solo lo tiene la ficha completa
   * (`ProveedorDetalle`): el HTML prerenderizado sale del resumen y no lo lleva.
   */
  mainBuyer?: { name: string; pct: number } | null;
}): string {
  const first = p.first?.slice(0, 4);
  const last = p.last?.slice(0, 4);
  const years = first && last ? (first === last ? ` en ${first}` : ` entre ${first} y ${last}`) : "";
  const who = [p.companyType, p.place ? `de ${p.place}` : null, p.activity ? `(${p.activity.toLowerCase()})` : null]
    .filter(Boolean)
    .join(" ");
  return [
    `${p.name} ganó ${pesosText(p.total)} en contrataciones con el Estado de Mendoza en ${plural(p.processes, "proceso", "procesos")}${years}.`,
    who ? `Es una ${who}.` : "",
    p.mainBuyer ? `Su principal comprador es ${p.mainBuyer.name} (${Math.round(p.mainBuyer.pct)} % del total).` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Cuánto compró, cómo y a quién le compró más. */
export function agencySummary(o: {
  name: string;
  total: number;
  processes: number;
  pctDirect: number;
  pctOneOffer: number;
  mainSupplier: { nombre: string; pct: number } | null;
}): string {
  return [
    `${o.name} adjudicó ${pesosText(o.total)} en ${plural(o.processes, "proceso", "procesos")} de compra.`,
    `El ${Math.round(o.pctDirect)} % fueron contrataciones directas y el ${Math.round(o.pctOneOffer)} % recibió una sola oferta.`,
    o.mainSupplier ? `Su principal proveedor es ${o.mainSupplier.nombre} (${Math.round(o.mainSupplier.pct)} % del total).` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

type YearAmount = { anio: number; monto: number; real: number };

/** «A, B y C». */
const joinList = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(", ")} y ${parts.at(-1)}` : (parts[0] ?? ""));

/** El año de más monto (en pesos de hoy) y cuántos años tuvo compras, si hay más de uno con monto. */
function bestYear(name: string, porAnio: YearAmount[], reference: string | null): string | null {
  const active = porAnio.filter((y) => y.monto > 0);
  if (active.length < 2) return null;
  const best = active.reduce((a, b) => (b.real > a.real ? b : a));
  const span = `${porAnio[0]!.anio} y ${porAnio.at(-1)!.anio}`;
  return `${name} ${active.length === porAnio.length ? `tuvo adjudicaciones todos los años entre ${span}` : `tuvo adjudicaciones en ${nf.format(active.length)} de los años entre ${span}`}; el de más monto fue ${best.anio}, con ${pesosText(best.real)}${reference ? ` a valores de ${reference}` : ""}.`;
}

/**
 * Lo que agrega la ficha de un proveedor al resumen, con los cruces de COMPR.AR: a quiénes les vende más, en qué años,
 * su puesto entre las empresas y qué parte ganó por contratación directa. Solo oraciones con datos presentes; el mismo
 * texto en el prerender y en React. `buyers` llega con el nombre limpio de cada organismo y su parte del total (0 a 100).
 */
export function supplierProfile(
  name: string,
  d: {
    procesos: number;
    directas: number;
    rank: { position: number; of: number } | null;
    porAnio: YearAmount[];
    referenciaReal: string | null;
  },
  buyers: { name: string; pct: number }[],
): string[] {
  const out: string[] = [];
  const top = buyers.slice(0, 3).filter((b) => b.pct >= 1);
  if (top.length > 1) out.push(`Sus principales compradores son ${joinList(top.map((b) => `${b.name} (${Math.round(b.pct)} %)`))}.`);
  const years = bestYear(name, d.porAnio, d.referenciaReal);
  if (years) out.push(years);
  if (d.rank && d.rank.of > 1)
    out.push(
      `${name} es la ${nf.format(d.rank.position)}.ª empresa por monto adjudicado entre las ${nf.format(d.rank.of)} que le vendieron al Estado de Mendoza.`,
    );
  if (d.procesos >= 3)
    out.push(
      d.directas === 0
        ? `Ninguno de los procesos que ganó ${name} fue por contratación directa.`
        : `De los ${nf.format(d.procesos)} procesos que ganó ${name}, ${nf.format(d.directas)} fueron contrataciones directas (${Math.round((d.directas / d.procesos) * 100)} %).`,
    );
  return out;
}

/**
 * Lo que agrega la ficha de un organismo comprador: sus tres proveedores principales, cómo se compara su contratación
 * directa con la del resto y el año en que más compró. `suppliers` llega con la parte de cada uno en el total (0 a 100).
 */
export function agencyProfile(
  name: string,
  d: { pctDirecta: number; medianDirect: number | null; porAnio: YearAmount[]; referenciaReal: string | null },
  suppliers: { name: string; pct: number; named: boolean }[],
): string[] {
  const out: string[] = [];
  // El principal ya lo nombra el resumen: acá van los dos siguientes con ficha.
  const next = suppliers
    .slice(1)
    .filter((s) => s.named && s.pct >= 1)
    .slice(0, 2);
  if (next.length)
    out.push(
      `${next.length === 1 ? "Otro proveedor grande" : "Otros proveedores grandes"} de ${name} ${next.length === 1 ? "es" : "son"} ${joinList(next.map((s) => `${s.name} (${Math.round(s.pct)} %)`))}.`,
    );
  if (d.medianDirect !== null) {
    // Diferencias de menos de 3 puntos no se marcan: se dice que está en la mitad.
    const diff = d.pctDirecta - d.medianDirect;
    const where =
      Math.abs(diff) < 3
        ? "cerca de la mitad de los organismos"
        : diff > 0
          ? "más que la mitad de los organismos"
          : "menos que la mitad de los organismos";
    out.push(
      `${name} compra por contratación directa ${where}: ${Math.round(d.pctDirecta)} % de sus procesos, contra una mediana de ${Math.round(d.medianDirect)} % entre los organismos con ficha.`,
    );
  }
  const years = bestYear(name, d.porAnio, d.referenciaReal);
  if (years) out.push(years);
  return out;
}

/** Los organismos que le compran a un proveedor, con el nombre limpio y su parte del total (0 a 100). */
export const supplierBuyers = (d: Pick<ProveedorDetalle, "organismos" | "total">) =>
  d.total > 0 ? d.organismos.map((o) => ({ name: limpiarOrganismo(o.nombre), pct: (o.monto / d.total) * 100 })) : [];

/**
 * Los proveedores de un organismo, con su parte del total (0 a 100), en orden. Los que no tienen ficha (personas
 * humanas y empresas chicas) no se nombran en el texto: a las personas no se las perfila (docs/procesos/metodologia.md).
 */
export const agencySuppliers = (d: Pick<OrganismoDetalle, "proveedores" | "total">) =>
  d.total > 0 ? d.proveedores.map((s) => ({ name: supplierName(s.nombre), pct: (s.monto / d.total) * 100, named: s.slug !== null })) : [];

/** Nombre de un proveedor sin la puntuación rota de COMPR.AR: «DISTRIFAR S.A. .» → «DISTRIFAR S.A.», «COOP .FARMACEUTICA» → «COOP FARMACEUTICA». */
export const supplierName = (nombre: string) =>
  nombre
    .replace(/\s+\.(?=\s|$)/g, "")
    .replace(/\s\.(?=\S)/g, " ")
    .replace(/\.{2,}/g, ".")
    .replace(/\s+/g, " ")
    .trim();
