import { describe, expect, it } from "vitest";
import {
  armarPlan,
  estadoPagoSegunPagos,
  repartirEnCuotas,
  resumirPagos,
  vencimientoDeCuota,
  type PagoVenta,
  type ParametrosPlan,
} from "../pagos.js";

const params: ParametrosPlan = {
  valorVenta: 1000,
  moneda: "USD",
  modalidad: "cuotas",
  cantidadCuotas: 3,
  recargoPorcentaje: null,
  primerVencimiento: "2027-01-31",
  frecuencia: "mensual",
  medio: "tarjeta_credito",
};
const igual = (p: PagoVenta) => p;
const sena: PagoVenta = {
  tipo: "sena",
  vencimiento: null,
  monto: 100,
  moneda: "USD",
  equivalente: null,
  medio: "efectivo",
  cobrado: true,
  fechaCobro: "2026-12-31",
  referencia: null,
};
const resumen = (pagos: PagoVenta[], extra = {}) =>
  resumirPagos(pagos, { valorVenta: 1000, moneda: "USD", modalidad: "cuotas", recargoPorcentaje: null, ...extra }, "2027-02-15");

describe("plan de pagos", () => {
  it("reparte sin perder centavos", () => {
    expect(repartirEnCuotas(1000, 3)).toEqual([333.33, 333.33, 333.34]);
    expect(repartirEnCuotas(0, 2)).toEqual([0, 0]);
  });

  it("los vencimientos mensuales no se corren a otro mes", () => {
    expect([0, 1, 2, 12].map((i) => vencimientoDeCuota("2027-01-31", i, "mensual"))).toEqual([
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
      "2028-01-31",
    ]);
    expect(vencimientoDeCuota("2026-12-25", 1, "semanal")).toBe("2027-01-01");
    expect(vencimientoDeCuota("2026-12-25", 1, "quincenal")).toBe("2027-01-09");
  });

  it("abre un registro por cuota sobre lo que queda después de la seña", () => {
    const plan = armarPlan([sena], params, igual);
    expect(plan.map((p) => [p.tipo, p.monto, p.vencimiento])).toEqual([
      ["sena", 100, null],
      ["cuota", 300, "2027-01-31"],
      ["cuota", 300, "2027-02-28"],
      ["cuota", 300, "2027-03-31"],
    ]);
    expect(plan[1].medio).toBe("tarjeta_credito");
  });

  it("el recargo se aplica solo a lo financiado", () => {
    const plan = armarPlan([sena], { ...params, recargoPorcentaje: 10 }, igual);
    expect(plan.slice(1).map((p) => p.monto)).toEqual([330, 330, 330]);
    expect(resumen(plan, { recargoPorcentaje: 10 })).toMatchObject({ total: 1090, saldo: 990, diferencia: 0 });
  });

  it("al cambiar la cantidad respeta las cuotas ya cobradas", () => {
    const plan = armarPlan([], { ...params, cantidadCuotas: 4 }, igual);
    plan[0] = { ...plan[0], cobrado: true, fechaCobro: "2027-01-30" };
    const seis = armarPlan(plan, { ...params, cantidadCuotas: 6 }, igual);
    expect(seis.map((p) => p.monto)).toEqual([250, 150, 150, 150, 150, 150]);
    const una = armarPlan(seis, { ...params, cantidadCuotas: 2 }, igual);
    expect(una.map((p) => [p.monto, p.cobrado])).toEqual([[250, true], [750, false]]);
  });

  it("al contado hay un pago por el saldo, y no toca los que se partieron a mano", () => {
    const contado = { ...params, modalidad: "contado" as const };
    const uno = armarPlan([sena], contado, igual);
    expect(uno.map((p) => [p.tipo, p.monto])).toEqual([["sena", 100], ["pago", 900]]);
    const partido = [...uno.slice(0, 1), { ...uno[1], monto: 500 }, { ...uno[1], monto: 400 }];
    expect(armarPlan(partido, contado, igual)).toEqual(partido);
  });

  it("pasar de cuotas a contado conserva lo cobrado y deja el resto en un pago", () => {
    const plan = armarPlan([], params, igual);
    plan[0] = { ...plan[0], cobrado: true };
    const contado = armarPlan(plan, { ...params, modalidad: "contado" }, igual);
    expect(contado.map((p) => [p.tipo, p.monto, p.cobrado])).toEqual([["pago", 333.33, true], ["pago", 666.67, false]]);
  });

  it("un pago en otra moneda cuenta por su equivalencia", () => {
    const enPesos: PagoVenta = { ...sena, monto: 150000, moneda: "ARS", equivalente: 100 };
    expect(armarPlan([enPesos], params, igual)[1].monto).toBe(300);
    expect(resumen([enPesos]).cobrado).toBe(100);
  });

  it("resume y deduce el estado", () => {
    const plan = armarPlan([sena], params, igual);
    const r = resumen(plan);
    expect(r).toMatchObject({ total: 1000, cobrado: 100, saldo: 900, diferencia: 0, cuotas: 3, cuotasCobradas: 0, vencidos: 1, proximoVencimiento: "2027-01-31" });
    expect(estadoPagoSegunPagos(plan, "cuotas", r)).toBe("en_cuotas");
    const todo = plan.map((p) => ({ ...p, cobrado: true }));
    expect(estadoPagoSegunPagos(todo, "cuotas", resumen(todo))).toBe("pagado");
    expect(estadoPagoSegunPagos([sena], null, resumen([sena], { modalidad: null }))).toBe("pendiente");
    expect(estadoPagoSegunPagos([], null, resumen([], { modalidad: null }))).toBeNull();
  });
});
