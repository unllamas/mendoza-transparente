/**
 * Una pregunta frecuente con su respuesta. La arman los módulos de resumen (`chamber-summary.ts`,
 * `municipality-summary.ts`) y la usan las dos versiones de la página: el HTML prerenderizado con su `FAQPage`
 * (`scripts/paginas.ts`) y `FaqSection` en React.
 */
export interface FaqItem {
  question: string;
  /** La respuesta empieza por el dato: es lo que copian los buscadores y los motores de IA. */
  answer: string;
  /** Link opcional al final de la respuesta. */
  link?: { href: string; label: string; search?: Record<string, string> };
}

/** Pares pregunta-respuesta para el JSON-LD `FAQPage` y el HTML prerenderizado. */
export const faqPairs = (items: FaqItem[]): [string, string][] => items.map((q) => [q.question, q.answer]);
