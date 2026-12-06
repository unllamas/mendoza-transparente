import { describe, expect, test } from "bun:test";
import { tituloSinElipsis } from "./seo.ts";

describe("tituloSinElipsis", () => {
  test("si entra, no lo toca", () => {
    expect(tituloSinElipsis("Ley 9.724: Venta en subasta", 60)).toBe("Ley 9.724: Venta en subasta");
  });

  test("corta por palabra, sin «…» y sin dejar una preposición colgando", () => {
    const t = tituloSinElipsis("Ley 9.736: Irrigación expropia un terreno en Corralitos para tratar efluentes", 60);
    expect(t).toBe("Ley 9.736: Irrigación expropia un terreno en Corralitos");
    expect(t.length).toBeLessThanOrEqual(60);
    expect(t).not.toEndWith("…");
  });

  test("prefiere cortar en la coma y saca la puntuación final", () => {
    expect(tituloSinElipsis("Deuda pública provincial, stock vigente y tableros trimestrales", 30)).toBe("Deuda pública provincial");
  });
});
