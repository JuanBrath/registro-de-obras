import { useState } from "react";
import { BotonLightroom } from "../components/BotonLightroom.js";
import { useLanguage, type TranslationKey } from "../i18n/LanguageContext.js";
import { abrirEnPhotoshop } from "../utils/photoshop.js";
import { nombreDe } from "../utils/convertirImagen.js";
import { isTauri } from "../adapters/detectPlatform.js";
import { leerConjunto } from "./conjunto.js";

/** En la ficha: el archivo original de cada pieza, con sus botones de Photoshop y Lightroom. */
export function ArchivosDePiezas({ conjuntoTexto, enLightroom }: { conjuntoTexto: string | null; enLightroom: string | null }) {
  const { t } = useLanguage();
  const [error, setError] = useState<string | null>(null);
  const conjunto = leerConjunto(conjuntoTexto);
  if (!conjunto || conjunto.imagen !== "separadas" || !isTauri()) return null;
  const rutas = (conjunto.ubicaciones ?? []).slice(0, conjunto.cantidad);
  if (!rutas.some(Boolean)) return null;

  return (
    <ul className="conjunto-archivos">
      {rutas.map(
        (ruta, i) =>
          ruta && (
            <li key={i}>
              <span title={ruta}>{`${t("conjunto.pieza" as TranslationKey)} ${i + 1}: ${nombreDe(ruta)}`}</span>
              <button
                type="button"
                className="link-icon-button link-icon-button-photoshop"
                title={t("obraDetail.abrirEnPhotoshop")}
                aria-label={`${t("obraDetail.abrirEnPhotoshop")}: ${nombreDe(ruta)}`}
                onClick={() => {
                  setError(null);
                  abrirEnPhotoshop(ruta).catch(() => setError(t("obraDetail.errorAbrirPhotoshop")));
                }}
              >
                Ps
              </button>
              {enLightroom === "si" && <BotonLightroom ruta={ruta} />}
            </li>
          ),
      )}
      {error && (
        <li className="error" role="alert">
          ⚠️ {error}
        </li>
      )}
    </ul>
  );
}
