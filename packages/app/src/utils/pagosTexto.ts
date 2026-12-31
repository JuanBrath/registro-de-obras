import { esMedioPago, type Moneda, type PagoVenta } from "@registro/core";
import type { TranslationKey } from "../i18n/LanguageContext.js";
import { formatFechaDDMMYYYY } from "./formatFecha.js";

type Traducir = (key: TranslationKey, vars?: Record<string, string | number>) => string;

export function formatImporte(moneda: string, valor: number): string {
  return `${moneda} ${valor.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Nombre del medio de pago (las ventas viejas lo tienen como texto libre: se muestra tal cual). */
export function textoMedioPago(t: Traducir, medio: string): string {
  return esMedioPago(medio) ? t(`pagos.medio.${medio}` as TranslationKey) : medio;
}

/** "Seña", "Pago", "Pago 2" o "Cuota 3 de 6", según el lugar que ocupa entre los pagos de la venta. */
export function tituloDePago(t: Traducir, pagos: readonly PagoVenta[], i: number): string {
  const { tipo } = pagos[i];
  if (tipo === "sena") return t("pagos.sena");
  const n = pagos.slice(0, i + 1).filter((p) => p.tipo === tipo).length;
  const total = pagos.filter((p) => p.tipo === tipo).length;
  if (tipo === "cuota") return t("pagos.cuotaN", { n, total });
  return total > 1 ? t("pagos.pagoN", { n }) : t("pagos.pago");
}

/** Un renglón por pago, para los informes. */
export function lineasDePagos(t: Traducir, pagos: readonly PagoVenta[], monedaVenta: Moneda | string): string[] {
  return pagos.map((p, i) => {
    const partes = [`${tituloDePago(t, pagos, i)}: ${formatImporte(p.moneda, p.monto)}`];
    if (p.moneda !== monedaVenta && p.equivalente != null) {
      partes.push(t("pagos.equivaleA", { importe: formatImporte(monedaVenta, p.equivalente) }));
    }
    if (p.medio) partes.push(textoMedioPago(t, p.medio));
    if (p.cobrado) {
      partes.push(p.fechaCobro ? t("pagos.cobradoEl", { fecha: formatFechaDDMMYYYY(p.fechaCobro) }) : t("pagos.cobrado"));
    } else {
      partes.push(p.vencimiento ? t("pagos.venceEl", { fecha: formatFechaDDMMYYYY(p.vencimiento) }) : t("pagos.pendiente"));
    }
    if (p.referencia) partes.push(p.referencia);
    return partes.join(" — ");
  });
}
