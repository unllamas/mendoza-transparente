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
import type { AgencyDetail, Funcionario, OrganismoDetalle, ProveedorDetalle } from "./types.ts";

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

/**
 * Quién es, cuánto cobra y qué declaró, en una oración con su nombre: es la descripción de la ficha y la respuesta a
 * «¿Quién es…?». Lo que no está publicado no se nombra (el sueldo faltante va en la tabla, con el pedido).
 */
export function officialSummary(
  p: Pick<Funcionario, "nombre" | "grupo" | "organismo" | "cargo" | "partido" | "bloque" | "mandatoHasta" | "ddjj" | "remuneracion">,
): string {
  const filiacion = p.partido ?? p.bloque;
  const quien = `${p.nombre} ${officialRole(p)}${filiacion ? ` (${filiacion})` : ""}${p.mandatoHasta ? `, con mandato hasta ${p.mandatoHasta}` : ""}`;
  // Solo lo que declaró: «(1 vehículo)», no «(0 inmuebles y 1 vehículo)».
  const items = p.ddjj
    ? [
        p.ddjj.inmuebles ? plural(p.ddjj.inmuebles, "inmueble", "inmuebles") : null,
        p.ddjj.rodados ? plural(p.ddjj.rodados, "vehículo", "vehículos") : null,
      ].filter(Boolean)
    : [];
  const extras = [
    p.remuneracion.length ? `cobra ${pesosText(p.remuneracion[0]!.monto)} brutos por mes` : null,
    p.ddjj
      ? `declaró inmuebles y vehículos a su nombre por ${pesosText(p.ddjj.totalBienes)} a valor fiscal${items.length ? ` (${items.join(" y ")})` : ""}`
      : null,
  ].filter(Boolean);
  if (extras.length === 2) return `${quien}, ${extras[0]} y ${extras[1]}.`;
  if (extras.length === 1) return `${quien}${p.mandatoHasta ? "," : ""} y ${extras[0]}.`;
  return `${quien}.`;
}

type ProfileOfficial = Pick<
  Funcionario,
  "nombre" | "grupo" | "organismo" | "partido" | "bloque" | "seccion" | "municipalities" | "elected" | "ddjj" | "agency" | "municipalBudget"
>;

/** «2026-T2» → «2.º trimestre de 2026». */
const quarterLabel = (period: string) => period.replace(/^(\d{4})-T(\d)$/, "$2.º trimestre de $1");

/** Con quiénes se compara una ficha: las personas del mismo cargo (misma cámara, intendentes, gabinete). */
export interface OfficialContext {
  /** Puesto de su patrimonio declarado entre los de su mismo cargo con declaración (1 = el más alto). */
  wealth: { rank: number; total: number; median: number } | null;
  /** Cuántos de su mismo cargo comparten su partido o bloque, y cuántos son en total. */
  affiliation: { same: number; total: number } | null;
}

/** Lo calcula una vez cada versión de la página (`scripts/paginas.ts` y la ficha en React) con la misma lista. */
export function officialContext(p: ProfileOfficial, people: ProfileOfficial[]): OfficialContext {
  const peers = people.filter((x) => x.grupo === p.grupo);
  const declared = peers.filter((x) => x.ddjj).map((x) => x.ddjj!.totalBienes);
  declared.sort((a, b) => b - a);
  const mid = declared.length >> 1;
  const median = declared.length % 2 ? declared[mid]! : (declared[mid - 1]! + declared[mid]!) / 2;
  const own = p.bloque ?? p.partido;
  return {
    wealth: p.ddjj && declared.length >= 5 ? { rank: declared.indexOf(p.ddjj.totalBienes) + 1, total: declared.length, median } : null,
    affiliation: own ? { same: peers.filter((x) => (x.bloque ?? x.partido) === own).length, total: peers.length } : null,
  };
}

/** Cómo se nombra a las personas de cada cargo al compararlas: «de los 45 diputados provinciales con declaración». */
const PEERS: Record<Funcionario["grupo"], string> = {
  intendentes: "intendentes",
  diputados_provincial: "diputados provinciales",
  senado_provincial: "senadores provinciales",
  diputados_nacional: "diputados nacionales por Mendoza",
  senado_nacional: "senadores nacionales por Mendoza",
  ejecutivo: "integrantes del gabinete",
};

const listJoin = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}` : (xs[0] ?? ""));

/**
 * Texto propio de la ficha, armado solo con sus datos (2 a 4 oraciones): qué departamentos representa, qué elecciones
 * ganó, cómo se compara su patrimonio con el de su cámara y cuántas bancas tiene su bloque. Cada oración nombra algo
 * que es solo de esa persona; si falta el dato, la oración no se escribe.
 */
export function officialProfile(p: ProfileOfficial, ctx: OfficialContext): string[] {
  const out: string[] = [];
  const legislator = p.grupo !== "intendentes" && p.grupo !== "ejecutivo";
  if (legislator && p.seccion && p.municipalities.length)
    out.push(
      `La banca de ${p.nombre} corresponde a la ${p.seccion.toLowerCase()}, que reúne ${p.municipalities.length === 1 ? "el departamento" : `${p.municipalities.length} departamentos`}: ${listJoin(p.municipalities.map((m) => m.name))}.`,
    );
  const elected = [...(p.elected ?? [])].sort((a, b) => a.date.localeCompare(b.date));
  if (elected.length)
    out.push(
      `Según las actas de la Junta Electoral, ganó ${elected.length === 1 ? "una elección" : `${nf.format(elected.length)} elecciones`}: ${listJoin(
        elected.map((e) => `${e.role.toLowerCase()} en ${e.date.slice(0, 4)} (${e.place}${e.party ? `, por ${e.party}` : ""})`),
      )}.`,
    );
  if (p.ddjj?.totalBienes && ctx.wealth)
    out.push(
      `Con ${pesosText(p.ddjj.totalBienes)} declarados, ${p.nombre} tiene el ${ctx.wealth.rank}.º patrimonio más alto de los ${nf.format(ctx.wealth.total)} ${PEERS[p.grupo]} con declaración publicada (la mitad declaró menos de ${pesosText(ctx.wealth.median)}).`,
    );
  // Lo que tiene a cargo: el organismo del Ejecutivo (personal y costo) o el gasto del municipio. Solo si el dato existe.
  const a = p.agency;
  if (a && (a.staff || a.annualCostReal)) {
    const parts = [
      a.staff && a.staffPeriod ? `liquidó ${nf.format(a.staff)} cargos de planta en el ${quarterLabel(a.staffPeriod)}` : null,
      a.annualCostReal
        ? `su personal costó ${pesosText(a.annualCostReal)} en el último año completo${a.reference ? `, a valores de ${a.reference}` : ""}`
        : null,
    ].filter(Boolean);
    out.push(`${a.name}, el organismo de ${p.nombre}, ${parts.join(" y ")}.`);
  }
  const b = p.municipalBudget;
  if (b)
    out.push(
      `La Municipalidad de ${b.name}, que gobierna ${p.nombre}, gastó ${pesosText(b.accrued)} ${b.partial ? `entre enero y ${b.cutoff}` : `en ${b.year}`}${b.perCapitaReal ? ` (${pesosText(b.perCapitaReal)} por habitante${b.reference ? `, a valores de ${b.reference}` : ""})` : ""}.`,
    );
  const own = p.bloque ?? p.partido;
  if (own && ctx.affiliation) {
    const { same, total } = ctx.affiliation;
    // En la Legislatura, las bancas de la cámara; en el Congreso y en los municipios, las de Mendoza.
    const provincial = p.grupo === "diputados_provincial" || p.grupo === "senado_provincial";
    out.push(
      provincial && same > 1
        ? `${own} tiene ${nf.format(same)} de las ${nf.format(total)} bancas de la ${p.organismo}, contando la de ${p.nombre}.`
        : same === 1
          ? `De los ${nf.format(total)} ${PEERS[p.grupo]}, solo ${p.nombre} es de ${own}.`
          : `De los ${nf.format(total)} ${PEERS[p.grupo]}, ${nf.format(same)} son de ${own}, como ${p.nombre}.`,
    );
  }
  return out;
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

/**
 * Lo que agrega la ficha de un organismo del Ejecutivo (/gobierno/<slug>): su puesto por personal y por costo entre
 * los organismos del informe de Responsabilidad Fiscal, y sus tres proveedores principales con ficha. Solo con datos
 * presentes; el mismo texto en el prerender y en React.
 */
export function governmentAgencyProfile(
  a: Pick<AgencyDetail, "name" | "staffRank" | "costRank" | "budget" | "teamTotal"> & {
    purchases: { topSuppliers: { name: string; amount: number; slug: string | null }[] } | null;
  },
): string[] {
  const out: string[] = [];
  if (a.staffRank && a.staffRank.of > 1)
    out.push(
      `${a.name} es el ${nf.format(a.staffRank.position)}.º organismo con más cargos de planta de los ${nf.format(a.staffRank.of)} del informe de Responsabilidad Fiscal${a.costRank ? ` y el ${nf.format(a.costRank.position)}.º en costo del personal` : ""}.`,
    );
  // Cargos ocupados según la Ley de Presupuesto: el último año aprobado contra el primero de la serie, y el proyecto.
  const approved = a.budget.filter((b) => !b.project);
  const last = approved.at(-1);
  const first = approved[0];
  const project = a.budget.find((b) => b.project);
  if (last)
    out.push(
      `La Ley de Presupuesto ${last.year} le asigna a ${a.name} ${nf.format(last.positions)} cargos ocupados${first && first.year < last.year ? `, contra ${nf.format(first.positions)} en ${first.year}` : ""}${project ? `; el proyecto ${project.year} prevé ${nf.format(project.positions)}` : ""}.`,
    );
  if (a.teamTotal >= 2)
    out.push(
      `La Oficina de Ética Pública registra ${nf.format(a.teamTotal)} personas de ${a.name} obligadas a presentar declaración jurada.`,
    );
  const top = (a.purchases?.topSuppliers ?? []).filter((s) => s.slug).slice(0, 3);
  if (top.length)
    out.push(
      `${top.length === 1 ? "Su principal proveedor" : "Sus principales proveedores"} en COMPR.AR ${top.length === 1 ? "es" : "son"} ${joinList(top.map((s) => `${s.name} (${pesosText(s.amount)})`))}.`,
    );
  return out;
}
