import type { DatabaseAdapter } from "../adapters/DatabaseAdapter.js";
import type { EstadoPago, Moneda } from "../models/venta.js";

/** Al contado (uno o más pagos sueltos) o en cuotas (un registro de pago por cuota). */
export type ModalidadPago = "contado" | "cuotas";
export type FrecuenciaCuotas = "semanal" | "quincenal" | "mensual";
export type TipoPago = "sena" | "pago" | "cuota";

export const FRECUENCIAS_CUOTAS: readonly FrecuenciaCuotas[] = ["mensual", "quincenal", "semanal"];

export const MEDIOS_PAGO = [
  "efectivo",
  "transferencia",
  "tarjeta_credito",
  "tarjeta_debito",
  "billetera",
  "paypal",
  "cheque",
  "otro",
] as const;
export type MedioPago = (typeof MEDIOS_PAGO)[number];

/** Las ventas cargadas con versiones anteriores tienen el medio de pago como texto libre. */
export function esMedioPago(valor: string): valor is MedioPago {
  return (MEDIOS_PAGO as readonly string[]).includes(valor);
}

export const MAX_CUOTAS = 120;

/** Un renglón del plan de pagos: la seña, un pago suelto o una cuota. */
export interface PagoVenta {
  tipo: TipoPago;
  vencimiento: string | null;
  monto: number;
  moneda: Moneda;
  /** Cuánto cancela en la moneda de la venta. Solo si se pagó en otra moneda. */
  equivalente: number | null;
  medio: string | null;
  cobrado: boolean;
  fechaCobro: string | null;
  /** Número de operación, banco, comprobante… */
  referencia: string | null;
}

export function redondear2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Lo que el pago cancela del precio, en la moneda de la venta (0 si es otra moneda y falta la equivalencia). */
export function montoEnMonedaDeVenta(pago: Pick<PagoVenta, "monto" | "moneda" | "equivalente">, monedaVenta: Moneda): number {
  return pago.moneda === monedaVenta ? pago.monto : (pago.equivalente ?? 0);
}

/** Reparte un total en n importes de dos decimales que suman exactamente el total (la diferencia va en el último). */
export function repartirEnCuotas(total: number, n: number): number[] {
  if (n < 1) return [];
  const centavos = Math.max(0, Math.round(total * 100));
  const base = Math.floor(centavos / n);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? centavos - base * (n - 1) : base) / 100);
}

/**
 * Vencimiento de la cuota i (desde 0). Los meses se cuentan siempre desde la primera fecha, y si el mes no tiene ese
 * día se usa el último: 31/01, 28/02, 31/03.
 */
export function vencimientoDeCuota(primero: string, i: number, frecuencia: FrecuenciaCuotas): string {
  const [anio, mes, dia] = primero.split("-").map(Number);
  let fecha: Date;
  if (frecuencia === "mensual") {
    const ultimoDia = new Date(Date.UTC(anio, mes - 1 + i + 1, 0)).getUTCDate();
    fecha = new Date(Date.UTC(anio, mes - 1 + i, Math.min(dia, ultimoDia)));
  } else {
    fecha = new Date(Date.UTC(anio, mes - 1, dia + i * (frecuencia === "semanal" ? 7 : 15)));
  }
  return fecha.toISOString().slice(0, 10);
}

/** Lo que tiene que pagar el comprador: el precio, más el recargo sobre lo que se financia (lo que no cubre la seña). */
export function totalAPagar(valorVenta: number, sena: number, modalidad: ModalidadPago | null, recargoPorcentaje: number | null): number {
  if (modalidad !== "cuotas" || !recargoPorcentaje) return redondear2(valorVenta);
  return redondear2(valorVenta + Math.max(0, valorVenta - sena) * (recargoPorcentaje / 100));
}

export interface ParametrosPlan {
  valorVenta: number;
  moneda: Moneda;
  modalidad: ModalidadPago | null;
  cantidadCuotas: number;
  recargoPorcentaje: number | null;
  primerVencimiento: string | null;
  frecuencia: FrecuenciaCuotas;
  medio: string | null;
  /** Vuelve a calcular los vencimientos de lo que no se cobró (si no, solo se completan los que faltan). */
  recalcularFechas?: boolean;
}

/**
 * Arma los registros de pago según lo elegido, partiendo de los que ya había. La seña y lo ya cobrado no se tocan: el
 * saldo se reparte entre lo que falta cobrar. Nunca se descarta un pago cobrado, aunque se pidan menos cuotas.
 */
export function armarPlan<P extends PagoVenta>(previos: readonly P[], p: ParametrosPlan, nuevo: (pago: PagoVenta) => P): P[] {
  const sena = previos.filter((x) => x.tipo === "sena");
  const resto = previos.filter((x) => x.tipo !== "sena");
  const cobrados = resto.filter((x) => x.cobrado);
  if (p.modalidad === null) return [...sena, ...cobrados];

  const enCuotas = p.modalidad === "cuotas";
  const tipo: TipoPago = enCuotas ? "cuota" : "pago";
  const suma = (lista: readonly P[]) => lista.reduce((s, x) => s + montoEnMonedaDeVenta(x, p.moneda), 0);
  const montoSena = suma(sena);
  const total = totalAPagar(p.valorVenta, montoSena, p.modalidad, p.recargoPorcentaje);
  const saldo = redondear2(total - montoSena - suma(cobrados));

  // Al contado hay un solo pago por el saldo; si se partió en varios a mano (mitad efectivo, mitad tarjeta) se respeta.
  if (!enCuotas) {
    const eraContado = resto.every((x) => x.tipo === "pago");
    if (eraContado && resto.length > 1) return [...sena, ...resto];
    if (cobrados.length > 0) {
      const lista = cobrados.map((x) => ({ ...x, tipo }));
      return saldo > 0 && !eraContado ? [...sena, ...lista, nuevo(pagoVacio(tipo, saldo, p))] : [...sena, ...lista];
    }
    const previo = eraContado ? resto[0] : undefined;
    if (saldo <= 0 && montoSena > 0 && p.valorVenta > 0) return sena; // la seña cubrió todo
    const base = pagoVacio(tipo, Math.max(0, saldo), p);
    return [...sena, previo ? { ...previo, monto: base.monto, moneda: base.moneda, equivalente: null } : nuevo(base)];
  }

  const n = Math.min(MAX_CUOTAS, Math.max(1, Math.trunc(p.cantidadCuotas) || 1));
  const pendientes = resto.filter((x) => !x.cobrado && x.tipo === "cuota").length;
  let sobran = Math.max(0, cobrados.length + pendientes - n);
  // Se conserva el orden; si se bajó la cantidad, se quitan las últimas que no se cobraron.
  const base: P[] = resto
    .filter((x) => x.cobrado || x.tipo === "cuota")
    .reverse()
    .filter((x) => x.cobrado || sobran-- <= 0)
    .reverse();
  while (base.length < n) base.push(nuevo(pagoVacio(tipo, 0, p)));

  const importes = repartirEnCuotas(saldo, base.filter((x) => !x.cobrado).length);
  let k = 0;
  return [
    ...sena,
    ...base.map((x, i): P => {
      if (x.cobrado) return { ...x, tipo };
      const vencimiento =
        p.primerVencimiento && (p.recalcularFechas || !x.vencimiento)
          ? vencimientoDeCuota(p.primerVencimiento, i, p.frecuencia)
          : x.vencimiento;
      return { ...x, tipo, monto: importes[k++], moneda: p.moneda, equivalente: null, vencimiento };
    }),
  ];
}

function pagoVacio(tipo: TipoPago, monto: number, p: Pick<ParametrosPlan, "moneda" | "medio">): PagoVenta {
  return {
    tipo,
    vencimiento: null,
    monto,
    moneda: p.moneda,
    equivalente: null,
    medio: p.medio,
    cobrado: false,
    fechaCobro: null,
    referencia: null,
  };
}

export interface ResumenPagos {
  total: number;
  cobrado: number;
  /** Lo que falta cobrar del total. */
  saldo: number;
  /** Total menos la suma de todos los registros: distinto de 0 si los importes no cierran. */
  diferencia: number;
  cuotas: number;
  cuotasCobradas: number;
  /** Vencimiento más próximo entre lo que no se cobró. */
  proximoVencimiento: string | null;
  vencidos: number;
}

export function resumirPagos(
  pagos: readonly PagoVenta[],
  venta: { valorVenta: number; moneda: Moneda; modalidad: ModalidadPago | null; recargoPorcentaje: number | null },
  hoy: string,
): ResumenPagos {
  const monto = (p: PagoVenta) => montoEnMonedaDeVenta(p, venta.moneda);
  const suma = (lista: readonly PagoVenta[]) => redondear2(lista.reduce((s, p) => s + monto(p), 0));
  const total = totalAPagar(venta.valorVenta, suma(pagos.filter((p) => p.tipo === "sena")), venta.modalidad, venta.recargoPorcentaje);
  const cobrado = suma(pagos.filter((p) => p.cobrado));
  const cuotas = pagos.filter((p) => p.tipo === "cuota");
  const vencimientos = pagos.filter((p) => !p.cobrado && p.vencimiento).map((p) => p.vencimiento!).sort();
  return {
    total,
    cobrado,
    saldo: redondear2(total - cobrado),
    diferencia: redondear2(total - suma(pagos)),
    cuotas: cuotas.length,
    cuotasCobradas: cuotas.filter((p) => p.cobrado).length,
    proximoVencimiento: vencimientos[0] ?? null,
    vencidos: vencimientos.filter((v) => v < hoy).length,
  };
}

/** El estado de pago sale de los registros: no se elige a mano. null si no hay forma de pago ni pagos. */
export function estadoPagoSegunPagos(
  pagos: readonly PagoVenta[],
  modalidad: ModalidadPago | null,
  resumen: Pick<ResumenPagos, "saldo">,
): EstadoPago | null {
  if (modalidad === null && pagos.length === 0) return null;
  if (pagos.length > 0 && pagos.every((p) => p.cobrado) && resumen.saldo <= 0) return "pagado";
  return modalidad === "cuotas" ? "en_cuotas" : "pendiente";
}

interface PagoRow {
  venta_id: number;
  tipo: TipoPago;
  vencimiento: string | null;
  monto: number;
  moneda: Moneda;
  equivalente: number | null;
  medio: string | null;
  cobrado: number;
  fecha_cobro: string | null;
  referencia: string | null;
}

/** Los pagos de todas las ventas de una obra, agrupados por venta. */
export async function leerPagosDeObra(db: Pick<DatabaseAdapter, "query">, obraId: number): Promise<Record<number, PagoVenta[]>> {
  const filas = await db.query<PagoRow>(
    `SELECT venta_pago.* FROM venta_pago JOIN venta ON venta.id = venta_pago.venta_id
     WHERE venta.obra_id = ? ORDER BY venta_pago.venta_id, venta_pago.orden`,
    [obraId],
  );
  const porVenta: Record<number, PagoVenta[]> = {};
  for (const f of filas) {
    (porVenta[f.venta_id] ??= []).push({
      tipo: f.tipo,
      vencimiento: f.vencimiento,
      monto: f.monto,
      moneda: f.moneda,
      equivalente: f.equivalente,
      medio: f.medio,
      cobrado: Number(f.cobrado) === 1,
      fechaCobro: f.fecha_cobro,
      referencia: f.referencia,
    });
  }
  return porVenta;
}

/** Reemplaza los pagos de una venta por los del formulario. Hay que llamarla dentro de la transacción que guarda la venta. */
export async function guardarPagos(tx: DatabaseAdapter, ventaId: number, pagos: readonly PagoVenta[]): Promise<void> {
  await tx.execute("DELETE FROM venta_pago WHERE venta_id = ?", [ventaId]);
  for (const [orden, p] of pagos.entries()) {
    await tx.execute(
      `INSERT INTO venta_pago (venta_id, orden, tipo, vencimiento, monto, moneda, equivalente, medio, cobrado, fecha_cobro, referencia)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [ventaId, orden, p.tipo, p.vencimiento, p.monto, p.moneda, p.equivalente, p.medio, p.cobrado ? 1 : 0, p.fechaCobro, p.referencia],
    );
  }
}
