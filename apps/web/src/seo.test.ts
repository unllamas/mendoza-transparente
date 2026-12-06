import { describe, expect, test } from "bun:test";
import { descripcionSinElipsis, tituloSinElipsis } from "./seo.ts";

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

describe("descripcionSinElipsis", () => {
  test("suma oraciones en orden, no saltea ninguna y completa con la alternativa que entra", () => {
    expect(
      descripcionSinElipsis(
        ["Primera oración corta. Segunda oración que no entra en el límite.", ["Alternativa larga que no entra.", "Corta."]],
        40,
      ),
    ).toBe("Primera oración corta. Corta.");
  });

  test("si la primera oración no entra, la corta antes de la enumeración y cierra con punto", () => {
    expect(descripcionSinElipsis(["Una oración larga que enumera: uno, dos, tres, cuatro y cinco cosas."], 40)).toBe(
      "Una oración larga que enumera.",
    );
  });
});
