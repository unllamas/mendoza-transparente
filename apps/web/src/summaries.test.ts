import { describe, expect, test } from "bun:test";
import {
  agencyProfile,
  agencySummary,
  agencySuppliers,
  governmentAgencyProfile,
  officialContext,
  officialPlace,
  officialProfile,
  officialSummary,
  supplierBuyers,
  supplierProfile,
  supplierSummary,
} from "./summaries.ts";

const official = {
  nombre: "Ana Pérez",
  grupo: "diputados_provincial",
  organismo: "Cámara de Diputados de Mendoza",
  cargo: "Diputado/a provincial",
  partido: null,
  bloque: "Bloque Uno",
  mandatoHasta: "2027",
  ddjj: null,
  remuneracion: [],
} as unknown as Parameters<typeof officialSummary>[0];

describe("officialSummary", () => {
  test("los cargos con barra se dicen por la cámara, sin escribir el género con barra", () => {
    expect(officialSummary(official)).toBe("Ana Pérez integra la Cámara de Diputados de Mendoza (Bloque Uno), con mandato hasta 2027.");
  });

  test("el Senado de la Nación lleva «el»", () => {
    const s = officialSummary({ ...official, grupo: "senado_nacional", organismo: "Senado de la Nación", cargo: "Senador/a nacional" });
    expect(s).toStartWith("Ana Pérez integra el Senado de la Nación");
  });

  test("los cargos del Ejecutivo suman «de Mendoza» y solo nombran lo que se declaró", () => {
    const s = officialSummary({
      ...official,
      grupo: "ejecutivo",
      organismo: "Ministerio de Producción",
      cargo: "Ministro de Producción",
      bloque: null,
      mandatoHasta: null,
      ddjj: { totalBienes: 41_700_000, inmuebles: 0, rodados: 1 } as never,
      remuneracion: [{ concepto: "Sueldo", monto: 6_100_000, periodo: "oct 2026", fuenteUrl: "" }],
    });
    expect(s).toBe(
      "Ana Pérez es ministro de Producción de Mendoza, cobra $ 6,1 millones brutos por mes y declaró inmuebles y vehículos a su nombre por $ 41,7 millones a valor fiscal (1 vehículo).",
    );
  });

  test("los cargos de la cámara nombran cuál", () => {
    const s = officialSummary({
      ...official,
      grupo: "senado_provincial",
      organismo: "Cámara de Senadores de Mendoza",
      cargo: "presidente provisional de la cámara",
    });
    expect(s).toStartWith("Ana Pérez es presidente provisional de la Cámara de Senadores de Mendoza (Bloque Uno)");
  });
});

describe("officialProfile", () => {
  const person = (nombre: string, total: number | null, bloque = "Bloque Uno") =>
    ({
      ...official,
      nombre,
      bloque,
      seccion: "Primera sección electoral",
      municipalities: [
        { slug: "capital", name: "Capital" },
        { slug: "lavalle", name: "Lavalle" },
      ],
      elected: [{ date: "2023-09-24", role: "Diputación provincial", place: "Primera sección electoral", party: bloque }],
      ddjj: total === null ? null : { totalBienes: total, inmuebles: 1, rodados: 0 },
    }) as unknown as Parameters<typeof officialProfile>[0];
  const people = [
    person("Ana Pérez", 30e6),
    person("Beto Gómez", 10e6),
    person("Carla Ruiz", 50e6, "Bloque Dos"),
    person("Dante Sosa", 20e6),
    person("Eva Luna", 40e6),
    person("Fede Díaz", null),
  ];

  test("compara con su cámara y nombra solo lo de esa persona", () => {
    const ana = people[0]!;
    expect(officialProfile(ana, officialContext(ana, people))).toEqual([
      "La banca de Ana Pérez corresponde a la primera sección electoral, que reúne 2 departamentos: Capital y Lavalle.",
      "Según las actas de la Junta Electoral, ganó una elección: diputación provincial en 2023 (Primera sección electoral, por Bloque Uno).",
      "Con $ 30 millones declarados, Ana Pérez tiene el 3.º patrimonio más alto de los 5 diputados provinciales con declaración publicada (la mitad declaró menos de $ 30 millones).",
      "Bloque Uno tiene 5 de las 6 bancas de la Cámara de Diputados de Mendoza, contando la de Ana Pérez.",
    ]);
  });

  test("si falta un dato, la oración no se escribe", () => {
    const fede = { ...people[5]!, seccion: null, municipalities: [], elected: [] } as unknown as Parameters<typeof officialProfile>[0];
    expect(officialProfile(fede, officialContext(fede, people))).toEqual([
      "Bloque Uno tiene 5 de las 6 bancas de la Cámara de Diputados de Mendoza, contando la de Fede Díaz.",
    ]);
  });
});

describe("officialProfile: lo que tiene a cargo", () => {
  const base = { ...official, grupo: "ejecutivo", bloque: null, seccion: null, municipalities: [], elected: [] };
  const ctx = { wealth: null, affiliation: null };

  test("el organismo del Ejecutivo, con personal y costo", () => {
    const p = {
      ...base,
      agency: {
        slug: "produccion",
        name: "Ministerio de Producción",
        staff: 219,
        staffPeriod: "2026-T2",
        annualCostReal: 9.2e9,
        reference: "sep 2026",
      },
    } as unknown as Parameters<typeof officialProfile>[0];
    expect(officialProfile(p, ctx)).toEqual([
      "Ministerio de Producción, el organismo de Ana Pérez, liquidó 219 cargos de planta en el 2.º trimestre de 2026 y su personal costó $ 9,2 mil millones en el último año completo, a valores de sep 2026.",
    ]);
  });

  test("el presupuesto del municipio, con el corte si el año sigue en curso", () => {
    const p = {
      ...base,
      grupo: "intendentes",
      municipalBudget: {
        slug: "lavalle",
        name: "Lavalle",
        year: 2026,
        partial: true,
        cutoff: "junio de 2026",
        accrued: 15.2e9,
        perCapitaReal: 346_149,
        reference: "sep 2026",
      },
    } as unknown as Parameters<typeof officialProfile>[0];
    expect(officialProfile(p, ctx)).toEqual([
      "La Municipalidad de Lavalle, que gobierna Ana Pérez, gastó $ 15,2 mil millones entre enero y junio de 2026 ($ 346.149 por habitante, a valores de sep 2026).",
    ]);
  });

  test("sin organismo ni presupuesto, o con el organismo sin cifras, no se escribe nada", () => {
    const p = { ...base, agency: { slug: "x", name: "Secretaría X" } } as unknown as Parameters<typeof officialProfile>[0];
    expect(officialProfile(p, ctx)).toEqual([]);
  });
});

describe("supplierSummary", () => {
  test("monto, procesos, años, quién es y quién le compra más", () => {
    expect(
      supplierSummary({
        name: "ACME S.A.",
        total: 544_300_000,
        processes: 8,
        first: "2022-08-09",
        last: "2025-04-11",
        companyType: "S.A.",
        place: "San Rafael, Mendoza",
        activity: "Construcción",
        mainBuyer: { name: "Vialidad", pct: 64.6 },
      }),
    ).toBe(
      "ACME S.A. ganó $ 544,3 millones en contrataciones con el Estado de Mendoza en 8 procesos entre 2022 y 2025. Es una S.A. de San Rafael, Mendoza (construcción). Su principal comprador es Vialidad (65 % del total).",
    );
  });

  test("un solo año y sin datos de la empresa", () => {
    expect(
      supplierSummary({
        name: "X",
        total: 1_000,
        processes: 1,
        first: "2024-01-01",
        last: "2024-05-01",
        companyType: null,
        place: null,
        activity: null,
      }),
    ).toBe("X ganó $ 1.000 en contrataciones con el Estado de Mendoza en 1 proceso en 2024.");
  });
});

describe("agencySummary", () => {
  test("sin proveedor principal no lo nombra", () => {
    expect(
      agencySummary({ name: "Hospital", total: 37.5e9, processes: 5705, pctDirect: 84.2, pctOneOffer: 20.6, mainSupplier: null }),
    ).toBe(
      "Hospital adjudicó $ 37,5 mil millones en 5.705 procesos de compra. El 84 % fueron contrataciones directas y el 21 % recibió una sola oferta.",
    );
  });
});

describe("officialPlace", () => {
  test("los cargos con barra se dicen por la cámara, para el H1 sin «diputado/a»", () => {
    expect(officialPlace(official)).toBe("integrante de la Cámara de Diputados de Mendoza");
    expect(officialPlace({ ...official, organismo: "Senado de la Nación", cargo: "Senador/a nacional" })).toBe(
      "integrante del Senado de la Nación",
    );
  });

  test("los demás cargos quedan como los escribe la fuente, en minúscula", () => {
    expect(officialPlace({ ...official, grupo: "ejecutivo", organismo: "Ministerio de Producción", cargo: "Ministro de Producción" })).toBe(
      "ministro de Producción",
    );
  });
});

describe("supplierProfile", () => {
  test("compradores con su parte, años, puesto y contratación directa", () => {
    const d = {
      procesos: 10,
      directas: 4,
      rank: { position: 3, of: 50 },
      porAnio: [
        { anio: 2023, monto: 1e6, real: 3e6 },
        { anio: 2024, monto: 0, real: 0 },
        { anio: 2025, monto: 2e6, real: 2.5e6 },
      ],
      referenciaReal: "sep 2026",
    };
    const buyers = supplierBuyers({
      total: 3e6,
      organismos: [
        { nombre: "1-08-75 - Hospital Central", monto: 2e6, procesos: 5 },
        { nombre: "Dcción. Gral. de Escuelas", monto: 1e6, procesos: 5 },
      ],
    });
    expect(supplierProfile("ACME S.A.", d, buyers)).toEqual([
      "Sus principales compradores son Hospital Central (67 %) y Dirección General de Escuelas (33 %).",
      "ACME S.A. tuvo adjudicaciones en 2 de los años entre 2023 y 2025; el de más monto fue 2023, con $ 3 millones a valores de sep 2026.",
      "ACME S.A. es la 3.ª empresa por monto adjudicado entre las 50 que le vendieron al Estado de Mendoza.",
      "De los 10 procesos que ganó ACME S.A., 4 fueron contrataciones directas (40 %).",
    ]);
  });
});

describe("agencyProfile", () => {
  test("no nombra a quien no tiene ficha (las personas no se perfilan) y compara con la mediana", () => {
    const o = {
      pctDirecta: 80,
      medianDirect: 44,
      porAnio: [{ anio: 2025, monto: 1, real: 1 }],
      referenciaReal: null,
      total: 100,
      proveedores: [
        { cuit: "1", nombre: "Uno S.A.", monto: 30, procesos: 1, slug: "uno" },
        { cuit: "2", nombre: "Persona Humana", monto: 20, procesos: 1, slug: null },
        { cuit: "3", nombre: "Dos S.R.L. .", monto: 10, procesos: 1, slug: "dos" },
      ],
    };
    expect(agencyProfile("Hospital X", o, agencySuppliers(o))).toEqual([
      "Otro proveedor grande de Hospital X es Dos S.R.L. (10 %).",
      "Hospital X compra por contratación directa más que la mitad de los organismos: 80 % de sus procesos, contra una mediana de 44 % entre los organismos con ficha.",
    ]);
  });
});

describe("governmentAgencyProfile", () => {
  test("puesto, presupuesto, equipo y proveedores con ficha", () => {
    expect(
      governmentAgencyProfile({
        name: "Caja X",
        staffRank: { position: 20, of: 21 },
        costRank: { position: 19, of: 21 },
        budget: [
          { year: 2020, positions: 17, vacancies: null, project: false },
          { year: 2026, positions: 23, vacancies: 1, project: false },
          { year: 2027, positions: 20, vacancies: 2, project: true },
        ],
        teamTotal: 7,
        purchases: {
          topSuppliers: [
            { name: "Uno S.A.", amount: 385_679, slug: "uno" },
            { name: "Persona", amount: 1_000, slug: null },
          ],
        },
      }),
    ).toEqual([
      "Caja X es el 20.º organismo con más cargos de planta de los 21 del informe de Responsabilidad Fiscal y el 19.º en costo del personal.",
      "La Ley de Presupuesto 2026 le asigna a Caja X 23 cargos ocupados, contra 17 en 2020; el proyecto 2027 prevé 20.",
      "La Oficina de Ética Pública registra 7 personas de Caja X obligadas a presentar declaración jurada.",
      "Su principal proveedor en COMPR.AR es Uno S.A. ($ 385.679).",
    ]);
  });

  test("sin datos no escribe nada", () => {
    expect(governmentAgencyProfile({ name: "Y", staffRank: null, costRank: null, budget: [], teamTotal: 1, purchases: null })).toEqual([]);
  });
});
