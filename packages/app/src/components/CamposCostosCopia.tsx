import { HelpIcon } from "./HelpIcon.js";
import { useLanguage } from "../i18n/LanguageContext.js";

/** Costos de una copia de la serie, tal como se escriben en el formulario (texto). */
export interface CostosCopia {
  monedaCostos: string;
  costoImpresion: string;
  costoEnmarcado: string;
  costoPeana: string;
  costoEmbalaje: string;
  costoTransporte: string;
  costoSeguro: string;
}

export const costosCopiaVacios: CostosCopia = {
  monedaCostos: "ARS",
  costoImpresion: "",
  costoEnmarcado: "",
  costoPeana: "",
  costoEmbalaje: "",
  costoTransporte: "",
  costoSeguro: "",
};

/** Pasa los costos de la copia (como vienen de la base) a los textos del formulario. */
export function costosCopiaDeFila(fila: {
  moneda_costos: string | null;
  costo_impresion: number | null;
  costo_enmarcado: number | null;
  costo_peana: number | null;
  costo_embalaje: number | null;
  costo_transporte: number | null;
  costo_seguro: number | null;
}): CostosCopia {
  const texto = (n: number | null) => (n != null ? String(n) : "");
  return {
    monedaCostos: fila.moneda_costos ?? "ARS",
    costoImpresion: texto(fila.costo_impresion),
    costoEnmarcado: texto(fila.costo_enmarcado),
    costoPeana: texto(fila.costo_peana),
    costoEmbalaje: texto(fila.costo_embalaje),
    costoTransporte: texto(fila.costo_transporte),
    costoSeguro: texto(fila.costo_seguro),
  };
}

function aNumero(valor: string): number | null {
  if (valor.trim() === "") return null;
  const n = parseFloat(valor);
  return Number.isFinite(n) ? n : null;
}

/** Valores listos para guardar en la base (la moneda solo se guarda si hay algún costo cargado). */
export function costosCopiaParaGuardar(c: CostosCopia): (string | number | null)[] {
  const numeros = [c.costoImpresion, c.costoEnmarcado, c.costoPeana, c.costoEmbalaje, c.costoTransporte, c.costoSeguro].map(aNumero);
  const hayAlguno = numeros.some((n) => n !== null);
  return [hayAlguno ? c.monedaCostos || "ARS" : null, ...numeros];
}

/** Costos de la copia: impresión, enmarcado, peana, embalaje, transporte y seguro. */
export function CamposCostosCopia({
  value,
  onChange,
}: {
  value: CostosCopia;
  onChange: (next: CostosCopia) => void;
}) {
  const { t } = useLanguage();
  const campo = (clave: keyof CostosCopia, etiqueta: string, ayuda?: string) => (
    <label>
      {etiqueta} {ayuda && <HelpIcon fieldKey={ayuda} />}
      <input
        type="number"
        min={0}
        step="0.01"
        value={value[clave]}
        onChange={(e) => onChange({ ...value, [clave]: e.target.value })}
      />
    </label>
  );
  return (
    <fieldset>
      <legend>{t("costosCopia.legend")}</legend>
      <label>
        {t("ventaForm.moneda")}
        <select value={value.monedaCostos} onChange={(e) => onChange({ ...value, monedaCostos: e.target.value })}>
          <option value="ARS">ARS</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
        </select>
      </label>
      <div className="venta-form-row-2">
        {campo("costoImpresion", t("costosCopia.impresion"))}
        {campo("costoEnmarcado", t("ventaForm.costoEnmarcadoLabel"))}
      </div>
      <div className="venta-form-row-2">
        {campo("costoPeana", t("ventaForm.costoPeanaLabel"))}
        {campo("costoEmbalaje", t("ventaForm.costoEmbalajeLabel"))}
      </div>
      <div className="venta-form-row-2">
        {campo("costoTransporte", t("ventaForm.costoTransporteLabel"))}
        {campo("costoSeguro", t("ventaForm.costoSeguroLabel"), "costo_seguro_venta")}
      </div>
    </fieldset>
  );
}
