import { useState } from "react";
import { useLanguage, type TranslationKey } from "../i18n/LanguageContext.js";
import { leerTextoMedidas, medidasPorPieza, partirMedida, textoMedidas, unirMedida, type Conjunto } from "./conjunto.js";

/**
 * Las medidas de una copia de un díptico o tríptico, pieza por pieza (cada copia de una serie puede tener otro
 * tamaño). Vacío = las medidas de la obra.
 */
export function MedidasDeCopia({
  conjunto,
  value,
  onChange,
}: {
  conjunto: Conjunto;
  /** El campo "dimensiones" de la copia. */
  value: string;
  onChange: (texto: string) => void;
}) {
  const { t } = useLanguage();
  const tx = (clave: string) => t(`conjunto.${clave}` as TranslationKey);
  const deLaObra = medidasPorPieza(conjunto);
  const [propias, setPropias] = useState<string[]>(
    () => leerTextoMedidas(value, conjunto.cantidad) ?? Array.from({ length: conjunto.cantidad }, () => ""),
  );
  const textoLibre = value && !leerTextoMedidas(value, conjunto.cantidad) ? value : "";
  const solo = (v: string) => v.replace(/[^\d.,]/g, "");

  function cambiar(i: number, medida: string) {
    const nuevas = propias.map((m, n) => (n === i ? medida : m));
    setPropias(nuevas);
    // Las piezas que quedan vacías toman la medida de la obra; sin ninguna propia, la copia queda sin medida.
    onChange(nuevas.some(Boolean) ? textoMedidas(nuevas.map((m, n) => m || deLaObra[n])) : "");
  }

  return (
    <fieldset className="conjunto-medidas-copia">
      <legend>{tx("medidasCopia")}</legend>
      <p className="field-note">{tx("medidasCopiaAyuda")}</p>
      {textoLibre && <p className="field-note">{textoLibre}</p>}
      {propias.map((medida, i) => {
        const [ancho, alto] = partirMedida(medida);
        const [anchoObra, altoObra] = partirMedida(deLaObra[i]);
        return (
          <div key={i} className="venta-form-row-2">
            <label>
              <span className="field-label">{`${tx("pieza")} ${i + 1}: ${tx("anchoCm")}`}</span>
              <input type="text" inputMode="decimal" placeholder={anchoObra} value={ancho} onChange={(e) => cambiar(i, unirMedida(solo(e.target.value), alto))} />
            </label>
            <label>
              <span className="field-label">{tx("altoCm")}</span>
              <input type="text" inputMode="decimal" placeholder={altoObra} value={alto} onChange={(e) => cambiar(i, unirMedida(ancho, solo(e.target.value)))} />
            </label>
          </div>
        );
      })}
    </fieldset>
  );
}
