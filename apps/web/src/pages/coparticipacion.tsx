import { Alert } from "@mt/ui/components/alert";
import { Button } from "@mt/ui/components/base/buttons/button";
import { listRowVariants, listVariants, tileVariants } from "@mt/ui/components/card";
import { PageHeader, Section } from "@mt/ui/components/section";
import { StatTile } from "@mt/ui/components/stat-tile";
import { cx } from "@mt/ui/lib/cx";
import { RiArrowRightSLine, RiCoinsLine, RiMapPinLine, RiUserLine } from "@remixicon/react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { formatMoneda } from "@/celdas.ts";
import { LineChart } from "@/charts/line-chart.tsx";
import { MapaMendoza } from "@/charts/mapa.tsx";
import { FuentesOficiales } from "@/components/official-sources.tsx";
import { SectionAnswer } from "@/components/section-answer.tsx";
import { ShareButton } from "@/components/share-button.tsx";
import { GOBIERNOS } from "@/gobiernos.ts";
import { formatNumber } from "@/lib.ts";
import { revenueShareAnswer } from "@/section-answers.ts";
import { slug } from "@/slug.ts";
import type { CoparticipacionTema } from "@/types.ts";
import { useUrlText } from "@/url-state.ts";

const route = getRouteApi("/coparticipacion");

const pesos = (v: number) => `$ ${formatNumber(Math.round(v))}`;
const FUENTE = "https://sitios.mendoza.gob.ar/haciendayfinanzas/participacion-municipal/";

export function CoparticipacionPage() {
  const { tema, mapa } = route.useLoaderData();
  const [selSlug, setSelSlug] = useUrlText("departamento");
  const sel = tema.municipios.find((m) => slug(m.municipio) === selSlug)?.municipio ?? null;
  const setSel = (name: string | null) => setSelSlug(name && slug(name));
  const ranking = [...tema.municipios].sort((a, b) => b.perCapita - a.perCapita);
  const provincial = tema.provincia.find((p) => p.anio === tema.anioCompleto)!;
  const municipio = ranking.find((m) => m.municipio === sel);

  return (
    <div className="flex flex-col gap-12">
      <PageHeader action={<ShareButton />} icon={RiCoinsLine} topic="Coparticipación" title="¿Cuánta plata reciben los municipios?">
        La provincia reparte entre los 18 municipios una parte de lo que recauda y de lo que le manda Nación (coparticipación). Todo está en
        pesos de {tema.referencia}, para que se pueda comparar entre años.
      </PageHeader>
      <SectionAnswer item={revenueShareAnswer(tema)} />
      <div className="grid gap-3 md:grid-cols-3">
        <StatTile
          icon={RiCoinsLine}
          label={`Repartido en ${tema.anioCompleto}`}
          value={formatMoneda(tema.totalReal, "ARS")}
          note={`En pesos de ${tema.referencia}`}
        />
        <StatTile
          icon={RiUserLine}
          label="Promedio por habitante"
          value={provincial.perCapita ? pesos(provincial.perCapita) : "—"}
          note={`Toda la provincia, ${tema.anioCompleto}`}
        />
        <StatTile
          icon={RiMapPinLine}
          label="Recibe más por habitante"
          value={ranking[0]!.municipio}
          note={`${pesos(ranking[0]!.perCapita)} por habitante`}
        />
      </div>

      <Section id="por-habitante" title={`Por habitante, ${tema.anioCompleto}`}>
        <div className="grid items-start gap-8 lg:grid-cols-2">
          <MapaMendoza
            mapa={mapa}
            valores={Object.fromEntries(tema.municipios.map((m) => [m.municipio, m.perCapita]))}
            formatValue={pesos}
            seleccionado={sel}
            onSelect={setSel}
            leyenda={`Pesos por habitante en ${tema.anioCompleto} (de ${tema.referencia})`}
          />
          {municipio ? (
            <DetalleMunicipio tema={tema} municipio={municipio} puesto={ranking.indexOf(municipio) + 1} onClose={() => setSel(null)} />
          ) : (
            <ol className={listVariants()}>
              {ranking.map((m, i) => (
                <li key={m.municipio}>
                  <button
                    type="button"
                    onClick={() => setSel(m.municipio)}
                    className={cx(listRowVariants(), "grid grid-cols-[1.5rem_1fr_auto_1rem] text-body-regular")}
                  >
                    <span className="text-text-tertiary tabular-nums">{i + 1}</span>
                    <span>{m.municipio}</span>
                    <span className="tabular-nums text-text-secondary">{pesos(m.perCapita)}</span>
                    <RiArrowRightSLine className="size-4 text-text-link" aria-hidden />
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
        <Alert variant="note" title="Por qué los municipios chicos reciben más por habitante">
          Una parte del reparto es fija o se distribuye en partes iguales, sin importar cuánta gente vive en cada uno.
        </Alert>
      </Section>

      <Section id="por-anio" title={`Total repartido por año, en millones de pesos de ${tema.referencia}`}>
        <div className={cx(tileVariants())}>
          <LineChart
            data={tema.provincia.filter((p) => !p.parcial).map((p) => ({ fecha: `${p.anio}-01-01`, valor: p.real / 1e6 }))}
            bands={GOBIERNOS.map((g) => ({ desde: g.desde, hasta: g.hasta, label: g.nombre }))}
            formatValue={(v) => `$ ${formatNumber(Math.round(v))} M`}
            formatAxis={(v) => formatNumber(v)}
            formatDate={(f) => f.slice(0, 4)}
            ariaLabel="Coparticipación total a municipios por año, en pesos de hoy"
          />
        </div>
      </Section>

      <p className="text-body-regular text-text-tertiary text-pretty">
        Cómo lo calculamos: montos anuales de{" "}
        <a href={FUENTE} className="underline hover:text-text-primary">
          participación municipal (Ministerio de Hacienda)
        </a>
        , llevados a pesos de {tema.referencia} con el IPC nacional de INDEC (promedio de cada año) y divididos por la proyección de
        población de INDEC. Entre 2007 y 2015 el IPC oficial subestimó la inflación, así que los montos de esos años quedan algo inflados.
        Datos completos en{" "}
        <Link to="/datos/$fuente" params={{ fuente: "hacienda-participacion-municipal" }} className="underline hover:text-text-primary">
          Datos › Coparticipación
        </Link>
        .
      </p>

      <FuentesOficiales ids={["hacienda-participacion-municipal", "indices", "poblacion"]} />
    </div>
  );
}

function DetalleMunicipio({
  tema,
  municipio: m,
  puesto,
  onClose,
}: {
  tema: CoparticipacionTema;
  municipio: CoparticipacionTema["municipios"][number];
  puesto: number;
  onClose: () => void;
}) {
  const serie = m.serie.filter((p) => p.perCapita !== null && !p.parcial);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <span className="flex min-w-0 flex-col gap-0.5">
          <h3 className="truncate text-title-2-semibold tracking-tight">{m.municipio}</h3>
          <Link
            to="/municipios/$slug"
            params={{ slug: slug(m.municipio) }}
            className="text-body-regular whitespace-nowrap text-text-link hover:underline"
          >
            Ver todo sobre {m.municipio} ›
          </Link>
        </span>
        <Button variant="secondary" onClick={onClose}>
          Ver ranking
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <StatTile label="Por habitante" value={pesos(m.perCapita)} note={`Puesto ${puesto} de 18`} />
        <StatTile label="Total del año" value={`$ ${formatNumber(Math.round(m.real / 1e6))} M`} note={String(tema.anioCompleto)} />
      </div>
      <p className="text-body-regular text-text-secondary">{formatNumber(m.poblacion)} habitantes (proyección INDEC).</p>
      <div className="flex flex-col gap-2">
        <span className="text-body-medium">Por habitante, en pesos de {tema.referencia}</span>
        <div className={tileVariants({ size: "sm" })}>
          <LineChart
            data={serie.map((p) => ({ fecha: `${p.anio}-01-01`, valor: p.perCapita! }))}
            formatValue={pesos}
            formatAxis={(v) => (v >= 1e6 ? `${formatNumber(v / 1e6)} M` : `${formatNumber(v / 1e3)} mil`)}
            formatDate={(f) => f.slice(0, 4)}
            height={200}
            ariaLabel={`Coparticipación por habitante de ${m.municipio}`}
          />
        </div>
      </div>
    </div>
  );
}
