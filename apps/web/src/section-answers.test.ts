import { describe, expect, test } from "bun:test";
import { dataAnswer, roleAnswer } from "./section-answers.ts";

describe("roleAnswer", () => {
  test("cuenta las bancas por bloque, de la más grande a la más chica", () => {
    const senator = (nombre: string, bloque: string) => ({ nombre, cargo: "Senador", partido: null, bloque, party: null });
    expect(roleAnswer("senado_nacional", [senator("A", "Bloque X"), senator("B", "Bloque X"), senator("C", "Bloque Y")])).toEqual({
      question: "¿Quiénes son los senadores nacionales por Mendoza?",
      answer: "Mendoza tiene 3 bancas en el Senado de la Nación, como todas las provincias: 2 de Bloque X y 1 de Bloque Y.",
    });
  });
});

describe("dataAnswer", () => {
  test("la pregunta genérica no lleva la aclaración entre paréntesis y la respuesta dice qué se descarga", () => {
    expect(
      dataAnswer({ id: "indices", nombre: "Inflación (IPC) y tipo de cambio", organismo: "INDEC" }, [{ rowCount: 500 }, { rowCount: 271 }]),
    ).toEqual({
      question: "¿Qué datos hay sobre inflación y tipo de cambio?",
      answer: "Los publica INDEC. Acá se descargan en CSV (2 tablas, 771 filas), con su diccionario.",
    });
  });
});
