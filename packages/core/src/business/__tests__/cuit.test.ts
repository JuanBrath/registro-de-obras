import { describe, expect, it } from "vitest";
import { cuitValido } from "../cuit.js";

describe("cuitValido", () => {
  it("acepta un CUIT correcto, con o sin guiones", () => {
    expect(cuitValido("20-12345678-6")).toBe(true);
    expect(cuitValido("20123456786")).toBe(true);
  });

  it("rechaza dígito verificador errado, largo distinto o letras", () => {
    expect(cuitValido("20-12345678-5")).toBe(false);
    expect(cuitValido("20-1234567-6")).toBe(false);
    expect(cuitValido("AB-12345678-6")).toBe(false);
  });
});
