import { useEffect, useRef, useState } from "react";
import {
  armarPlan,
  esMedioPago,
  estadoPagoSegunPagos,
  FRECUENCIAS_CUOTAS,
  MAX_CUOTAS,
  MEDIOS_PAGO,
  resumirPagos,
  type FrecuenciaCuotas,
  type ModalidadPago,
  type Moneda,
  type PagoVenta,
} from "@registro/core";
import { useLanguage, type TranslationKey } from "../i18n/LanguageContext.js";
import { formatFechaDDMMYYYY } from "../utils/formatFecha.js";
import { formatImporte, textoMedioPago, tituloDePago } from "../utils/pagosTexto.js";
import { todayISO } from "../utils/today.js";
import { BotonCalendario, CampoFecha } from "./CampoFecha.js";
import { HelpIcon } from "./HelpIcon.js";
import { Obligatorio } from "./Obligatorio.js";

const MONEDAS: Moneda[] = ["ARS", "USD", "EUR"];

/** `clave` identifica el renglón en pantalla aunque cambie de lugar; no se guarda. */
type PagoEditable = PagoVenta & { clave: number };

export interface PagosIniciales {
  modalidad: ModalidadPago | null;
  frecuencia: FrecuenciaCuotas | null;
  recargoPorcentaje: number | null;
  medio: string | null;
  pagos: PagoVenta[];
}

let ultimaClave = 0;
const conClave = (pago: PagoVenta): PagoEditable => ({ ...pago, clave: ++ultimaClave });

/** La forma de pago de la venta y sus registros. Si cambia el precio o la moneda, se vuelve a repartir lo que falta cobrar. */
export function usePagosVenta(inicial: PagosIniciales | null, valorVenta: number, moneda: Moneda) {
  const [modalidad, setModalidad] = useState<ModalidadPago | null>(inicial?.modalidad ?? null);
  const [medio, setMedio] = useState(inicial?.medio ?? "");
  const [recargo, setRecargo] = useState(inicial?.recargoPorcentaje != null ? String(inicial.recargoPorcentaje) : "");
  const [frecuencia, setFrecuencia] = useState<FrecuenciaCuotas>(inicial?.frecuencia ?? "mensual");
  const [pagos, setPagos] = useState<PagoEditable[]>(() => (inicial?.pagos ?? []).map(conClave));
  const cuotasIniciales = (inicial?.pagos ?? []).filter((p) => p.tipo === "cuota");
  const [cantidad, setCantidad] = useState(cuotasIniciales.length > 0 ? String(cuotasIniciales.length) : "");
  const [primerVencimiento, setPrimerVencimiento] = useState(cuotasIniciales[0]?.vencimiento ?? "");

  const recargoNum = modalidad === "cuotas" && recargo !== "" ? parseFloat(recargo) || 0 : null;

  type Cambios = Partial<{
    modalidad: ModalidadPago | null;
    cantidad: string;
    recargo: string;
    primerVencimiento: string;
    frecuencia: FrecuenciaCuotas;
    medio: string;
    fechas: boolean;
  }>;

  function rearmar(previos: PagoEditable[], c: Cambios = {}): PagoEditable[] {
    const nuevaModalidad = c.modalidad !== undefined ? c.modalidad : modalidad;
    const cantidadNum = parseInt(c.cantidad ?? cantidad, 10);
    // Mientras no se sepa cuántas cuotas son, no se toca nada.
    if (nuevaModalidad === "cuotas" && !(cantidadNum >= 1)) return previos;
    return armarPlan(
      previos,
      {
        valorVenta,
        moneda,
        modalidad: nuevaModalidad,
        cantidadCuotas: cantidadNum,
        recargoPorcentaje: parseFloat(c.recargo ?? recargo) || null,
        primerVencimiento: (c.primerVencimiento ?? primerVencimiento) || null,
        frecuencia: c.frecuencia ?? frecuencia,
        medio: (c.medio ?? medio) || null,
        recalcularFechas: c.fechas,
      },
      conClave,
    );
  }

  const precioPrevio = useRef({ valorVenta, moneda });
  useEffect(() => {
    const anterior = precioPrevio.current;
    if (anterior.valorVenta === valorVenta && anterior.moneda === moneda) return;
    precioPrevio.current = { valorVenta, moneda };
    setPagos((previos) =>
      rearmar(
        previos.map((p) => (p.moneda === anterior.moneda || p.moneda === moneda ? { ...p, moneda, equivalente: null } : p)),
      ),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valorVenta, moneda]);

  const pagosAGuardar: PagoVenta[] = pagos.map((p) => ({
    tipo: p.tipo,
    vencimiento: p.vencimiento,
    monto: p.monto,
    moneda: p.moneda,
    equivalente: p.moneda === moneda ? null : p.equivalente,
    medio: p.medio,
    cobrado: p.cobrado,
    fechaCobro: p.cobrado ? p.fechaCobro : null,
    referencia: p.referencia?.trim() || null,
  }));
  const resumen = resumirPagos(pagosAGuardar, { valorVenta, moneda, modalidad, recargoPorcentaje: recargoNum }, todayISO());
  const datos = {
    modalidad,
    frecuencia: modalidad === "cuotas" ? frecuencia : null,
    recargoPorcentaje: recargoNum,
    medio: medio || null,
    pagos: pagosAGuardar,
  };
  const actual = JSON.stringify(datos);
  const [original] = useState(actual);

  return {
    datos,
    resumen,
    estadoPago: estadoPagoSegunPagos(pagosAGuardar, modalidad, resumen),
    /** Fecha del último cobro, solo si ya está todo pagado. */
    fechaCobroFinal: (pagosAGuardar.map((p) => p.fechaCobro).filter(Boolean) as string[]).sort().at(-1) ?? null,
    modificado: actual !== original,
    moneda,
    pagos,
    setPagos,
    rearmar,
    cantidad,
    recargo,
    primerVencimiento,
    frecuencia,
    medio,
    modalidad,
    cambiarModalidad(valor: ModalidadPago | null, fechaSugerida: string) {
      const primera = primerVencimiento || fechaSugerida;
      setModalidad(valor);
      if (valor === "cuotas") setPrimerVencimiento(primera);
      setPagos((previos) => rearmar(previos, { modalidad: valor, primerVencimiento: primera }));
    },
    cambiarCantidad(valor: string) {
      setCantidad(valor);
      setPagos((previos) => rearmar(previos, { cantidad: valor }));
    },
    cambiarRecargo(valor: string) {
      setRecargo(valor);
      setPagos((previos) => rearmar(previos, { recargo: valor }));
    },
    cambiarPrimerVencimiento(valor: string) {
      setPrimerVencimiento(valor);
      if (valor) setPagos((previos) => rearmar(previos, { primerVencimiento: valor, fechas: true }));
    },
    cambiarFrecuencia(valor: FrecuenciaCuotas) {
      setFrecuencia(valor);
      setPagos((previos) => rearmar(previos, { frecuencia: valor, fechas: true }));
    },
    /** El medio elegido arriba vale para los pagos pendientes que no tengan uno distinto. */
    cambiarMedio(valor: string) {
      setMedio(valor);
      setPagos((previos) =>
        previos.map((p) => (!p.medio || (!p.cobrado && p.medio === medio) ? { ...p, medio: valor || null } : p)),
      );
    },
  };
}

function CampoImporte({ valor, onChange, required }: { valor: number; onChange: (valor: number) => void; required?: boolean }) {
  const [texto, setTexto] = useState(valor ? String(valor) : "");
  useEffect(() => {
    setTexto((previo) => ((parseFloat(previo) || 0) === valor ? previo : valor ? String(valor) : ""));
  }, [valor]);
  return (
    <input
      type="number"
      min={0}
      step="0.01"
      required={required}
      value={texto}
      onChange={(e) => {
        setTexto(e.target.value);
        onChange(parseFloat(e.target.value) || 0);
      }}
    />
  );
}

function SelectorMedio({ valor, onChange, required }: { valor: string; onChange: (valor: string) => void; required?: boolean }) {
  const { t } = useLanguage();
  return (
    <select required={required} value={valor} onChange={(e) => onChange(e.target.value)}>
      <option value="">{t("pagos.elegir")}</option>
      {valor && !esMedioPago(valor) && <option value={valor}>{valor}</option>}
      {MEDIOS_PAGO.map((m) => (
        <option key={m} value={m}>
          {textoMedioPago(t, m)}
        </option>
      ))}
    </select>
  );
}

export function PagosVenta({
  estado: e,
  esReserva,
  exigir,
  fechaVenta,
}: {
  estado: ReturnType<typeof usePagosVenta>;
  esReserva: boolean;
  /** En una venta nueva hay que indicar la forma de pago; en las cargadas antes de que existiera, no. */
  exigir: boolean;
  fechaVenta: string;
}) {
  const { t } = useLanguage();
  const { pagos, setPagos, moneda, resumen, modalidad } = e;
  const hoy = todayISO();
  const haySena = pagos.some((p) => p.tipo === "sena");

  function cambiarPago(clave: number, cambios: Partial<PagoVenta>) {
    setPagos((previos) => {
      const lista = previos.map((p) => (p.clave === clave ? { ...p, ...cambios } : p));
      // Si cambia lo que cubre la seña, cambia el saldo que se reparte en el resto.
      const esSena = previos.find((p) => p.clave === clave)?.tipo === "sena";
      const cambiaImporte = "monto" in cambios || "equivalente" in cambios;
      return esSena && cambiaImporte ? e.rearmar(lista) : lista;
    });
  }

  function cambiarMoneda(pago: PagoEditable, nueva: Moneda) {
    // Al pasar a otra moneda, lo que ya estaba escrito queda como equivalencia en la moneda de la venta.
    if (nueva === moneda) cambiarPago(pago.clave, { moneda: nueva, monto: pago.equivalente ?? 0, equivalente: null });
    else if (pago.moneda === moneda) cambiarPago(pago.clave, { moneda: nueva, monto: 0, equivalente: pago.monto || null });
    else cambiarPago(pago.clave, { moneda: nueva });
  }

  function alternarSena(marcada: boolean) {
    setPagos((previos) => {
      const resto = previos.filter((p) => p.tipo !== "sena");
      if (!marcada) return e.rearmar(resto);
      return [
        conClave({
          tipo: "sena",
          vencimiento: null,
          monto: 0,
          moneda,
          equivalente: null,
          medio: e.medio || null,
          cobrado: true,
          fechaCobro: fechaVenta || hoy,
          referencia: null,
        }),
        ...resto,
      ];
    });
  }

  function agregarPago() {
    setPagos((previos) => [
      ...previos,
      conClave({
        tipo: "pago",
        vencimiento: null,
        monto: Math.max(0, resumen.diferencia),
        moneda,
        equivalente: null,
        medio: null,
        cobrado: false,
        fechaCobro: null,
        referencia: null,
      }),
    ]);
  }

  return (
    <fieldset className="pagos-venta">
      <legend>{t("pagos.legend")}</legend>

      <label>
        <input type="checkbox" checked={haySena} onChange={(ev) => alternarSena(ev.target.checked)} />
        {t("pagos.haySena")} <HelpIcon fieldKey="sena_monto" />
      </label>

      <div className="venta-form-row-2 fila-alineada-abajo">
        <label>
          {t(esReserva ? "pagos.modalidadReserva" : "pagos.modalidad")} {exigir && <Obligatorio />} <HelpIcon fieldKey="modalidad_pago" />
          <select
            required={exigir}
            value={modalidad ?? ""}
            onChange={(ev) => e.cambiarModalidad((ev.target.value || null) as ModalidadPago | null, fechaVenta || hoy)}
          >
            <option value="">{t(exigir ? "pagos.elegir" : "pagos.sinDefinir")}</option>
            <option value="contado">{t("pagos.contado")}</option>
            <option value="cuotas">{t("pagos.enCuotas")}</option>
          </select>
        </label>
        <label>
          {t("ventaForm.metodoPagoLabel")} {exigir && <Obligatorio />}
          <SelectorMedio required={exigir} valor={e.medio} onChange={e.cambiarMedio} />
        </label>
      </div>

      {modalidad === "cuotas" && (
        <>
          <div className="venta-form-row-2 fila-alineada-abajo">
            <label>
              {t("pagos.cantidadCuotas")} {exigir && <Obligatorio />}
              <input
                type="number"
                min={2}
                max={MAX_CUOTAS}
                step={1}
                required={exigir}
                value={e.cantidad}
                onChange={(ev) => e.cambiarCantidad(ev.target.value)}
              />
            </label>
            <label>
              {t("pagos.recargo")} <HelpIcon fieldKey="recargo_financiacion" />
              <input type="number" min={0} step="0.01" value={e.recargo} onChange={(ev) => e.cambiarRecargo(ev.target.value)} />
            </label>
          </div>
          <div className="venta-form-row-2 fila-alineada-abajo">
            <label>
              {t("pagos.primerVencimiento")}{" "}
              <BotonCalendario valorIso={e.primerVencimiento} onChangeIso={e.cambiarPrimerVencimiento} />
              <CampoFecha valorIso={e.primerVencimiento} onChangeIso={e.cambiarPrimerVencimiento} />
            </label>
            <label>
              {t("pagos.frecuencia")}
              <select value={e.frecuencia} onChange={(ev) => e.cambiarFrecuencia(ev.target.value as FrecuenciaCuotas)}>
                {FRECUENCIAS_CUOTAS.map((f) => (
                  <option key={f} value={f}>
                    {t(`pagos.frecuencia.${f}` as TranslationKey)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </>
      )}

      {pagos.length > 0 && (
        <ul className="pagos-lista">
          {pagos.map((p, i) => {
            const vencido = !p.cobrado && p.vencimiento != null && p.vencimiento < hoy;
            return (
              <li key={p.clave} className={`pago-registro${p.cobrado ? " pago-cobrado" : vencido ? " pago-vencido" : ""}`}>
                <div className="pago-encabezado">
                  <strong>{tituloDePago(t, pagos, i)}</strong>
                  {vencido && <span className="pago-aviso-vencido">{t("pagos.vencido")}</span>}
                  <label>
                    <input
                      type="checkbox"
                      checked={p.cobrado}
                      onChange={(ev) =>
                        cambiarPago(p.clave, { cobrado: ev.target.checked, fechaCobro: ev.target.checked ? (p.fechaCobro ?? hoy) : null })
                      }
                    />
                    {t("pagos.cobrado")}
                  </label>
                  {p.tipo === "pago" && pagos.filter((x) => x.tipo === "pago").length > 1 && (
                    <button
                      type="button"
                      aria-label={t("pagos.quitar")}
                      title={t("pagos.quitar")}
                      onClick={() => setPagos((previos) => previos.filter((x) => x.clave !== p.clave))}
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="pago-campos">
                  <label>
                    {t("ventaForm.moneda")}
                    <select value={p.moneda} onChange={(ev) => cambiarMoneda(p, ev.target.value as Moneda)}>
                      {MONEDAS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t("pagos.importe")} <Obligatorio />
                    <CampoImporte required={resumen.total > 0} valor={p.monto} onChange={(monto) => cambiarPago(p.clave, { monto })} />
                  </label>
                  {p.moneda !== moneda && (
                    <label>
                      {t("pagos.equivalente", { moneda })} <Obligatorio /> <HelpIcon fieldKey="pago_equivalente" />
                      <CampoImporte
                        required
                        valor={p.equivalente ?? 0}
                        onChange={(valor) => cambiarPago(p.clave, { equivalente: valor || null })}
                      />
                    </label>
                  )}
                  {p.tipo !== "sena" && (
                    <label>
                      {t("pagos.vencimiento")}{" "}
                      <BotonCalendario
                        valorIso={p.vencimiento ?? ""}
                        onChangeIso={(iso) => cambiarPago(p.clave, { vencimiento: iso || null })}
                      />
                      <CampoFecha
                        valorIso={p.vencimiento ?? ""}
                        onChangeIso={(iso) => cambiarPago(p.clave, { vencimiento: iso || null })}
                      />
                    </label>
                  )}
                  {p.cobrado && (
                    <label>
                      {t("pagos.fechaCobro")} <Obligatorio />{" "}
                      <BotonCalendario
                        valorIso={p.fechaCobro ?? ""}
                        onChangeIso={(iso) => cambiarPago(p.clave, { fechaCobro: iso || null })}
                      />
                      <CampoFecha
                        required
                        valorIso={p.fechaCobro ?? ""}
                        onChangeIso={(iso) => cambiarPago(p.clave, { fechaCobro: iso || null })}
                      />
                    </label>
                  )}
                  <label>
                    {t("ventaForm.metodoPagoLabel")}
                    <SelectorMedio valor={p.medio ?? ""} onChange={(valor) => cambiarPago(p.clave, { medio: valor || null })} />
                  </label>
                  <label>
                    {t("pagos.referencia")}
                    <input
                      type="text"
                      placeholder={t("pagos.referenciaEjemplo")}
                      value={p.referencia ?? ""}
                      onChange={(ev) => cambiarPago(p.clave, { referencia: ev.target.value })}
                    />
                  </label>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {modalidad === "contado" && (
        <button type="button" onClick={agregarPago}>
          {t("pagos.agregar")}
        </button>
      )}

      {pagos.length > 0 && (
        <p className="pagos-resumen" role="status">
          {t("pagos.total")}: <strong>{formatImporte(moneda, resumen.total)}</strong> · {t("pagos.cobrado")}:{" "}
          <strong>{formatImporte(moneda, resumen.cobrado)}</strong> · {t("pagos.saldo")}:{" "}
          <strong>{formatImporte(moneda, resumen.saldo)}</strong>
          {resumen.proximoVencimiento && (
            <>
              {" · "}
              {t("pagos.proximoVencimiento", { fecha: formatFechaDDMMYYYY(resumen.proximoVencimiento) })}
            </>
          )}
        </p>
      )}
      {modalidad !== null && pagos.length > 0 && resumen.diferencia !== 0 && (
        <div className="warning" role="alert">
          ⚠️{" "}
          {t(resumen.diferencia > 0 ? "pagos.faltaRegistrar" : "pagos.sobraRegistrar", {
            importe: formatImporte(moneda, Math.abs(resumen.diferencia)),
          })}{" "}
          {modalidad === "cuotas" && pagos.some((p) => p.tipo === "cuota" && !p.cobrado) && (
            <button type="button" onClick={() => setPagos((previos) => e.rearmar(previos))}>
              {t("pagos.volverARepartir")}
            </button>
          )}
        </div>
      )}
    </fieldset>
  );
}
