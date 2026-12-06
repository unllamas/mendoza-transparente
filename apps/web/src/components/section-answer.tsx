/**
 * La pregunta que responde una sección y su respuesta con el dato, debajo del encabezado: la misma que el HTML
 * prerenderizado muestra como `<h2>` y que va en el `FAQPage` (src/section-answers.ts).
 */
import type { FaqItem } from "@/faq.ts";

export function SectionAnswer({ item }: { item: FaqItem }) {
  return (
    <div className="flex max-w-2xl flex-col gap-1">
      <h2 className="text-headline-semibold text-pretty">{item.question}</h2>
      <p className="text-body-regular text-pretty text-text-secondary">{item.answer}</p>
    </div>
  );
}
