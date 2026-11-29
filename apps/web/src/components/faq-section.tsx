/**
 * Preguntas frecuentes visibles de una página: la pregunta como título y la respuesta con un dato, primero.
 * Son las mismas que van en el JSON-LD `FAQPage` del HTML prerenderizado: Google no acepta preguntas en los datos
 * estructurados que la página no muestra (docs/procesos/web.md, «SEO y GEO»).
 *
 * Lo informativo va plano sobre el gris; solo el link final de una respuesta se toca.
 */
import { listRowVariants, listVariants } from "@mt/ui/components/card";
import { Section } from "@mt/ui/components/section";
import { cx } from "@mt/ui/lib/cx";
import { Link } from "@tanstack/react-router";
import type { FaqItem } from "@/faq.ts";

export function FaqSection({ items, trackId }: { items: FaqItem[]; trackId: string }) {
  if (!items.length) return null;
  return (
    <Section id="preguntas" title="Preguntas frecuentes">
      <ul className={listVariants()}>
        {items.map((q) => (
          <li key={q.question} className={cx(listRowVariants({ interactive: false }), "flex-col items-start gap-1")}>
            <h3 className="text-body-medium text-pretty">{q.question}</h3>
            <p className="text-body-regular text-pretty text-text-secondary">
              {q.answer}
              {q.link && (
                <>
                  {" "}
                  <Link
                    to={q.link.href}
                    search={q.link.search as never}
                    data-track={trackId}
                    data-track-target={q.link.href}
                    className="font-medium whitespace-nowrap text-text-link hover:underline"
                  >
                    {q.link.label} ›
                  </Link>
                </>
              )}
            </p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
