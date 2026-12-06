import { useState } from "react";
import { useLanguage } from "../i18n/LanguageContext.js";
import { useEdicion } from "../state/EdicionContext.js";
import { diasHasta } from "../data/licencia.js";
import { formatFechaDDMMYYYY } from "../utils/formatFecha.js";

/** Días de anticipación para los avisos. */
const DIAS_AVISO_ABONO = 30;
const DIAS_AVISO_CONEXION = 7;

/**
 * Cartel de arriba con lo que el cliente tiene que saber de su licencia: abono vencido (solo lectura),
 * abono por vencer, o falta poco para el límite de uso sin conexión. No aparece si no hay nada que avisar.
 */
export function AvisoLicencia() {
  const { estadoLicencia, verificarAhora } = useEdicion();
  const { t } = useLanguage();
  const [ocupado, setOcupado] = useState(false);

  if (estadoLicencia.estado !== "valida" || estadoLicencia.version !== 2) return null;

  const { modo, vence, modalidad, revalidarAntes } = estadoLicencia;
  let texto: string | null = null;
  let conBoton = false;
  if (modo === "solo_lectura" && vence) {
    texto = t("licencia.avisoSoloLectura", { vence: formatFechaDDMMYYYY(vence) });
  } else if (revalidarAntes && diasHasta(revalidarAntes) <= DIAS_AVISO_CONEXION) {
    texto = t("licencia.avisoRevalidar", { fecha: formatFechaDDMMYYYY(revalidarAntes) });
    conBoton = true;
  } else if (modalidad === "abono" && vence && diasHasta(vence) <= DIAS_AVISO_ABONO) {
    texto = t("licencia.avisoPorVencer", { vence: formatFechaDDMMYYYY(vence) });
  }
  if (!texto) return null;

  async function alVerificar() {
    setOcupado(true);
    try {
      await verificarAhora();
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="warning aviso-licencia" role="status">
      {texto}
      {conBoton && (
        <button type="button" disabled={ocupado} onClick={alVerificar}>
          {ocupado ? t("licencia.verificando") : t("licencia.verificarAhora")}
        </button>
      )}
    </div>
  );
}
