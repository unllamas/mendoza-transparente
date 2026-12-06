/** /acerca-de: quién hace Mendoza Transparente, con qué criterio y cómo se sostiene. La guía de uso sigue en /como-leer. */

import { buttonClassName } from "@mt/ui/components/base/buttons/button";
import { PageHeader, Section } from "@mt/ui/components/section";
import { RiArrowRightLine, RiBugLine, RiExternalLinkLine, RiGithubLine, RiInformationLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";

import { ABOUT_POINTS, REPO_URL } from "@/about.ts";
import { WithBreadcrumbs } from "@/components/breadcrumbs.tsx";
import { ShareButton } from "@/components/share-button.tsx";

export function AboutPage() {
  const [intro, ...points] = ABOUT_POINTS;
  return (
    <div className="flex max-w-3xl flex-col gap-12">
      <WithBreadcrumbs items={[]} current={{ label: "Acerca de", icon: RiInformationLine }}>
        <PageHeader action={<ShareButton />} title="Acerca de Mendoza Transparente">
          {intro!.text}
        </PageHeader>
      </WithBreadcrumbs>

      {points.map((p) => (
        <Section key={p.id} id={p.id} title={p.title}>
          <p className="-mt-2 text-body-regular text-text-secondary text-pretty">{p.text}</p>
        </Section>
      ))}

      <div className="flex flex-wrap gap-3">
        <Link to="/participar" search={{ tipo: "error", pagina: "/acerca-de" }} className={buttonClassName({ variant: "secondary" })}>
          <RiBugLine className="size-5" aria-hidden /> Escribinos
        </Link>
        <a href={REPO_URL} target="_blank" rel="noopener" className={buttonClassName({ variant: "secondary" })}>
          <RiGithubLine className="size-5" aria-hidden /> Código en GitHub <RiExternalLinkLine className="size-4" aria-hidden />
        </a>
      </div>

      <Section id="mas" title="Más sobre el proyecto">
        <ul className="-mt-2 flex flex-col gap-2 text-body-regular">
          <li>
            <Link to="/fuentes" hash="metodologia" className="inline-flex items-center gap-1 text-text-link hover:underline">
              De dónde sale cada dato y cómo se procesa <RiArrowRightLine className="size-3.5" aria-hidden />
            </Link>
          </li>
          <li>
            <Link to="/como-leer" className="inline-flex items-center gap-1 text-text-link hover:underline">
              Cómo usar el sitio y glosario <RiArrowRightLine className="size-3.5" aria-hidden />
            </Link>
          </li>
        </ul>
      </Section>
    </div>
  );
}
